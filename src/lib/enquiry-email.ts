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

const DEFAULT_ENQUIRY_ADMIN_EMAIL = "swaggersamantaray@gmail.com";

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
  const siteUrl = (
    process.env.NEXT_PUBLIC_SITE_URL?.trim() ||
    "https://sigma-public-school.vercel.app"
  ).replace(/\/+$/, "");
  const submittedAtIst = new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date());

  const cleanDigits = payload.mobile.replace(/\D/g, "");
  const telHref =
    cleanDigits.length === 10 ? `tel:+91${cleanDigits}` : `tel:${cleanDigits}`;
  const waHref =
    cleanDigits.length === 10
      ? `https://wa.me/91${cleanDigits}`
      : `https://wa.me/${cleanDigits}`;

  const subject = `[Admission Enquiry] ${payload.referenceNumber} — ${payload.studentName} (${payload.interestedClass})`;

  const textBody = [
    "SIGMA PUBLIC SCHOOL, KHORDHA — NEW ADMISSION ENQUIRY",
    "=====================================================",
    `Reference Number : ${payload.referenceNumber}`,
    `Submitted On     : ${submittedAtIst} IST`,
    "",
    "APPLICANT & PARENT DETAILS",
    "--------------------------",
    `Student Name     : ${payload.studentName}`,
    `Class Applying   : ${payload.interestedClass}`,
    `Parent / Guardian: ${payload.parentName}`,
    "",
    "CONTACT & CALLBACK",
    "------------------",
    `Mobile Number    : +91 ${cleanDigits}`,
    `Parent Email     : ${payload.email || "Not provided"}`,
    `Callback Method  : ${payload.callbackMethod}`,
    `Preferred Time   : ${payload.callbackTime || "Anytime"}`,
    "",
    "PARENT MESSAGE / QUERY",
    "----------------------",
    payload.message || "No additional message provided.",
    "",
    `Manage in Admin CMS: ${siteUrl}/admin/enquiries`,
  ].join("\n");

  const formattedMessageHtml = payload.message
    ? escapeHtml(payload.message).replaceAll("\n", "<br />")
    : '<span style="color: #64748B;">No additional message provided.</span>';

  const htmlBody = `
    <div style="font-family: 'Segoe UI', Arial, sans-serif; color: #1E2A3A; max-width: 640px; margin: 0 auto; background: #D5CDBE; padding: 20px; border-radius: 12px;">
      <div style="background: #102B52; color: #FFFFFF; padding: 20px 24px; border-radius: 10px 10px 0 0; border-bottom: 3px solid #D9A441;">
        <p style="margin: 0; font-size: 11px; font-weight: bold; letter-spacing: 0.08em; text-transform: uppercase; color: #F4D08A;">
          Sigma Public School • Khordha, Odisha
        </p>
        <h2 style="margin: 6px 0 0; font-size: 20px; font-weight: 700;">
          New Admission Enquiry
        </h2>
        <p style="margin: 6px 0 0; font-size: 13px; color: #CBD5E1;">
          Reference: <strong style="color: #FFFFFF; font-family: monospace;">${escapeHtml(payload.referenceNumber)}</strong>
          &nbsp;•&nbsp; ${escapeHtml(submittedAtIst)} IST
        </p>
      </div>

      <div style="background: #E4DDD0; border: 1px solid #B3AA96; border-top: none; padding: 24px; border-radius: 0 0 10px 10px;">
        <h3 style="margin: 0 0 10px; font-size: 12px; text-transform: uppercase; letter-spacing: 0.06em; color: #102B52;">
          Applicant &amp; Parent Details
        </h3>
        <table style="width: 100%; border-collapse: collapse; font-size: 14px; background: #F2EDE2; border: 1px solid #C9C0AE; border-radius: 8px; overflow: hidden;">
          <tr style="border-bottom: 1px solid #D4CCB9;">
            <td style="padding: 10px 14px; font-weight: 600; width: 180px; color: #2B384A;">Student Name</td>
            <td style="padding: 10px 14px; font-weight: 700; color: #102B52;">${escapeHtml(payload.studentName)}</td>
          </tr>
          <tr style="border-bottom: 1px solid #D4CCB9; background: #EAE4D7;">
            <td style="padding: 10px 14px; font-weight: 600; color: #2B384A;">Class Applying For</td>
            <td style="padding: 10px 14px; font-weight: 700; color: #102B52;">${escapeHtml(payload.interestedClass)}</td>
          </tr>
          <tr>
            <td style="padding: 10px 14px; font-weight: 600; color: #2B384A;">Parent / Guardian</td>
            <td style="padding: 10px 14px; color: #1E2A3A;">${escapeHtml(payload.parentName)}</td>
          </tr>
        </table>

        <h3 style="margin: 20px 0 10px; font-size: 12px; text-transform: uppercase; letter-spacing: 0.06em; color: #102B52;">
          Contact &amp; Callback Preferences
        </h3>
        <table style="width: 100%; border-collapse: collapse; font-size: 14px; background: #F2EDE2; border: 1px solid #C9C0AE; border-radius: 8px; overflow: hidden;">
          <tr style="border-bottom: 1px solid #D4CCB9;">
            <td style="padding: 10px 14px; font-weight: 600; width: 180px; color: #2B384A;">Mobile Number</td>
            <td style="padding: 10px 14px;">
              <a href="${escapeHtml(telHref)}" style="color: #1D4F91; font-weight: 700; text-decoration: none;">+91 ${escapeHtml(cleanDigits)}</a>
            </td>
          </tr>
          <tr style="border-bottom: 1px solid #D4CCB9; background: #EAE4D7;">
            <td style="padding: 10px 14px; font-weight: 600; color: #2B384A;">Parent Email</td>
            <td style="padding: 10px 14px;">
              ${
                payload.email
                  ? `<a href="mailto:${escapeHtml(payload.email)}" style="color: #1D4F91; text-decoration: none;">${escapeHtml(payload.email)}</a>`
                  : '<span style="color: #64748B;">Not provided</span>'
              }
            </td>
          </tr>
          <tr>
            <td style="padding: 10px 14px; font-weight: 600; color: #2B384A;">Preferred Callback</td>
            <td style="padding: 10px 14px; color: #1E2A3A;">
              <strong>${escapeHtml(payload.callbackMethod)}</strong> (${escapeHtml(payload.callbackTime || "Anytime")})
            </td>
          </tr>
        </table>

        <h3 style="margin: 20px 0 8px; font-size: 12px; text-transform: uppercase; letter-spacing: 0.06em; color: #102B52;">
          Parent Message / Query
        </h3>
        <div style="background: #F2EDE2; border: 1px solid #C9C0AE; border-left: 4px solid #D9A441; padding: 12px 14px; border-radius: 6px; font-size: 14px; line-height: 1.5; color: #1E2A3A;">
          ${formattedMessageHtml}
        </div>

        <div style="margin-top: 22px; padding-top: 16px; border-top: 1px solid #B3AA96;">
          <a href="${escapeHtml(siteUrl)}/admin/enquiries" style="display: inline-block; background: #102B52; color: #FFFFFF; font-size: 13px; font-weight: 700; text-decoration: none; padding: 10px 16px; border-radius: 8px; margin-right: 8px;">
            Open Admin Enquiries
          </a>
          <a href="${escapeHtml(waHref)}" style="display: inline-block; background: #15803D; color: #FFFFFF; font-size: 13px; font-weight: 700; text-decoration: none; padding: 10px 16px; border-radius: 8px;">
            Message on WhatsApp
          </a>
        </div>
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
