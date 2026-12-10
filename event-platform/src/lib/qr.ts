import QRCode from "qrcode";

export const REGISTRATION_CODE = /^REG-[0-9A-F]{8}$/;

// What the QR code opens: the organizer's check-in page for this registration.
// It holds no personal data, and only the event's owner can open it.
export function checkInUrl(base: string, eventId: string, code: string): string {
  return `${base}/dashboard/events/${eventId}/check-in?code=${encodeURIComponent(code)}`;
}

// Always black on white: themed colours can make a QR code unreadable to cameras
const options = { margin: 1, errorCorrectionLevel: "M" as const, color: { dark: "#000000", light: "#ffffff" } };

export function qrSvg(text: string): Promise<string> {
  return QRCode.toString(text, { ...options, type: "svg" });
}

export function qrPng(text: string): Promise<Buffer> {
  return QRCode.toBuffer(text, { ...options, width: 320 });
}
