import "server-only";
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

export function sanitizeEmailHeader(input: string): string {
  return input.replace(/[\r\n]+/g, " ").trim();
}

export function isValidEmailAddress(email: string): boolean {
  const cleaned = sanitizeEmailHeader(email);
  return (
    cleaned.length > 3 &&
    cleaned.length <= 254 &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleaned)
  );
}

export async function resolveAdminEmail(): Promise<string> {
  const envEmail =
    process.env.SCHOOL_ENQUIRY_EMAIL?.trim() ||
    process.env.ADMIN_NOTIFICATION_EMAIL?.trim();
  if (envEmail && isValidEmailAddress(envEmail)) return sanitizeEmailHeader(envEmail);

  try {
    const supabaseAdmin = createServiceRoleClient();
    if (supabaseAdmin) {
      const { data } = await supabaseAdmin
        .from("school_settings")
        .select("email")
        .eq("id", 1)
        .maybeSingle();
      if (data?.email && isValidEmailAddress(String(data.email))) {
        return sanitizeEmailHeader(String(data.email));
      }
    }
  } catch {
    // Fall back to default school email below
  }

  return isValidEmailAddress(FALLBACK_SCHOOL_SETTINGS.email)
    ? FALLBACK_SCHOOL_SETTINGS.email
    : "";
}

/**
 * Sends new admission enquiry details to the school admin email when
 * RESEND_API_KEY (or ENQUIRY_WEBHOOK_URL) is configured. Never throws so
/**
 * Builds the formatted HTML + plain-text admission enquiry email for the School Office.
 */
export function buildEnquiryAdminEmailContent(
  payload: EnquiryNotificationPayload,
  siteUrl: string
): { subject: string; textBody: string; htmlBody: string } {
  const cleanSiteUrl = siteUrl.replace(/\/+$/, "");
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

  const subject = sanitizeEmailHeader(
    `[Admission Enquiry] ${payload.referenceNumber} — ${payload.studentName} (${payload.interestedClass})`
  );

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
    `Manage in Admin CMS: ${cleanSiteUrl}/admin/enquiries`,
  ].join("\n");

  const formattedMessageHtml = payload.message
    ? escapeHtml(payload.message).replaceAll("\n", "<br />")
    : '<span style="color: #64748B;">No additional message provided.</span>';

  const htmlBody = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta name="x-apple-disable-message-reformatting" />
    <title>New Admission Enquiry — ${escapeHtml(payload.referenceNumber)}</title>
    <style>
      @media only screen and (max-width: 600px) {
        .email-shell { padding: 8px !important; }
        .email-header { padding: 16px !important; }
        .email-body { padding: 16px !important; }
        .detail-row, .detail-label, .detail-value {
          display: block !important;
          width: 100% !important;
          box-sizing: border-box !important;
        }
        .detail-label {
          padding: 10px 12px 2px !important;
          font-size: 11px !important;
          text-transform: uppercase !important;
          letter-spacing: 0.04em !important;
        }
        .detail-value {
          padding: 2px 12px 10px !important;
        }
        .cta-btn {
          display: block !important;
          width: 100% !important;
          box-sizing: border-box !important;
          text-align: center !important;
          margin: 0 0 10px 0 !important;
        }
      }
    </style>
  </head>
  <body style="margin: 0; padding: 0; background-color: #D5CDBE; -webkit-text-size-adjust: 100%; -ms-text-size-adjust: 100%;">
    <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="background-color: #D5CDBE;">
      <tr>
        <td align="center" class="email-shell" style="padding: 16px 12px;">
          <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="max-width: 600px; width: 100%; border-collapse: collapse; font-family: 'Segoe UI', Arial, sans-serif; color: #1E2A3A;">
            <tr>
              <td class="email-header" style="background: #102B52; color: #FFFFFF; padding: 20px 24px; border-radius: 10px 10px 0 0; border-bottom: 3px solid #D9A441;">
                <p style="margin: 0; font-size: 11px; font-weight: bold; letter-spacing: 0.08em; text-transform: uppercase; color: #F4D08A;">
                  Sigma Public School &bull; Khordha, Odisha
                </p>
                <h1 style="margin: 6px 0 0; font-size: 20px; line-height: 1.25; font-weight: 700; color: #FFFFFF;">
                  New Admission Enquiry
                </h1>
                <p style="margin: 8px 0 0; font-size: 13px; line-height: 1.4; color: #CBD5E1;">
                  Ref: <strong style="color: #FFFFFF; font-family: monospace;">${escapeHtml(payload.referenceNumber)}</strong><br />
                  Submitted: ${escapeHtml(submittedAtIst)} IST
                </p>
              </td>
            </tr>
            <tr>
              <td class="email-body" style="background: #E4DDD0; border: 1px solid #B3AA96; border-top: none; padding: 20px 24px; border-radius: 0 0 10px 10px;">
                <h2 style="margin: 0 0 8px; font-size: 12px; text-transform: uppercase; letter-spacing: 0.06em; color: #102B52;">
                  Applicant &amp; Parent Details
                </h2>
                <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="width: 100%; border-collapse: collapse; font-size: 14px; background: #F2EDE2; border: 1px solid #C9C0AE; border-radius: 8px; overflow: hidden;">
                  <tr class="detail-row" style="border-bottom: 1px solid #D4CCB9;">
                    <td class="detail-label" style="padding: 10px 14px; font-weight: 600; width: 38%; color: #2B384A;">Student Name</td>
                    <td class="detail-value" style="padding: 10px 14px; font-weight: 700; color: #102B52; word-break: break-word;">${escapeHtml(payload.studentName)}</td>
                  </tr>
                  <tr class="detail-row" style="border-bottom: 1px solid #D4CCB9; background: #EAE4D7;">
                    <td class="detail-label" style="padding: 10px 14px; font-weight: 600; color: #2B384A;">Class Applying For</td>
                    <td class="detail-value" style="padding: 10px 14px; font-weight: 700; color: #102B52;">${escapeHtml(payload.interestedClass)}</td>
                  </tr>
                  <tr class="detail-row">
                    <td class="detail-label" style="padding: 10px 14px; font-weight: 600; color: #2B384A;">Parent / Guardian</td>
                    <td class="detail-value" style="padding: 10px 14px; color: #1E2A3A; word-break: break-word;">${escapeHtml(payload.parentName)}</td>
                  </tr>
                </table>

                <h2 style="margin: 18px 0 8px; font-size: 12px; text-transform: uppercase; letter-spacing: 0.06em; color: #102B52;">
                  Contact &amp; Callback Preferences
                </h2>
                <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="width: 100%; border-collapse: collapse; font-size: 14px; background: #F2EDE2; border: 1px solid #C9C0AE; border-radius: 8px; overflow: hidden;">
                  <tr class="detail-row" style="border-bottom: 1px solid #D4CCB9;">
                    <td class="detail-label" style="padding: 10px 14px; font-weight: 600; width: 38%; color: #2B384A;">Mobile Number</td>
                    <td class="detail-value" style="padding: 10px 14px;">
                      <a href="${escapeHtml(telHref)}" style="color: #1D4F91; font-weight: 700; text-decoration: none;">+91 ${escapeHtml(cleanDigits)}</a>
                    </td>
                  </tr>
                  <tr class="detail-row" style="border-bottom: 1px solid #D4CCB9; background: #EAE4D7;">
                    <td class="detail-label" style="padding: 10px 14px; font-weight: 600; color: #2B384A;">Parent Email</td>
                    <td class="detail-value" style="padding: 10px 14px; word-break: break-all; overflow-wrap: anywhere;">
                      ${
                        payload.email
                          ? `<a href="mailto:${escapeHtml(payload.email)}" style="color: #1D4F91; text-decoration: none;">${escapeHtml(payload.email)}</a>`
                          : '<span style="color: #64748B;">Not provided</span>'
                      }
                    </td>
                  </tr>
                  <tr class="detail-row">
                    <td class="detail-label" style="padding: 10px 14px; font-weight: 600; color: #2B384A;">Preferred Callback</td>
                    <td class="detail-value" style="padding: 10px 14px; color: #1E2A3A; word-break: break-word;">
                      <strong>${escapeHtml(payload.callbackMethod)}</strong> (${escapeHtml(payload.callbackTime || "Anytime")})
                    </td>
                  </tr>
                </table>

                <h2 style="margin: 18px 0 8px; font-size: 12px; text-transform: uppercase; letter-spacing: 0.06em; color: #102B52;">
                  Parent Message / Query
                </h2>
                <div style="background: #F2EDE2; border: 1px solid #C9C0AE; border-left: 4px solid #D9A441; padding: 12px 14px; border-radius: 6px; font-size: 14px; line-height: 1.55; color: #1E2A3A; word-break: break-word; overflow-wrap: anywhere;">
                  ${formattedMessageHtml}
                </div>

                <div style="margin-top: 20px; padding-top: 16px; border-top: 1px solid #B3AA96;">
                  <a href="${escapeHtml(telHref)}" class="cta-btn" style="display: inline-block; background: #1D4F91; color: #FFFFFF; font-size: 14px; font-weight: 700; text-decoration: none; padding: 12px 16px; border-radius: 8px; margin: 0 8px 8px 0;">
                    Call Parent
                  </a>
                  <a href="${escapeHtml(waHref)}" class="cta-btn" style="display: inline-block; background: #15803D; color: #FFFFFF; font-size: 14px; font-weight: 700; text-decoration: none; padding: 12px 16px; border-radius: 8px; margin: 0 8px 8px 0;">
                    WhatsApp Parent
                  </a>
                  <a href="${escapeHtml(cleanSiteUrl)}/admin/enquiries" class="cta-btn" style="display: inline-block; background: #102B52; color: #FFFFFF; font-size: 14px; font-weight: 700; text-decoration: none; padding: 12px 16px; border-radius: 8px; margin: 0 0 8px 0;">
                    Open Admin CMS
                  </a>
                </div>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;

  return { subject, textBody, htmlBody };
}

export async function sendEnquiryAdminNotification(
  payload: EnquiryNotificationPayload
): Promise<{
  sent: boolean;
  provider?: "smtp" | "resend" | "webhook";
  reason?: string;
}> {
  const smtpUser = process.env.SMTP_USER?.trim();
  const smtpPass =
    process.env.SMTP_PASSWORD?.trim() || process.env.SMTP_PASS?.trim();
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

  const { subject, textBody, htmlBody } = buildEnquiryAdminEmailContent(
    payload,
    siteUrl
  );

  return deliverEmail({
    to: adminEmail,
    replyTo: payload.email || undefined,
    subject,
    text: textBody,
    html: htmlBody,
    webhookPayload: payload,
  });
}

export async function deliverEmail({
  to,
  replyTo,
  subject,
  text,
  html,
  webhookPayload,
  messageId,
}: {
  to: string;
  replyTo?: string;
  subject: string;
  text: string;
  html: string;
  webhookPayload?: EnquiryNotificationPayload;
  messageId?: string;
}): Promise<{
  sent: boolean;
  permanentFailure?: boolean;
  provider?: "smtp" | "resend" | "webhook";
  reason?: string;
}> {
  const safeTo = sanitizeEmailHeader(to);
  if (!isValidEmailAddress(safeTo)) {
    return {
      sent: false,
      permanentFailure: true,
      reason: "Invalid recipient email address",
    };
  }
  const safeSubject = sanitizeEmailHeader(subject);
  const safeReplyTo =
    replyTo && isValidEmailAddress(replyTo)
      ? sanitizeEmailHeader(replyTo)
      : undefined;

  const smtpUser = process.env.SMTP_USER?.trim();
  const smtpPass =
    process.env.SMTP_PASSWORD?.trim() || process.env.SMTP_PASS?.trim();
  const resendApiKey = process.env.RESEND_API_KEY?.trim();
  const webhookUrl = process.env.ENQUIRY_WEBHOOK_URL?.trim();

  if (!(smtpUser && smtpPass) && !resendApiKey && !webhookUrl) {
    return { sent: false, reason: "Email provider not configured" };
  }

  if (smtpUser && smtpPass) {
    try {
      const smtpHost = process.env.SMTP_HOST?.trim() || "smtp.gmail.com";
      const smtpPort = Number(process.env.SMTP_PORT || "465");
      const smtpFrom = sanitizeEmailHeader(
        process.env.SMTP_FROM?.trim() ||
          process.env.SMTP_FROM_EMAIL?.trim() ||
          `Sigma Public School <${smtpUser}>`
      );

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
        to: safeTo,
        ...(safeReplyTo ? { replyTo: safeReplyTo } : {}),
        ...(messageId ? { messageId } : {}),
        subject: safeSubject,
        text,
        html,
      });

      return { sent: true, provider: "smtp" };
    } catch (err) {
      const msg = err instanceof Error ? err.message : "SMTP send failed";
      const responseCode =
        typeof err === "object" && err !== null && "responseCode" in err
          ? Number((err as { responseCode?: number }).responseCode)
          : 0;
      const permanentFailure = responseCode >= 500 && responseCode < 600;
      console.error("[enquiry-email] SMTP send failed:", responseCode || "ERR");
      if (permanentFailure && !resendApiKey && !webhookUrl) {
        return { sent: false, permanentFailure: true, reason: msg };
      }
    }
  }

  if (resendApiKey) {
    try {
      const fromAddress = sanitizeEmailHeader(
        process.env.RESEND_FROM_EMAIL?.trim() ||
          "Sigma Public School <onboarding@resend.dev>"
      );

      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${resendApiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: fromAddress,
          to: [safeTo],
          ...(safeReplyTo ? { reply_to: safeReplyTo } : {}),
          subject: safeSubject,
          text,
          html,
        }),
        signal: AbortSignal.timeout(5000),
      });

      if (res.ok) {
        return { sent: true, provider: "resend" };
      }
      const isPermanentResendErr =
        res.status === 400 ||
        res.status === 401 ||
        res.status === 403 ||
        res.status === 422;
      console.error("[enquiry-email] Resend returned status", res.status);
      if (isPermanentResendErr && !webhookUrl) {
        return {
          sent: false,
          permanentFailure: true,
          reason: `Resend rejected request with HTTP ${res.status}`,
        };
      }
    } catch {
      console.error("[enquiry-email] Resend request failed");
    }
  }

  if (webhookUrl) {
    try {
      const res = await fetch(webhookUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          to: safeTo,
          subject: safeSubject,
          text,
          enquiry: webhookPayload,
        }),
        signal: AbortSignal.timeout(5000),
      });
      if (res.ok) {
        return { sent: true, provider: "webhook" };
      }
    } catch {
      console.error("[enquiry-email] Webhook request failed");
    }
  }

  return { sent: false, reason: "Delivery attempt failed" };
}

/**
/**
 * Builds the formatted HTML + plain-text Thank You confirmation email for parents.
 */
export function buildEnquiryParentEmailContent(
  payload: EnquiryNotificationPayload,
  siteUrl: string
): { subject: string; textBody: string; htmlBody: string } {
  const cleanSiteUrl = siteUrl.replace(/\/+$/, "");
  const subject = sanitizeEmailHeader(
    `Thank You for Your Admission Enquiry (${payload.referenceNumber}) — Sigma Public School, Khordha`
  );

  const textBody = [
    `Dear ${payload.parentName},`,
    "",
    "Thank you for submitting an admission enquiry with Sigma Public School, Khordha, Odisha.",
    "",
    "ENQUIRY SUMMARY",
    "---------------",
    `Reference Number : ${payload.referenceNumber}`,
    `Student Name     : ${payload.studentName}`,
    `Class Applying   : ${payload.interestedClass}`,
    `Preferred Callback: ${payload.callbackMethod} (${payload.callbackTime || "Anytime"})`,
    "",
    "Our School Office will contact you during your preferred time window.",
    "",
    "SCHOOL OFFICE",
    "-------------",
    "Sigma Public School, T.L.C. Road, B.D.A. Colony, Khordha, Odisha",
    "Phone: +91 9439361634, 06755-221029",
    "Office Hours: 8:00 AM – 5:00 PM (Monday to Saturday)",
    `CBSE Mandatory Public Disclosure: ${cleanSiteUrl}/mandatory-public-disclosure`,
  ].join("\n");

  const htmlBody = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta name="x-apple-disable-message-reformatting" />
    <title>Thank You — ${escapeHtml(payload.referenceNumber)}</title>
    <style>
      @media only screen and (max-width: 600px) {
        .email-shell { padding: 8px !important; }
        .email-header { padding: 16px !important; }
        .email-body { padding: 16px !important; }
        .detail-row, .detail-label, .detail-value {
          display: block !important;
          width: 100% !important;
          box-sizing: border-box !important;
        }
        .detail-label {
          padding: 10px 12px 2px !important;
          font-size: 11px !important;
          text-transform: uppercase !important;
          letter-spacing: 0.04em !important;
        }
        .detail-value {
          padding: 2px 12px 10px !important;
        }
        .cta-btn {
          display: block !important;
          width: 100% !important;
          box-sizing: border-box !important;
          text-align: center !important;
          margin: 0 0 10px 0 !important;
        }
      }
    </style>
  </head>
  <body style="margin: 0; padding: 0; background-color: #D5CDBE; -webkit-text-size-adjust: 100%; -ms-text-size-adjust: 100%;">
    <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="background-color: #D5CDBE;">
      <tr>
        <td align="center" class="email-shell" style="padding: 16px 12px;">
          <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="max-width: 600px; width: 100%; border-collapse: collapse; font-family: 'Segoe UI', Arial, sans-serif; color: #1E2A3A;">
            <tr>
              <td class="email-header" style="background: #102B52; color: #FFFFFF; padding: 20px 24px; border-radius: 10px 10px 0 0; border-bottom: 3px solid #D9A441;">
                <p style="margin: 0; font-size: 11px; font-weight: bold; letter-spacing: 0.08em; text-transform: uppercase; color: #F4D08A;">
                  Sigma Public School &bull; Khordha, Odisha
                </p>
                <h1 style="margin: 6px 0 0; font-size: 20px; line-height: 1.25; font-weight: 700; color: #FFFFFF;">
                  Thank You for Your Enquiry
                </h1>
                <p style="margin: 8px 0 0; font-size: 13px; color: #CBD5E1;">
                  Reference: <strong style="color: #FFFFFF; font-family: monospace;">${escapeHtml(payload.referenceNumber)}</strong>
                </p>
              </td>
            </tr>
            <tr>
              <td class="email-body" style="background: #E4DDD0; border: 1px solid #B3AA96; border-top: none; padding: 20px 24px; border-radius: 0 0 10px 10px;">
                <p style="margin: 0 0 14px; font-size: 14px; line-height: 1.55; color: #1E2A3A;">
                  Dear <strong>${escapeHtml(payload.parentName)}</strong>,
                </p>
                <p style="margin: 0 0 18px; font-size: 14px; line-height: 1.55; color: #2B384A;">
                  Thank you for reaching out to <strong>Sigma Public School, Khordha</strong> (Est. 1994, Pre-Nursery to Class X). We have received your admission enquiry and our School Office will contact you via <strong>${escapeHtml(payload.callbackMethod)}</strong> during your preferred time window.
                </p>

                <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="width: 100%; border-collapse: collapse; font-size: 14px; background: #F2EDE2; border: 1px solid #C9C0AE; border-radius: 8px; overflow: hidden;">
                  <tr class="detail-row" style="border-bottom: 1px solid #D4CCB9;">
                    <td class="detail-label" style="padding: 10px 14px; font-weight: 600; width: 38%; color: #2B384A;">Reference Number</td>
                    <td class="detail-value" style="padding: 10px 14px; font-weight: 700; font-family: monospace; color: #102B52;">${escapeHtml(payload.referenceNumber)}</td>
                  </tr>
                  <tr class="detail-row" style="border-bottom: 1px solid #D4CCB9; background: #EAE4D7;">
                    <td class="detail-label" style="padding: 10px 14px; font-weight: 600; color: #2B384A;">Student Name</td>
                    <td class="detail-value" style="padding: 10px 14px; font-weight: 700; color: #102B52; word-break: break-word;">${escapeHtml(payload.studentName)}</td>
                  </tr>
                  <tr class="detail-row" style="border-bottom: 1px solid #D4CCB9;">
                    <td class="detail-label" style="padding: 10px 14px; font-weight: 600; color: #2B384A;">Class Applying For</td>
                    <td class="detail-value" style="padding: 10px 14px; font-weight: 700; color: #102B52;">${escapeHtml(payload.interestedClass)}</td>
                  </tr>
                  <tr class="detail-row" style="background: #EAE4D7;">
                    <td class="detail-label" style="padding: 10px 14px; font-weight: 600; color: #2B384A;">Preferred Callback</td>
                    <td class="detail-value" style="padding: 10px 14px; color: #1E2A3A; word-break: break-word;">${escapeHtml(payload.callbackMethod)} (${escapeHtml(payload.callbackTime || "Anytime")})</td>
                  </tr>
                </table>

                <div style="margin-top: 18px; background: #F2EDE2; border: 1px solid #C9C0AE; border-left: 4px solid #D9A441; padding: 12px 14px; border-radius: 6px; font-size: 13px; line-height: 1.5; color: #2B384A;">
                  <strong style="color: #102B52;">School Office:</strong> T.L.C. Road, B.D.A. Colony, Khordha, Odisha<br />
                  <strong style="color: #102B52;">Office Hours:</strong> 8:00 AM &ndash; 5:00 PM (Mon&ndash;Sat)<br />
                  <strong style="color: #102B52;">Phone:</strong> +91 9439361634, 06755-221029
                </div>

                <div style="margin-top: 20px; padding-top: 16px; border-top: 1px solid #B3AA96;">
                  <a href="${escapeHtml(cleanSiteUrl)}/mandatory-public-disclosure" class="cta-btn" style="display: inline-block; background: #D9A441; color: #102B52; font-size: 14px; font-weight: 700; text-decoration: none; padding: 12px 16px; border-radius: 8px; margin: 0 8px 8px 0;">
                    CBSE Public Disclosure
                  </a>
                  <a href="tel:+919439361634" class="cta-btn" style="display: inline-block; background: #102B52; color: #FFFFFF; font-size: 14px; font-weight: 700; text-decoration: none; padding: 12px 16px; border-radius: 8px; margin: 0 0 8px 0;">
                    Call School Office
                  </a>
                </div>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;

  return { subject, textBody, htmlBody };
}

export async function sendEnquiryParentConfirmation(
  payload: EnquiryNotificationPayload
): Promise<{
  sent: boolean;
  provider?: "smtp" | "resend" | "webhook";
  reason?: string;
}> {
  const parentEmail = payload.email.trim();
  if (!parentEmail) {
    return { sent: false, reason: "No parent email provided" };
  }

  const siteUrl = (
    process.env.NEXT_PUBLIC_SITE_URL?.trim() ||
    "https://sigma-public-school.vercel.app"
  ).replace(/\/+$/, "");

  const { subject, textBody, htmlBody } = buildEnquiryParentEmailContent(
    payload,
    siteUrl
  );

  const adminEmail = await resolveAdminEmail();
  return deliverEmail({
    to: parentEmail,
    replyTo: adminEmail,
    subject,
    text: textBody,
    html: htmlBody,
  });
}
