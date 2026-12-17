import nodemailer from 'nodemailer';
import db from './db.js';

let transporter = null;

const getTransporter = async () => {
  if (transporter) return transporter;

  if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) {
    transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT) || 587,
      secure: process.env.SMTP_SECURE === 'true',
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });
    return transporter;
  }

  // Development/Sandbox fallback: test account or mock logger
  try {
    const testAccount = await nodemailer.createTestAccount();
    transporter = nodemailer.createTransport({
      host: 'smtp.ethereal.email',
      port: 587,
      secure: false,
      auth: {
        user: testAccount.user,
        pass: testAccount.pass,
      },
    });
  } catch (err) {
    // Pure memory fallback if offline
    transporter = {
      sendMail: async (options) => ({
        messageId: `sim-mail-${Date.now()}`,
        simulated: true,
        options,
      }),
    };
  }
  return transporter;
};

const sendEmail = async ({ to, subject, html, logType = 'TRANSACTIONAL_EMAIL' }) => {
  try {
    const mailer = await getTransporter();
    const fromAddress = process.env.MAIL_FROM || '"Nile Space" <domains@nile.ng>';

    const info = await mailer.sendMail({
      from: fromAddress,
      to,
      subject,
      html,
    });

    const previewUrl = nodemailer.getTestMessageUrl ? nodemailer.getTestMessageUrl(info) : null;
    console.log(`[EMAIL_SENT] "${subject}" to ${to} (ID: ${info.messageId}) ${previewUrl ? `Preview: ${previewUrl}` : ''}`);

    // Log to database audit trail
    try {
      db.prepare(`
        INSERT INTO audit_logs (event_type, reference, details)
        VALUES (?, ?, ?)
      `).run(
        logType,
        to,
        JSON.stringify({ subject, messageId: info.messageId, previewUrl, sentAt: new Date().toISOString() })
      );
    } catch (e) {
      // ignore db logging failure
    }

    return { success: true, messageId: info.messageId, previewUrl };
  } catch (error) {
    console.error(`[EMAIL_ERROR] Failed sending email to ${to}:`, error.message);
    return { success: false, error: error.message };
  }
};

/**
 * Domain Registration Confirmation Email
 */
export const sendRegistrationConfirmationEmail = async ({
  customerEmail,
  customerName,
  domainName,
  expiryDate,
  amountNgn,
  paymentReference,
  nameservers,
}) => {
  const formattedExpiry = new Date(expiryDate).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  const html = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 600px; margin: 0 auto; background-color: #FFF7ED; padding: 32px 24px; color: #201D2A;">
      <div style="text-align: center; margin-bottom: 24px;">
        <h1 style="color: #201D2A; font-size: 24px; font-weight: 800; margin: 0;">Nile Space</h1>
        <p style="color: #67607F; font-size: 14px; margin-top: 4px;">Nile Africa Technologies Ltd</p>
      </div>
      
      <div style="background-color: #ffffff; border-radius: 16px; padding: 32px 24px; border: 1px solid #FFEED9; box-shadow: 0 4px 12px rgba(32, 29, 42, 0.04);">
        <div style="display: inline-block; background-color: #EEF0FE; color: #3046F5; padding: 6px 14px; border-radius: 9999px; font-size: 13px; font-weight: 700; margin-bottom: 16px;">
          ✓ Registration Confirmed
        </div>
        
        <h2 style="font-size: 20px; color: #201D2A; margin: 0 0 12px 0;">Your domain is officially yours, ${customerName}!</h2>
        <p style="font-size: 15px; color: #47425B; line-height: 1.5; margin: 0 0 24px 0;">
          The registrar has confirmed your 1-year registration for <strong>${domainName}</strong>. Your domain is active and ready in your account.
        </p>

        <div style="background-color: #FFF7ED; border-radius: 12px; padding: 20px; margin-bottom: 24px;">
          <table style="width: 100%; border-collapse: collapse; font-size: 14px;">
            <tr>
              <td style="color: #67607F; padding: 6px 0;">Domain:</td>
              <td style="text-align: right; font-weight: 700; color: #201D2A;">${domainName}</td>
            </tr>
            <tr>
              <td style="color: #67607F; padding: 6px 0;">Term:</td>
              <td style="text-align: right; font-weight: 600; color: #201D2A;">1 Year</td>
            </tr>
            <tr>
              <td style="color: #67607F; padding: 6px 0;">Confirmed Expiry:</td>
              <td style="text-align: right; font-weight: 700; color: #3046F5;">${formattedExpiry}</td>
            </tr>
            <tr>
              <td style="color: #67607F; padding: 6px 0;">Amount Paid:</td>
              <td style="text-align: right; font-weight: 700; color: #201D2A;">₦${amountNgn.toLocaleString()}</td>
            </tr>
            <tr>
              <td style="color: #67607F; padding: 6px 0;">Payment Reference:</td>
              <td style="text-align: right; font-family: monospace; color: #47425B;">${paymentReference}</td>
            </tr>
          </table>
        </div>

        <div style="margin-bottom: 24px;">
          <h3 style="font-size: 14px; text-transform: uppercase; letter-spacing: 0.05em; color: #67607F; margin: 0 0 8px 0;">Active Nameservers:</h3>
          <p style="font-family: monospace; font-size: 13px; color: #201D2A; background-color: #F2F0FA; padding: 12px; border-radius: 8px; margin: 0;">
            ${(nameservers || ['ns1.hostafrica.com', 'ns2.hostafrica.com']).join('<br>')}
          </p>
        </div>

        <p style="font-size: 13px; color: #8E87A8; line-height: 1.5; margin: 0;">
          Need to change nameservers or manage DNS? You can manage your domain at any time from your Nile Space dashboard.
        </p>
      </div>

      <div style="text-align: center; margin-top: 24px; font-size: 12px; color: #8E87A8;">
        © 2026 Nile Africa Technologies Ltd. All rights reserved.
      </div>
    </div>
  `;

  return sendEmail({
    to: customerEmail,
    subject: `Confirmed: ${domainName} is now registered`,
    html,
    logType: 'REGISTRATION_CONFIRMATION',
  });
};

/**
 * Registration Definitively Failed / Refund Initiated (vela.ng scenario)
 */
export const sendRegistrationFailedRefundEmail = async ({
  customerEmail,
  customerName,
  domainName,
  amountNgn,
  paymentReference,
  caseNumber,
  reason,
}) => {
  const html = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 600px; margin: 0 auto; background-color: #FFF7ED; padding: 32px 24px; color: #201D2A;">
      <div style="text-align: center; margin-bottom: 24px;">
        <h1 style="color: #201D2A; font-size: 24px; font-weight: 800; margin: 0;">Nile Space</h1>
        <p style="color: #67607F; font-size: 14px; margin-top: 4px;">Nile Africa Technologies Ltd</p>
      </div>
      
      <div style="background-color: #ffffff; border-radius: 16px; padding: 32px 24px; border: 1px solid #FFEED9; box-shadow: 0 4px 12px rgba(32, 29, 42, 0.04);">
        <div style="display: inline-block; background-color: #FFF3EE; color: #F28F6E; padding: 6px 14px; border-radius: 9999px; font-size: 13px; font-weight: 700; margin-bottom: 16px;">
          ⚠ Registration Update & Refund Initiated
        </div>
        
        <h2 style="font-size: 20px; color: #201D2A; margin: 0 0 12px 0;">Important update regarding ${domainName}</h2>
        <p style="font-size: 15px; color: #47425B; line-height: 1.5; margin: 0 0 20px 0;">
          Hello ${customerName}, your payment was received, but when our systems attempted to complete the registration with the registrar registry, the registration could not be fulfilled.
        </p>

        <div style="background-color: #FFF3EE; border-left: 4px solid #FFB69D; padding: 14px; border-radius: 8px; margin-bottom: 20px;">
          <p style="margin: 0; font-size: 13px; color: #201D2A;">
            <strong>Reason:</strong> ${reason || 'Registry lock or conflict at time of registrar fulfillment.'}
          </p>
        </div>

        <div style="background-color: #FFF7ED; border-radius: 12px; padding: 20px; margin-bottom: 24px;">
          <table style="width: 100%; border-collapse: collapse; font-size: 14px;">
            <tr>
              <td style="color: #67607F; padding: 6px 0;">Case Number:</td>
              <td style="text-align: right; font-weight: 700; color: #3046F5;">${caseNumber}</td>
            </tr>
            <tr>
              <td style="color: #67607F; padding: 6px 0;">Refund Amount:</td>
              <td style="text-align: right; font-weight: 700; color: #201D2A;">₦${amountNgn.toLocaleString()}</td>
            </tr>
            <tr>
              <td style="color: #67607F; padding: 6px 0;">Payment Reference:</td>
              <td style="text-align: right; font-family: monospace; color: #47425B;">${paymentReference}</td>
            </tr>
            <tr>
              <td style="color: #67607F; padding: 6px 0;">Refund Status:</td>
              <td style="text-align: right; font-weight: 700; color: #F28F6E;">Queued for 100% Refund</td>
            </tr>
          </table>
        </div>

        <p style="font-size: 14px; color: #47425B; line-height: 1.5; margin: 0 0 16px 0;">
          A full refund has been initiated to your original payment method. You can track this refund case in your Nile Space account at any time.
        </p>
        <p style="font-size: 13px; color: #8E87A8; line-height: 1.5; margin: 0;">
          If you wish to register an alternative domain, please visit Nile Space to make your explicit selection.
        </p>
      </div>

      <div style="text-align: center; margin-top: 24px; font-size: 12px; color: #8E87A8;">
        © 2026 Nile Africa Technologies Ltd. All rights reserved.
      </div>
    </div>
  `;

  return sendEmail({
    to: customerEmail,
    subject: `Notice: Registration status for ${domainName} and refund`,
    html,
    logType: 'REGISTRATION_FAILED_REFUND',
  });
};

/**
 * Expiry Reminder Email (30, 7, 1 day)
 */
export const sendExpiryReminderEmail = async ({
  customerEmail,
  customerName,
  domainName,
  expiryDate,
  daysLeft,
  renewalPriceNgn,
}) => {
  const formattedExpiry = new Date(expiryDate).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  const html = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 600px; margin: 0 auto; background-color: #FFF7ED; padding: 32px 24px; color: #201D2A;">
      <div style="text-align: center; margin-bottom: 24px;">
        <h1 style="color: #201D2A; font-size: 24px; font-weight: 800; margin: 0;">Nile Space</h1>
      </div>
      
      <div style="background-color: #ffffff; border-radius: 16px; padding: 32px 24px; border: 1px solid #FFEED9;">
        <div style="display: inline-block; background-color: #FFF3EE; color: #201D2A; padding: 6px 14px; border-radius: 9999px; font-size: 13px; font-weight: 700; margin-bottom: 16px;">
          ⏱ Domain Expiry Reminder: ${daysLeft} Day${daysLeft === 1 ? '' : 's'} Left
        </div>
        
        <h2 style="font-size: 20px; color: #201D2A; margin: 0 0 12px 0;">Renew ${domainName} before it expires</h2>
        <p style="font-size: 15px; color: #47425B; line-height: 1.5; margin: 0 0 20px 0;">
          Hi ${customerName}, your domain <strong>${domainName}</strong> will expire on <strong>${formattedExpiry}</strong>. Renew today to keep your services uninterrupted.
        </p>

        <div style="background-color: #FFF7ED; border-radius: 12px; padding: 20px; margin-bottom: 24px;">
          <table style="width: 100%; border-collapse: collapse; font-size: 14px;">
            <tr>
              <td style="color: #67607F; padding: 6px 0;">Domain:</td>
              <td style="text-align: right; font-weight: 700; color: #201D2A;">${domainName}</td>
            </tr>
            <tr>
              <td style="color: #67607F; padding: 6px 0;">Renewal Period:</td>
              <td style="text-align: right; font-weight: 600; color: #201D2A;">1 Year</td>
            </tr>
            <tr>
              <td style="color: #67607F; padding: 6px 0;">Renewal Price:</td>
              <td style="text-align: right; font-weight: 700; color: #3046F5;">₦${renewalPriceNgn.toLocaleString()}</td>
            </tr>
          </table>
        </div>

        <p style="font-size: 13px; color: #8E87A8;">
          You can renew directly with one click from your Nile Space "My domains" dashboard.
        </p>
      </div>
    </div>
  `;

  return sendEmail({
    to: customerEmail,
    subject: `Action Required: ${domainName} expires in ${daysLeft} day${daysLeft === 1 ? '' : 's'}`,
    html,
    logType: 'EXPIRY_REMINDER',
  });
};
