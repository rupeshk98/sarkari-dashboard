import nodemailer from "nodemailer";
import { getSettings } from "./settings-db";

export interface SendEmailOptions {
  to: string;
  subject: string;
  html: string;
  text?: string;
}

/**
 * Get active SMTP configuration from environment variables or settings
 */
const getSmtpConfig = async () => {
  const host = process.env.SMTP_HOST || process.env.EMAIL_SERVER_HOST;
  const port = parseInt(process.env.SMTP_PORT || process.env.EMAIL_SERVER_PORT || "587", 10);
  const user = process.env.SMTP_USER || process.env.SMTP_EMAIL || process.env.EMAIL_SERVER_USER;
  const pass = process.env.SMTP_PASS || process.env.SMTP_PASSWORD || process.env.EMAIL_SERVER_PASSWORD;
  const from = process.env.SMTP_FROM || process.env.EMAIL_FROM || "Fast Sarkari Alert <no-reply@example.com>";
  const secure = process.env.SMTP_SECURE === "true" || port === 465;

  if (host && user && pass) {
    return {
      host,
      port,
      secure,
      auth: { user, pass },
      from,
    };
  }

  // Check database settings
  try {
    const settings = await getSettings();
    const settingsAny = settings as any;
    if (settingsAny.smtpHost && settingsAny.smtpUser && settingsAny.smtpPass) {
      const sPort = parseInt(settingsAny.smtpPort || "587", 10);
      return {
        host: settingsAny.smtpHost,
        port: sPort,
        secure: settingsAny.smtpSecure === true || sPort === 465,
        auth: {
          user: settingsAny.smtpUser,
          pass: settingsAny.smtpPass,
        },
        from: settingsAny.smtpFrom || `Fast Sarkari Alert <${settingsAny.smtpUser}>`,
      };
    }
  } catch (err) {
    console.warn("[EmailService] Failed to load settings SMTP config:", err);
  }

  return null;
};

/**
 * Send an email using SMTP transporter, or log to console if SMTP is not configured
 */
export const sendEmail = async (options: SendEmailOptions): Promise<{ success: boolean; simulated?: boolean; messageId?: string }> => {
  const resendApiKey = process.env.RESEND_API_KEY;
  if (resendApiKey) {
    const from = process.env.SMTP_FROM || process.env.EMAIL_FROM || "Fast Sarkari Alert <onboarding@resend.dev>";
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${resendApiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: [options.to],
        subject: options.subject,
        html: options.html,
        ...(options.text ? { text: options.text } : {}),
      }),
      signal: AbortSignal.timeout(10000),
    });

    const data = await res.json().catch(() => ({})) as { id?: string; message?: string };
    if (!res.ok) {
      throw new Error(`Failed to deliver email via Resend: ${data.message || res.statusText}`);
    }
    return { success: true, messageId: data.id };
  }

  const config = await getSmtpConfig();

  if (!config) {
    console.log("\n===========================================================");
    console.log(`[Fast Sarkari Alert - Email Dispatch (Simulation)]`);
    console.log(`To: ${options.to}`);
    console.log(`Subject: ${options.subject}`);
    console.log(`Text Preview: ${options.text || options.html.replace(/<[^>]*>?/gm, "").slice(0, 150)}...`);
    console.log(`Note: To send real emails, set SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS in dashboard/.env`);
    console.log("===========================================================\n");
    return { success: true, simulated: true };
  }

  try {
    const transporter = nodemailer.createTransport({
      host: config.host,
      port: config.port,
      secure: config.secure,
      auth: config.auth,
    });

    const info = await transporter.sendMail({
      from: config.from,
      to: options.to,
      subject: options.subject,
      text: options.text,
      html: options.html,
    });

    return { success: true, messageId: info.messageId };
  } catch (error: any) {
    console.error("[EmailService] Failed to send email via SMTP:", error?.message || error);
    throw new Error(`Failed to deliver email: ${error?.message || "SMTP error"}`);
  }
};

/**
 * Send a 6-digit OTP email for password reset with modern, premium styling
 */
export const sendPasswordResetOtpEmail = async (toEmail: string, otpCode: string, userName?: string): Promise<{ success: boolean; simulated?: boolean }> => {
  const recipientName = userName || "Administrator";
  const subject = `Your Password Reset Code: ${otpCode} - Fast Sarkari Alert`;
  const logoUrl = "https://ik.imagekit.io/ju7t0vyvd/sarkariresult/logo.webp?updatedAt=1785274075146";
  const currentYear = new Date().getFullYear();

  // Split the 6 digits for sleek individual display boxes
  const digits = otpCode.trim().split("");

  const html = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta http-equiv="X-UA-Compatible" content="IE=edge">
  <title>Reset Your Password</title>
  <!--[if mso]>
  <style type="text/css">
    body, table, td { font-family: Arial, Helvetica, sans-serif !important; }
  </style>
  <![endif]-->
</head>
<body style="margin: 0; padding: 0; background-color: #f1f5f9; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; -webkit-font-smoothing: antialiased; -moz-osx-font-smoothing: grayscale; color: #1e293b;">
  <table width="100%" border="0" cellspacing="0" cellpadding="0" style="background-color: #f1f5f9; padding: 48px 12px;">
    <tr>
      <td align="center">
        <!-- Main Container Card -->
        <table width="100%" border="0" cellspacing="0" cellpadding="0" style="max-width: 520px; background-color: #ffffff; border-radius: 18px; border: 1px solid #e2e8f0; overflow: hidden; box-shadow: 0 12px 32px -4px rgba(15, 23, 42, 0.08), 0 4px 12px -2px rgba(15, 23, 42, 0.04);">
          
          <!-- Top Brand Header -->
          <tr>
            <td style="padding: 32px 36px 24px 36px; border-bottom: 1px solid #f1f5f9;">
              <table width="100%" border="0" cellspacing="0" cellpadding="0">
                <tr>
                  <td align="left" valign="middle">
                    <table border="0" cellspacing="0" cellpadding="0">
                      <tr>
                        <td valign="middle" style="padding-right: 12px;">
                          <img src="${logoUrl}" alt="Fast Sarkari Alert" width="40" height="40" style="display: block; border-radius: 10px; object-fit: contain; width: 40px; height: 40px;" />
                        </td>
                        <td valign="middle">
                          <div style="font-size: 16px; font-weight: 800; color: #0f172a; letter-spacing: -0.3px; line-height: 1.2;">Fast Sarkari Alert</div>
                          <div style="font-size: 11px; font-weight: 600; color: #64748b; text-transform: uppercase; letter-spacing: 0.8px; margin-top: 2px;">Admin Security Portal</div>
                        </td>
                      </tr>
                    </table>
                  </td>
                  <td align="right" valign="middle">
                    <span style="display: inline-block; background-color: #f8fafc; color: #475569; font-size: 11px; font-weight: 600; padding: 5px 11px; border-radius: 9999px; border: 1px solid #e2e8f0; text-transform: uppercase; letter-spacing: 0.5px;">
                      Verification
                    </span>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Body Content -->
          <tr>
            <td style="padding: 36px 36px 28px 36px;">
              <h1 style="margin: 0 0 12px 0; color: #0f172a; font-size: 22px; font-weight: 800; letter-spacing: -0.5px; line-height: 1.3;">
                Reset your password
              </h1>
              <p style="margin: 0 0 24px 0; color: #475569; font-size: 14px; line-height: 1.6;">
                Hello <strong>${recipientName}</strong>,<br>
                We received a request to reset the password for your account associated with <span style="color: #2563eb; font-weight: 600;">${toEmail}</span>. Use the verification code below to complete the reset.
              </p>
              
              <!-- OTP Display Box -->
              <div style="margin: 28px 0; padding: 28px 20px; background: linear-gradient(180deg, #f8fafc 0%, #f1f5f9 100%); border-radius: 14px; border: 1px solid #e2e8f0; text-align: center;">
                <p style="margin: 0 0 16px 0; color: #64748b; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 1.5px;">
                  Your 6-Digit Verification Code
                </p>

                <!-- Individual Digit Boxes -->
                <table border="0" cellspacing="6" cellpadding="0" align="center" style="margin: 0 auto;">
                  <tr>
                    ${digits.map((digit) => `
                      <td width="46" height="52" align="center" valign="middle" style="width: 46px; height: 52px; background-color: #ffffff; border: 1.5px solid #cbd5e1; border-radius: 10px; font-size: 26px; font-weight: 800; color: #0f172a; font-family: ui-monospace, 'SF Mono', Menlo, Consolas, monospace; box-shadow: 0 2px 4px rgba(15, 23, 42, 0.04);">
                        ${digit}
                      </td>
                    `).join("")}
                  </tr>
                </table>

                <!-- Expiry Pill -->
                <div style="margin-top: 16px;">
                  <span style="display: inline-flex; align-items: center; color: #d97706; background-color: #fef3c7; border: 1px solid #fde68a; font-size: 11px; font-weight: 600; padding: 3px 10px; border-radius: 9999px;">
                    ⏱ Valid for 10 minutes only
                  </span>
                </div>
              </div>

              <!-- Security Information Callout -->
              <table width="100%" border="0" cellspacing="0" cellpadding="0" style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; margin-top: 24px;">
                <tr>
                  <td style="padding: 16px 18px;">
                    <table border="0" cellspacing="0" cellpadding="0" width="100%">
                      <tr>
                        <td width="24" valign="top" style="padding-right: 12px; font-size: 16px; line-height: 1;">
                          🛡️
                        </td>
                        <td valign="top" style="color: #64748b; font-size: 12px; line-height: 1.5;">
                          <strong style="color: #334155;">Security Reminder:</strong> Never share your verification code with anyone. Fast Sarkari Alert administrators will never ask for your OTP. If you did not make this request, you can safely ignore this email.
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
              </table>

              <!-- Help Text -->
              <p style="margin: 24px 0 0 0; color: #94a3b8; font-size: 12px; line-height: 1.5; text-align: center;">
                Need help? Contact support at <a href="mailto:fastsarkarialert@gmail.com" style="color: #2563eb; text-decoration: none; font-weight: 500;">fastsarkarialert@gmail.com</a>
              </p>
            </td>
          </tr>

          <!-- Subtle Footer -->
          <tr>
            <td style="padding: 20px 36px; background-color: #fafbfc; border-top: 1px solid #f1f5f9; text-align: center;">
              <p style="margin: 0; color: #94a3b8; font-size: 11px; line-height: 1.5;">
                &copy; ${currentYear} Fast Sarkari Alert. All rights reserved.<br>
                This is an automated security notification.
              </p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>
  `;

  const text = `Fast Sarkari Alert - Password Reset Code\n\nHello ${recipientName},\n\nYour 6-digit verification code is: ${otpCode}\n\nThis code is valid for 10 minutes only.\n\nIf you did not request a password reset, please ignore this email or secure your account.\n\n© ${currentYear} Fast Sarkari Alert.`;

  return sendEmail({
    to: toEmail,
    subject,
    html,
    text,
  });
};
