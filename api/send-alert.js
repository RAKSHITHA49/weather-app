const nodemailer = require("nodemailer");

function getTransporter() {
  const host = process.env.SMTP_HOST;
  const port = Number(process.env.SMTP_PORT || 587);
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;

  if (!host || !user || !pass) {
    throw new Error("SMTP is not configured.");
  }

  return nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: { user, pass }
  });
}

function getFromAddress() {
  const fromEmail = process.env.FROM_EMAIL || process.env.SMTP_USER;
  const fromName = process.env.FROM_NAME || "Weather Alert App";
  return `${fromName} <${fromEmail}>`;
}

module.exports = async (req, res) => {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const { email, placeLabel, tempText, descText, message } = req.body || {};
    if (!email || !placeLabel || !message) {
      return res.status(400).json({ error: "email, placeLabel and message are required." });
    }

    const transporter = getTransporter();
    await transporter.sendMail({
      from: getFromAddress(),
      to: email,
      subject: `Weather alert for ${placeLabel}`,
      text:
        `Hello,\n\n${message}\n\n` +
        `Location: ${placeLabel}\n` +
        `Temperature: ${tempText || "-"}\n` +
        `Condition: ${descText || "-"}\n\n` +
        "- Weather Alert App"
    });

    return res.status(200).json({ ok: true });
  } catch (error) {
    return res.status(500).json({ error: error.message || "Failed to send weather alert email." });
  }
};
