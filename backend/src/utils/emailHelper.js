const sendgrid = require('@sendgrid/mail');
const logger = require('../utils/logger');

if (process.env.SENDGRID_API_KEY) {
  sendgrid.setApiKey(process.env.SENDGRID_API_KEY);
}

/**
 * Sends an email via SendGrid.
 * @param {Object} params
 * @param {string} params.to - Recipient email.
 * @param {string} params.subject - Email subject.
 * @param {string} params.html - HTML body.
 */
async function sendEmail({ to, subject, html }) {
  if (!process.env.SENDGRID_API_KEY) {
    logger.warn('SendGrid API key not set; email not sent');
    return;
  }
  const msg = {
    to,
    from: process.env.FROM_EMAIL || 'no-reply@voluntech.org',
    subject,
    html,
  };
  try {
    await sendgrid.send(msg);
    logger.info(`Email sent to ${to}`);
  } catch (err) {
    logger.error('SendGrid send error:', err);
    throw err;
  }
}

module.exports = { sendEmail };

