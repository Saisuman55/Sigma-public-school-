import nodemailer from "nodemailer";
import { FALLBACK_SCHOOL_SETTINGS } from "./fallback-data";
import { createServiceRoleClient } from "./supabase/admin";

export interface EnquiryNotificationPayload {
  referenceNumber: string;
  parentName: string;
  studentName: string;
  interestedClass: string;
  mobile: string;
  email: string;
  callbackMethod: string;
  callbackTime: string;
  message: string;
}

function escapeHtml(input: string): string {
  return input
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

const DEFAULT_ENQUIRY_ADMIN_EMAIL = "saisumansamantaray184@gmail.com";

async function resolveAdminEmail(): Promise<string> {
  const envEmail = process.env.ADMIN_NOTIFICATION_EMAIL?.trim();
  if (envEmail) return envEmail;

  if (DEFAULT_ENQUIRY_ADMIN_EMAIL) {
    return DEFAULT_ENQUIRY_ADMIN_EMAIL;
  }

  try {
    const supabaseAdmin = createServiceRoleClient();
    if (supabaseAdmin) {
      const { data } = await supabaseAdmin
        .from("school_settings")
        .select("email")
        .eq("id", 1)
        .maybeSingle();
      if (data?.email && String(data.email).trim().length > 0) {
        return String(data.email).trim();
      }
    }
  } catch {
    // Fall back to default school email below
  }

  return FALLBACK_SCHOOL_SETTINGS.email;
}

/**
 * Sends new admission enquiry details to the school admin email when
 * RESEND_API_KEY (or ENQUIRY_WEBHOOK_URL) is configured. Never throws so
 * parent enquiry submission always succeeds once saved in Supabase.
 */
export async function sendEnquiryAdminNotification(
  payload: EnquiryNotificationPayload
): Promise<{
  sent: boolean;
  provider?: "smtp" | "resend" | "webhook";
  reason?: string;
}> {
  const smtpUser = process.env.SMTP_USER?.trim();
  const smtpPass = process.env.SMTP_PASS?.trim();
  const resendApiKey = process.env.RESEND_API_KEY?.trim();
  const webhookUrl = process.env.ENQUIRY_WEBHOOK_URL?.trim();

  if (!(smtpUser && smtpPass) && !resendApiKey && !webhookUrl) {
    return { sent: false, reason: "Email provider not configured" };
  }

  const adminEmail = await resolveAdminEmail();
  const subject = `New Admission Enquiry (${payload.referenceNumber}) — ${payload.studentName} (${payload.interestedClass})`;

  const textBody = [
    "New Admission Enquiry — Sigma Public School, Khordha",
    `Reference Number: ${payload.referenceNumber}`,
    `Parent / Guardian: ${payload.parentName}`,
    `Student Name: ${payload.studentName}`,
    `Class Applying For: ${payload.interestedClass}`,
    `Mobile: ${payload.mobile}`,
    `Email: ${payload.email || "Not provided"}`,
    `Preferred Callback: ${payload.callbackMethod} (${payload.callbackTime || "Anytime"})`,
    `Message: ${payload.message || "None"}`,
  ].join("\n");

  const htmlBody = `
    <div style="font-family: Arial, sans-serif; color: #1E2A3A; max-width: 600px;">
      <div style="background: #102B52; color: #FFFFFF; padding: 16px 20px; border-radius: 8px 8px 0 0;">
        <h2 style="margin: 0; font-size: 18px;">New Admission Enquiry</h2>
        <p style="margin: 4px 0 0; font-size: 13px; color: #F4D08A;">
          Reference: ${escapeHtml(payload.referenceNumber)}
        </p>
      </div>
      <div style="border: 1px solid #C9C0AE; border-top: none; padding: 20px; background: #F2EDE2; border-radius: 0 0 8px 8px;">
        <table style="width: 100%; border-collapse: collapse; font-size: 14px;">
          <tr><td style="padding: 6px 0; font-weight: bold; width: 170px;">Parent / Guardian:</td><td>${escapeHtml(payload.parentName)}</td></tr>
          <tr><td style="padding: 6px 0; font-weight: bold;">Student Name:</td><td>${escapeHtml(payload.studentName)}</td></tr>
          <tr><td style="padding: 6px 0; font-weight: bold;">Class Applying For:</td><td>${escapeHtml(payload.interestedClass)}</td></tr>
          <tr><td style="padding: 6px 0; font-weight: bold;">Mobile:</td><td>${escapeHtml(payload.mobile)}</td></tr>
          <tr><td style="padding: 6px 0; font-weight: bold;">Parent Email:</td><td>${escapeHtml(payload.email || "Not provided")}</td></tr>
          <tr><td style="padding: 6px 0; font-weight: bold;">Preferred Callback:</td><td>${escapeHtml(payload.callbackMethod)} (${escapeHtml(payload.callbackTime || "Anytime")})</td></tr>
          <tr><td style="padding: 6px 0; font-weight: bold; vertical-align: top;">Message:</td><td>${escapeHtml(payload.message || "None")}</td></tr>
        </table>
      </div>
    </div>
  `;

  if (smtpUser && smtpPass) {
    try {
      const smtpHost = process.env.SMTP_HOST?.trim() || "smtp.gmail.com";
      const smtpPort = Number(process.env.SMTP_PORT || "465");
      const smtpFrom =
        process.env.SMTP_FROM_EMAIL?.trim() ||
        `Sigma Public School <${smtpUser}>`;

      const transporter = nodemailer.createTransport({
        host: smtpHost,
        port: smtpPort,
        secure: smtpPort === 465,
        auth: {
          user: smtpUser,
          pass: smtpPass,
        },
        connectionTimeout: 5000,
        greetingTimeout: 5000,
        socketTimeout: 5000,
      });

      await transporter.sendMail({
        from: smtpFrom,
        to: adminEmail,
        ...(payload.email ? { replyTo: payload.email } : {}),
        subject,
        text: textBody,
        html: htmlBody,
      });

      return { sent: true, provider: "smtp" };
    } catch (err) {
      console.error("[enquiry-email] SMTP send failed:", err);
    }
  }

  if (resendApiKey) {
    try {
      const fromAddress =
        process.env.RESEND_FROM_EMAIL?.trim() ||
        "Sigma Public School <onboarding@resend.dev>";

      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${resendApiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: fromAddress,
          to: [adminEmail],
          ...(payload.email ? { reply_to: payload.email } : {}),
          subject,
          text: textBody,
          html: htmlBody,
        }),
        signal: AbortSignal.timeout(5000),
      });

      if (res.ok) {
        return { sent: true, provider: "resend" };
      }
      console.error("[enquiry-email] Resend returned status", res.status);
    } catch (err) {
      console.error("[enquiry-email] Resend request failed:", err);
    }
  }

  if (webhookUrl) {
    try {
      const res = await fetch(webhookUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          to: adminEmail,
          subject,
          text: textBody,
          enquiry: payload,
        }),
        signal: AbortSignal.timeout(5000),
      });
      if (res.ok) {
        return { sent: true, provider: "webhook" };
      }
    } catch (err) {
      console.error("[enquiry-email] Webhook request failed:", err);
    }
  }

  return { sent: false, reason: "Delivery attempt failed" };
}
