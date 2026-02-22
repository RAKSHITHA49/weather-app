const statusEl = document.getElementById("status");
const formEl = document.getElementById("search-form");
const cityInputEl = document.getElementById("city-input");
const weatherCardEl = document.getElementById("weather-card");
const forecastCardEl = document.getElementById("forecast-card");
const alertCardEl = document.getElementById("alert-card");
const forecastListEl = document.getElementById("forecast-list");
const locationTitleEl = document.getElementById("location-title");
const updatedAtEl = document.getElementById("updated-at");
const locationSourceEl = document.getElementById("location-source");
const currentTempEl = document.getElementById("current-temp");
const currentDescEl = document.getElementById("current-desc");
const humidityEl = document.getElementById("humidity");
const windEl = document.getElementById("wind");
const rainChanceEl = document.getElementById("rain-chance");
const precipEl = document.getElementById("precip");
const alertMessageEl = document.getElementById("alert-message");
const myLocationBtnEl = document.getElementById("my-location-btn");
const checkAlertBtnEl = document.getElementById("check-alert-btn");
const enableNotificationsBtnEl = document.getElementById("enable-notifications-btn");
const sendEmailAlertBtnEl = document.getElementById("send-email-alert-btn");
const quickCityButtons = document.querySelectorAll(".chip");
const navLinks = document.querySelectorAll(".menu a[data-target]");
const weatherAnimatedBgEl = document.getElementById("weather-animated-bg");
const authGateEl = document.getElementById("auth-gate");
const appShellEl = document.getElementById("app-shell");
const signupFormEl = document.getElementById("signup-form");
const homeHeadingEl = document.getElementById("home-heading");
const authTitleEl = document.getElementById("auth-title");
const authSubtitleEl = document.getElementById("auth-subtitle");
const nameGroupEl = document.getElementById("name-group");
const emailGroupEl = document.getElementById("email-group");
const signupNameEl = document.getElementById("signup-name");
const signupEmailEl = document.getElementById("signup-email");
const startBtnEl = document.getElementById("start-btn");

const USER_PROFILE_STORAGE_KEY = "weatherAppUserProfile";
const USER_PROFILE_COOKIE_KEY = "weatherAppUserProfile";

let latestWeatherPayload = null;
let isLocating = false;

const weatherCodeMap = {
  0: "Clear sky",
  1: "Mainly clear",
  2: "Partly cloudy",
  3: "Overcast",
  45: "Fog",
  48: "Depositing rime fog",
  51: "Light drizzle",
  53: "Moderate drizzle",
  55: "Dense drizzle",
  56: "Light freezing drizzle",
  57: "Dense freezing drizzle",
  61: "Slight rain",
  63: "Moderate rain",
  65: "Heavy rain",
  66: "Light freezing rain",
  67: "Heavy freezing rain",
  71: "Slight snowfall",
  73: "Moderate snowfall",
  75: "Heavy snowfall",
  77: "Snow grains",
  80: "Slight rain showers",
  81: "Moderate rain showers",
  82: "Violent rain showers",
  85: "Slight snow showers",
  86: "Heavy snow showers",
  95: "Thunderstorm",
  96: "Thunderstorm with slight hail",
  99: "Thunderstorm with heavy hail"
};

function setStatus(message, type = "") {
  statusEl.textContent = message;
  statusEl.className = `status ${type}`.trim();
}

function loadUserProfile() {
  try {
    const raw = localStorage.getItem(USER_PROFILE_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === "object") {
        return {
          name: String(parsed.name || "").trim(),
          email: String(parsed.email || "").trim()
        };
      }
    }
  } catch (_error) {
    // Continue with cookie fallback.
  }

  try {
    const cookieValue = document.cookie
      .split("; ")
      .find((row) => row.startsWith(`${USER_PROFILE_COOKIE_KEY}=`))
      ?.split("=")[1];
    if (!cookieValue) {
      return null;
    }
    const parsed = JSON.parse(decodeURIComponent(cookieValue));
    if (!parsed || typeof parsed !== "object") {
      return null;
    }
    return {
      name: String(parsed.name || "").trim(),
      email: String(parsed.email || "").trim()
    };
  } catch (_error) {
    return null;
  }
}

function saveUserProfile(name, email) {
  const payload = {
    name: String(name || "").trim(),
    email: String(email || "").trim()
  };
  localStorage.setItem(
    USER_PROFILE_STORAGE_KEY,
    JSON.stringify(payload)
  );
  document.cookie = `${USER_PROFILE_COOKIE_KEY}=${encodeURIComponent(
    JSON.stringify(payload)
  )}; path=/; max-age=31536000; SameSite=Lax`;
}

function getSavedEmail() {
  const profile = loadUserProfile();
  return profile?.email || "";
}

function updateHomeHeading(name) {
  if (!homeHeadingEl) {
    return;
  }
  const finalName = String(name || "").trim();
  homeHeadingEl.textContent = finalName
    ? `Hi, ${finalName} - Track Weather in Any Area`
    : "Track Weather in Any Area with Smart Rain Notifications";
}

function setupAuthGateForCurrentUser() {
  if (!signupFormEl) {
    return;
  }

  const savedProfile = loadUserProfile();
  if (savedProfile?.name && savedProfile?.email) {
    signupFormEl.dataset.mode = "returning";
    signupFormEl.dataset.savedName = savedProfile.name;

    if (authTitleEl) {
      authTitleEl.textContent = `Welcome back, ${savedProfile.name}`;
    }
    if (authSubtitleEl) {
      authSubtitleEl.textContent = "Tap Start to continue.";
    }
    if (nameGroupEl) {
      nameGroupEl.classList.add("hidden");
    }
    if (emailGroupEl) {
      emailGroupEl.classList.add("hidden");
    }
    if (signupNameEl) {
      signupNameEl.required = false;
    }
    if (signupEmailEl) {
      signupEmailEl.required = false;
    }
    if (startBtnEl) {
      startBtnEl.textContent = "Start";
    }
    return;
  }

  signupFormEl.dataset.mode = "new";
  if (authTitleEl) {
    authTitleEl.textContent = "Welcome to Weather App";
  }
  if (authSubtitleEl) {
    authSubtitleEl.textContent =
      "First time only: enter your name and email. Next time on this device, tap Start only.";
  }
}

async function sendEmailViaApi(endpoint, payload) {
  const candidates = [endpoint];
  const host = window.location.hostname;
  if (host === "localhost" || host === "127.0.0.1") {
    candidates.push(`http://localhost:5501${endpoint}`);
  }

  let lastError = "Failed to send email.";

  for (const url of candidates) {
    try {
      const response = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify(payload)
      });

      const data = await response.json().catch(() => ({}));
      if (response.ok) {
        return;
      }
      lastError = data.error || lastError;
    } catch (_error) {
      lastError = "Email service is not reachable.";
    }
  }

  throw new Error(lastError);
}

function getWeatherLabel(code) {
  return weatherCodeMap[code] || "Unknown weather";
}

function getWeatherIcon(code) {
  if (code === 0) {
    return "☀️";
  }
  if ([1, 2, 3].includes(code)) {
    return "⛅";
  }
  if ([45, 48].includes(code)) {
    return "🌫️";
  }
  if ([51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82].includes(code)) {
    return "🌧️";
  }
  if ([71, 73, 75, 77, 85, 86].includes(code)) {
    return "❄️";
  }
  if ([95, 96, 99].includes(code)) {
    return "⛈️";
  }
  return "🌤️";
}

function getWeatherTheme(code, temperatureC) {
  if ([95, 96, 99].includes(code)) {
    return "stormy";
  }
  if ([71, 73, 75, 77, 85, 86].includes(code) || temperatureC <= 4) {
    return "snowy";
  }
  if ([51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82].includes(code)) {
    return "rainy";
  }
  if (code === 0) {
    return "sunny";
  }
  return "cloudy";
}

function applyWeatherTheme(theme) {
  if (!weatherAnimatedBgEl) {
    // Keep card theming even if page background layer is missing.
    const cardThemes = [
      "weather-theme-sunny",
      "weather-theme-cloudy",
      "weather-theme-rainy",
      "weather-theme-snowy",
      "weather-theme-stormy"
    ];
    weatherCardEl.classList.remove(...cardThemes);
    weatherCardEl.classList.add(`weather-theme-${theme}`);
    return;
  }

  const allThemes = ["sunny", "cloudy", "rainy", "snowy", "stormy"];
  weatherAnimatedBgEl.classList.remove(...allThemes);
  weatherAnimatedBgEl.classList.add(theme);

  const cardThemes = [
    "weather-theme-sunny",
    "weather-theme-cloudy",
    "weather-theme-rainy",
    "weather-theme-snowy",
    "weather-theme-stormy"
  ];
  weatherCardEl.classList.remove(...cardThemes);
  weatherCardEl.classList.add(`weather-theme-${theme}`);
}

function formatDate(dateString) {
  return new Date(dateString).toLocaleDateString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric"
  });
}

function formatDateTime(dateString) {
  return new Date(dateString).toLocaleString();
}

async function fetchWithTimeout(url, timeoutMs = 10000) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(url, { signal: controller.signal });
    return response;
  } catch (error) {
    if (error.name === "AbortError") {
      throw new Error("Network request timed out.");
    }
    throw error;
  } finally {
    clearTimeout(timeoutId);
  }
}

async function geocodeCity(query) {
  const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
    query
  )}&count=1&language=en&format=json`;
  const response = await fetchWithTimeout(url, 10000);
  if (!response.ok) {
    throw new Error("Could not fetch city coordinates.");
  }
  const data = await response.json();
  if (!data.results || data.results.length === 0) {
    throw new Error("Area not found. Try another city name.");
  }
  return data.results[0];
}

function buildPlaceLabel(result) {
  if (!result) {
    return "";
  }

  const parts = [result.name, result.region, result.country].filter(Boolean);
  const uniqueParts = parts.filter((part, index) => parts.indexOf(part) === index);
  return uniqueParts.join(", ");
}

async function reverseGeocodeCoords(latitude, longitude) {
  const providers = [
    {
      url:
        "https://api.bigdatacloud.net/data/reverse-geocode-client?" +
        `latitude=${latitude}&longitude=${longitude}&localityLanguage=en`,
      parse: (data) => ({
        name: data.city || data.locality || data.principalSubdivision || data.countryName,
        region: data.principalSubdivision,
        country: data.countryName
      })
    },
    {
      url:
        "https://nominatim.openstreetmap.org/reverse?" +
        `format=jsonv2&lat=${latitude}&lon=${longitude}&zoom=10&addressdetails=1`,
      parse: (data) => {
        const address = data.address || {};
        return {
          name:
            address.city ||
            address.town ||
            address.village ||
            address.county ||
            data.name,
          region: address.state || address.region,
          country: address.country
        };
      }
    }
  ];

  for (const provider of providers) {
    try {
      const response = await fetchWithTimeout(provider.url, 9000);
      if (!response.ok) {
        continue;
      }
      const data = await response.json();
      const parsed = provider.parse(data);
      if (parsed && (parsed.name || parsed.region || parsed.country)) {
        return parsed;
      }
    } catch (_error) {
      // Try next reverse geocoding provider.
    }
  }

  throw new Error("No place name found for these coordinates.");
}

async function getBestPlaceLabel(latitude, longitude, fallbackLabel) {
  try {
    const place = await reverseGeocodeCoords(latitude, longitude);
    const label = buildPlaceLabel(place);
    return label || fallbackLabel;
  } catch (_error) {
    return fallbackLabel;
  }
}

async function fetchWeatherByCoords(latitude, longitude, timezone = "auto") {
  const url =
    "https://api.open-meteo.com/v1/forecast?" +
    `latitude=${latitude}&longitude=${longitude}&timezone=${encodeURIComponent(timezone)}` +
    "&current=temperature_2m,relative_humidity_2m,precipitation,weather_code,wind_speed_10m" +
    "&hourly=precipitation_probability,precipitation" +
    "&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max" +
    "&forecast_days=5";

  const response = await fetchWithTimeout(url, 12000);
  if (!response.ok) {
    throw new Error("Could not fetch weather data.");
  }
  return response.json();
}

function getGeolocationErrorMessage(error) {
  if (!error || typeof error.code !== "number") {
    return "Unable to get GPS location. Please try again.";
  }

  if (error.code === 1) {
    return "Location permission denied. Please allow GPS location in browser site settings.";
  }
  if (error.code === 2) {
    return "GPS position unavailable right now. Please ensure location services are ON.";
  }
  if (error.code === 3) {
    return "GPS request timed out. Move to open sky or try again.";
  }
  return "Unable to get GPS location. Please try again.";
}

function getCurrentPosition(options) {
  return new Promise((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(resolve, reject, options);
  });
}

function getCurrentPositionWithHardTimeout(options, hardTimeoutMs = 16000) {
  return Promise.race([
    getCurrentPosition(options),
    new Promise((_, reject) =>
      setTimeout(
        () =>
          reject({
            code: 3,
            message: "Geolocation timed out."
          }),
        hardTimeoutMs
      )
    )
  ]);
}

async function fetchApproxLocationFromIP() {
  const providers = [
    {
      url: "https://ipapi.co/json/",
      parse: (data) => ({
        latitude: Number(data.latitude),
        longitude: Number(data.longitude),
        city: data.city,
        country: data.country_name
      })
    },
    {
      url: "https://ipwho.is/",
      parse: (data) => ({
        latitude: Number(data.latitude),
        longitude: Number(data.longitude),
        city: data.city,
        country: data.country
      })
    },
    {
      url: "https://freeipapi.com/api/json",
      parse: (data) => ({
        latitude: Number(data.latitude),
        longitude: Number(data.longitude),
        city: data.cityName,
        country: data.countryName
      })
    }
  ];

  for (const provider of providers) {
    try {
      const response = await fetchWithTimeout(provider.url, 7000);
      if (!response.ok) {
        continue;
      }
      const data = await response.json();
      const result = provider.parse(data);

      if (Number.isFinite(result.latitude) && Number.isFinite(result.longitude)) {
        return result;
      }
    } catch (_error) {
      // Try next provider.
    }
  }

  throw new Error("Could not fetch approximate location from network providers.");
}

function renderCurrentWeather(placeLabel, payload, sourceLabel = "City Search") {
  const current = payload.current;
  locationTitleEl.textContent = placeLabel;
  updatedAtEl.textContent = `Updated: ${formatDateTime(current.time)}`;
  locationSourceEl.textContent = `Source: ${sourceLabel}`;
  locationSourceEl.classList.remove("hidden");
  currentTempEl.textContent = `${Math.round(current.temperature_2m)}°C`;
  currentDescEl.textContent = getWeatherLabel(current.weather_code);
  applyWeatherTheme(getWeatherTheme(current.weather_code, current.temperature_2m));
  humidityEl.textContent = `${current.relative_humidity_2m}%`;
  windEl.textContent = `${Math.round(current.wind_speed_10m)} km/h`;

  const rainChanceNow = payload.hourly.precipitation_probability[0] ?? 0;
  rainChanceEl.textContent = `${rainChanceNow}%`;
  precipEl.textContent = `${current.precipitation} mm`;
}

function renderForecast(payload) {
  forecastListEl.innerHTML = "";
  const daily = payload.daily;

  for (let i = 0; i < daily.time.length; i += 1) {
    const dayEl = document.createElement("article");
    dayEl.className = "forecast-item";
    const icon = getWeatherIcon(daily.weather_code[i]);
    dayEl.innerHTML = `
      <p class="forecast-icon">${icon}</p>
      <h4>${formatDate(daily.time[i])}</h4>
      <p class="forecast-temp">${Math.round(daily.temperature_2m_max[i])}° / ${Math.round(
      daily.temperature_2m_min[i]
    )}°C</p>
      <p class="forecast-sub">${getWeatherLabel(daily.weather_code[i])}</p>
      <p class="forecast-sub">Rain ${daily.precipitation_probability_max[i]}%</p>
    `;
    forecastListEl.appendChild(dayEl);
  }
}

function rainMessageFromPayload(payload) {
  const currentRain = payload.current.precipitation > 0;
  const nextHours = payload.hourly.precipitation_probability.slice(0, 6);
  const maxSoon = Math.max(...nextHours);

  if (currentRain) {
    return "Rain is happening now. Please take an umbrella before going outside.";
  }

  if (maxSoon >= 70) {
    return "High chance of rain in the next few hours. Please carry an umbrella.";
  }

  if (maxSoon >= 40) {
    return "Possible rain later. Keep an umbrella with you if going out.";
  }

  return "No significant rain expected soon. Enjoy your day.";
}

async function maybeShowBrowserNotification(message, placeLabel) {
  if (!("Notification" in window)) {
    return;
  }
  if (Notification.permission === "granted") {
    new Notification(`Weather alert for ${placeLabel}`, { body: message });
  }
}

function renderAlert(placeLabel, payload) {
  const message = rainMessageFromPayload(payload);
  alertMessageEl.textContent = message;
  maybeShowBrowserNotification(message, placeLabel);
}

async function loadCityWeather(cityName) {
  setStatus(`Fetching weather for ${cityName}...`);

  const city = await geocodeCity(cityName);
  const payload = await fetchWeatherByCoords(city.latitude, city.longitude, city.timezone);
  latestWeatherPayload = { payload, placeLabel: `${city.name}, ${city.country}` };

  renderCurrentWeather(latestWeatherPayload.placeLabel, payload, "City Search");
  renderForecast(payload);
  renderAlert(latestWeatherPayload.placeLabel, payload);

  weatherCardEl.classList.remove("hidden");
  forecastCardEl.classList.remove("hidden");
  alertCardEl.classList.remove("hidden");
  setStatus(`Showing weather for ${latestWeatherPayload.placeLabel}`, "success");
}

async function loadMyLocationWeather() {
  if (isLocating) {
    return;
  }

  isLocating = true;
  myLocationBtnEl.disabled = true;
  myLocationBtnEl.textContent = "Locating...";
  setStatus("Getting your GPS location...");

  try {
    if (!window.isSecureContext) {
      throw new Error("This page is not in a secure context for GPS.");
    }
    if (!navigator.geolocation) {
      throw new Error("Geolocation is not supported in this browser.");
    }

    let position;

    try {
      // Attempt 1: true GPS accuracy.
      position = await getCurrentPositionWithHardTimeout(
        {
          enableHighAccuracy: true,
          timeout: 12000,
          maximumAge: 0
        },
        15000
      );
    } catch (_highAccuracyError) {
      // Attempt 2: allow coarse location (often works indoors/desktop).
      position = await getCurrentPositionWithHardTimeout(
        {
          enableHighAccuracy: false,
          timeout: 12000,
          maximumAge: 600000
        },
        15000
      );
    }

    const { latitude, longitude, accuracy } = position.coords;
    const placeLabel = await getBestPlaceLabel(latitude, longitude, "My Current Location");
    const payload = await fetchWeatherByCoords(latitude, longitude);
    latestWeatherPayload = { payload, placeLabel };

    renderCurrentWeather(latestWeatherPayload.placeLabel, payload, "GPS");
    renderForecast(payload);
    renderAlert(latestWeatherPayload.placeLabel, payload);

    weatherCardEl.classList.remove("hidden");
    forecastCardEl.classList.remove("hidden");
    alertCardEl.classList.remove("hidden");
    setStatus(`Showing weather for your GPS location (accuracy ~${Math.round(accuracy)}m).`, "success");
  } catch (error) {
    const gpsMessage = getGeolocationErrorMessage(error);
    setStatus(`${gpsMessage} Trying approximate network location...`, "error");

    try {
      const approx = await fetchApproxLocationFromIP();
      const resolvedApproxLabel = await getBestPlaceLabel(
        approx.latitude,
        approx.longitude,
        "Approximate Location (IP-based)"
      );
      const payload = await fetchWeatherByCoords(approx.latitude, approx.longitude);
      const areaLabel =
        resolvedApproxLabel !== "Approximate Location (IP-based)"
          ? `${resolvedApproxLabel} (approx)`
          : approx.city && approx.country
          ? `Near ${approx.city}, ${approx.country} (approx)`
          : "Approximate Location (IP-based)";

      latestWeatherPayload = { payload, placeLabel: areaLabel };
      renderCurrentWeather(latestWeatherPayload.placeLabel, payload, "Approximate");
      renderForecast(payload);
      renderAlert(latestWeatherPayload.placeLabel, payload);

      weatherCardEl.classList.remove("hidden");
      forecastCardEl.classList.remove("hidden");
      alertCardEl.classList.remove("hidden");
      setStatus("GPS unavailable. Showing weather using approximate network location.", "success");
    } catch (ipError) {
      setStatus(
        `${gpsMessage} Also could not use network location fallback. ${
          ipError.message || ""
        }`.trim(),
        "error"
      );
    }
  } finally {
    isLocating = false;
    myLocationBtnEl.disabled = false;
    myLocationBtnEl.textContent = "My Location";
  }
}

formEl.addEventListener("submit", async (event) => {
  event.preventDefault();
  const cityName = cityInputEl.value.trim();
  if (!cityName) {
    setStatus("Please enter a city name.", "error");
    return;
  }

  try {
    await loadCityWeather(cityName);
  } catch (error) {
    setStatus(error.message || "Something went wrong while loading weather.", "error");
  }
});

myLocationBtnEl.addEventListener("click", loadMyLocationWeather);

checkAlertBtnEl.addEventListener("click", () => {
  if (!latestWeatherPayload) {
    setStatus("Search a city first to check alerts.", "error");
    return;
  }
  renderAlert(latestWeatherPayload.placeLabel, latestWeatherPayload.payload);
  setStatus("Alert message refreshed.", "success");
});

enableNotificationsBtnEl.addEventListener("click", async () => {
  if (!("Notification" in window)) {
    setStatus("This browser does not support notifications.", "error");
    return;
  }

  const permission = await Notification.requestPermission();
  if (permission === "granted") {
    setStatus("Browser notifications enabled.", "success");
  } else {
    setStatus("Notification permission was not granted.", "error");
  }
});

if (sendEmailAlertBtnEl) {
  sendEmailAlertBtnEl.addEventListener("click", async () => {
    const email = getSavedEmail();
    if (!email) {
      setStatus("No saved email found. Please sign in again to save your email.", "error");
      return;
    }
    if (!latestWeatherPayload) {
      setStatus("Search a city first to send an alert email.", "error");
      return;
    }

    const message = rainMessageFromPayload(latestWeatherPayload.payload);
    try {
      await sendEmailViaApi("/api/send-alert", {
        email,
        placeLabel: latestWeatherPayload.placeLabel,
        tempText: currentTempEl.textContent,
        descText: currentDescEl.textContent,
        message
      });
      setStatus(`Weather alert email sent to ${email}.`, "success");
    } catch (error) {
      setStatus(error.message || "Could not send weather alert email.", "error");
    }
  });
}

quickCityButtons.forEach((btn) => {
  btn.addEventListener("click", async () => {
    const city = btn.dataset.city;
    cityInputEl.value = city;
    try {
      await loadCityWeather(city);
    } catch (error) {
      setStatus(error.message || "Could not load quick area weather.", "error");
    }
  });
});

async function ensureWeatherLoadedForMenu() {
  if (latestWeatherPayload) {
    return true;
  }

  const cityToLoad = cityInputEl.value.trim() || "Hyderabad";
  cityInputEl.value = cityToLoad;
  setStatus(`Loading weather for ${cityToLoad}...`, "success");

  try {
    await loadCityWeather(cityToLoad);
    return true;
  } catch (error) {
    setStatus(error.message || "Could not load weather for menu navigation.", "error");
    return false;
  }
}

navLinks.forEach((link) => {
  link.addEventListener("click", async (event) => {
    event.preventDefault();
    const targetId = link.dataset.target;
    const targetEl = document.getElementById(targetId);
    if (!targetEl) {
      return;
    }

    if (targetId !== "hero-shell" && targetEl.classList.contains("hidden")) {
      const loaded = await ensureWeatherLoadedForMenu();
      if (!loaded) {
        return;
      }
    }

    targetEl.scrollIntoView({ behavior: "smooth", block: "start" });
  });
});

function enterApp(userName = "", options = {}) {
  const { silent = false, goHome = true } = options;
  if (authGateEl) {
    authGateEl.classList.add("auth-gate-hidden");
  }
  if (appShellEl) {
    appShellEl.classList.remove("app-shell-hidden");
  }
  updateHomeHeading(userName);
  if (goHome) {
    const heroSection = document.getElementById("hero-shell");
    if (heroSection) {
      requestAnimationFrame(() => {
        heroSection.scrollIntoView({ behavior: "auto", block: "start" });
      });
    }
    history.replaceState(null, "", "#hero-shell");
  }
  if (!silent) {
    setStatus(userName ? `Welcome ${userName}! Search any city to start.` : "Search any city to start.");
  } else {
    setStatus("Search any city to start.");
  }
}

if (signupFormEl) {
  signupFormEl.addEventListener("submit", async (event) => {
    event.preventDefault();

    const mode = signupFormEl.dataset.mode || "new";

    if (mode === "returning") {
      const savedName = signupFormEl.dataset.savedName || "";
      enterApp(savedName, { silent: true });
      return;
    }

    const name = signupNameEl?.value.trim() || "";
    const email = signupEmailEl?.value.trim() || "";

    if (!name || !email) {
      return;
    }

    saveUserProfile(name, email);
    enterApp(name, { silent: true });

    try {
      await sendEmailViaApi("/api/send-welcome", { name, email });
      setStatus(`Welcome email sent to ${email}.`, "success");
    } catch (error) {
      setStatus(
        `${error.message || "Could not send welcome email."} Profile saved on this device.`,
        "error"
      );
    }
  });
}

setupAuthGateForCurrentUser();
