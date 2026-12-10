"use server";

import { randomUUID } from "crypto";
import { authorizeEvent } from "@/lib/event-access";
import { validateImage } from "@/lib/validations/event";

const BUCKET = "event-media";

// Uploads one image for the landing page builder (banner, speaker photo, sponsor logo) and
// returns its public URL. The URL is then saved together with the page by saveLandingPage.
export async function uploadEventImage(eventId: string, formData: FormData): Promise<{ url?: string; error?: string }> {
  const access = await authorizeEvent(eventId);
  if ("error" in access) return { error: access.error };

  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) return { error: "Choose an image first." };
  const problem = validateImage(file, "Image");
  if (problem) return { error: problem };

  const ext = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
  // First folder = user id, which is what the storage policy allows
  const path = `${access.userId}/${eventId}-img-${Date.now()}-${randomUUID().slice(0, 6)}.${ext}`;
  const { error } = await access.supabase.storage.from(BUCKET).upload(path, file, { contentType: file.type });
  if (error) return { error: "Could not upload the image. Please try again." };

  return { url: access.supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl };
}
