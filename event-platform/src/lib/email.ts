import nodemailer from "nodemailer";

// Created once and reused. Returns null when SMTP is not configured (registration still works).
type Transporter = ReturnType<typeof nodemailer.createTransport>;
let cached: Transporter | null = null;
function getTransporter(): Transporter | null {
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS } = process.env;
  if (!SMTP_HOST || !SMTP_USER || !SMTP_PASS) return null;
  const port = Number(SMTP_PORT ?? 587);
  cached ??= nodemailer.createTransport({
    host: SMTP_HOST,
    port,
    secure: port === 465, // 465 = SSL from the start; 587 and 2525 upgrade with STARTTLS
    auth: { user: SMTP_USER, pass: SMTP_PASS },
  });
  return cached;
}

// Everything the organizer or visitor typed is escaped before it goes into the HTML
const esc = (s: string) =>
  s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

export type ConfirmationEmail = {
  to: string;
  name: string;
  eventName: string;
  eventUrl: string;
  registrationCode: string;
  ticketName: string;
  when: string; // "12 Dec 2026, 10:00 AM – 4:00 PM"
  where: string; // venue, or "Online"
  joinLink: string | null; // only included for online events, never shown on the public page
  organizerName: string | null;
  contactEmail: string | null;
  qrPng?: Buffer | null; // ticket QR, embedded in the email as an inline image
};

// Never throws: a failed email must not undo a successful registration.
export async function sendConfirmationEmail(
  m: ConfirmationEmail,
): Promise<boolean> {
  const transporter = getTransporter();
  if (!transporter) {
    console.warn("[email] SMTP is not configured; confirmation email skipped.");
    return false;
  }

  const rows: [string, string][] = [
    ["Registration ID", m.registrationCode],
    ["Event", m.eventName],
    ["When", m.when],
    ["Where", m.where],
    ["Ticket", m.ticketName],
  ];
  if (m.joinLink) rows.push(["Join link", m.joinLink]);

  const text = [
    `Hi ${m.name},`,
    "",
    `You are registered for ${m.eventName}.`,
    "",
    ...rows.map(([k, v]) => `${k}: ${v}`),
    "",
    `Event page: ${m.eventUrl}`,
    m.contactEmail
      ? `Questions? Contact ${m.organizerName ?? "the organizer"} at ${m.contactEmail}.`
      : "",
    "",
    "Please keep this email: you may need your Registration ID at the event.",
  ].join("\n");

  const htmlRows = rows
    .map(
      ([k, v]) =>
        `<tr><td style="padding:6px 12px 6px 0;color:#64748b;white-space:nowrap">${esc(k)}</td>` +
        `<td style="padding:6px 0;font-weight:600">${k === "Join link" ? `<a href="${esc(v)}">${esc(v)}</a>` : esc(v)}</td></tr>`,
    )
    .join("");

  const html = `<div style="font-family:Arial,sans-serif;max-width:560px;margin:auto;color:#0f172a">
  <h2 style="margin-bottom:4px">You are registered!</h2>
  <p>Hi ${esc(m.name)}, your spot for <strong>${esc(m.eventName)}</strong> is confirmed.</p>
  ${m.qrPng ? `<div style="text-align:center;margin:20px 0"><img src="cid:ticket-qr" width="200" height="200" alt="Your ticket QR code" style="display:inline-block"/><p style="color:#64748b;font-size:13px;margin-top:6px">Show this QR code at the entrance.</p></div>` : ""}
  <table style="border-collapse:collapse;margin:16px 0;font-size:14px">${htmlRows}</table>
  <p><a href="${esc(m.eventUrl)}">View the event page</a></p>
  ${m.contactEmail ? `<p style="color:#64748b;font-size:13px">Questions? Contact ${esc(m.organizerName ?? "the organizer")} at ${esc(m.contactEmail)}.</p>` : ""}
  <p style="color:#64748b;font-size:13px">Keep this email: you may need your Registration ID at the event.</p>
</div>`;

  try {
    await transporter.sendMail({
      from: process.env.EMAIL_FROM || process.env.SMTP_USER,
      to: m.to,
      replyTo: m.contactEmail ?? undefined,
      subject: `Registration confirmed: ${m.eventName}`.replace(
        /[\r\n]+/g,
        " ",
      ),
      text,
      html,
      attachments: m.qrPng
        ? [{ filename: "ticket-qr.png", content: m.qrPng, cid: "ticket-qr" }]
        : undefined,
    });
    return true;
  } catch (error) {
    console.error(
      "[email] Could not send confirmation email:",
      error instanceof Error ? error.message : error,
    );
    return false;
  }
}
