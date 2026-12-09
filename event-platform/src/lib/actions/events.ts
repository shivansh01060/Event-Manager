"use server";

import { randomUUID } from "crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createClient, createServiceClient } from "@/lib/supabase/server";
import { getActiveOrgUser } from "@/lib/auth";
import { slugify } from "@/lib/slug";
import {
  eventSchema,
  slugSchema,
  validateImage,
  type EventActionState,
  type FieldErrors,
} from "@/lib/validations/event";

const BUCKET = "event-media";

const str = (fd: FormData, key: string) => String(fd.get(key) ?? "");
const fileOf = (fd: FormData, key: string): File | null => {
  const v = fd.get(key);
  return v instanceof File && v.size > 0 ? v : null;
};

// Server-side validation: never trust the browser, client checks can be bypassed.
function validateEventInput(fd: FormData) {
  const parsed = eventSchema.safeParse({
    name: str(fd, "name"),
    category: str(fd, "category"),
    description: str(fd, "description"),
    event_date: str(fd, "event_date"),
    start_time: str(fd, "start_time"),
    end_time: str(fd, "end_time"),
    mode: str(fd, "mode"),
    venue: str(fd, "venue"),
    online_link: str(fd, "online_link"),
    organizer_name: str(fd, "organizer_name"),
    contact_email: str(fd, "contact_email"),
    contact_phone: str(fd, "contact_phone"),
  });
  const banner = fileOf(fd, "banner");
  const logo = fileOf(fd, "logo");

  const fieldErrors: FieldErrors = parsed.success ? {} : { ...parsed.error.flatten().fieldErrors };
  const bannerError = validateImage(banner, "Banner");
  const logoError = validateImage(logo, "Logo");
  if (bannerError) fieldErrors.banner = [bannerError];
  if (logoError) fieldErrors.logo = [logoError];

  return { data: parsed.success ? parsed.data : null, fieldErrors, banner, logo };
}

// Columns shared by create and update. Only the field for the chosen mode is kept.
function eventColumns(d: NonNullable<ReturnType<typeof validateEventInput>["data"]>) {
  return {
    name: d.name,
    description: d.description || null,
    category: d.category,
    event_date: d.event_date,
    start_time: d.start_time,
    end_time: d.end_time,
    mode: d.mode,
    venue: d.mode === "offline" ? d.venue || null : null,
    online_link: d.mode === "online" ? d.online_link || null : null,
    organizer_name: d.organizer_name,
    contact_email: d.contact_email.toLowerCase(),
    contact_phone: d.contact_phone,
  };
}

// Slug uniqueness must be checked across ALL organizations. RLS hides other orgs' draft
// events from a normal client, so this one lookup uses the service client (server only).
async function uniqueSlug(name: string, excludeId?: string): Promise<string> {
  const base = slugify(name);
  const { data } = await createServiceClient().from("events").select("id, slug").like("slug", `${base}%`);
  const taken = new Set((data ?? []).filter((r) => r.id !== excludeId).map((r) => r.slug));
  if (!taken.has(base)) return base;
  let i = 2;
  while (taken.has(`${base}-${i}`)) i++;
  return `${base}-${i}`;
}

async function uploadImage(
  supabase: SupabaseClient,
  userId: string,
  eventId: string,
  kind: "banner" | "logo",
  file: File
): Promise<{ path: string; url: string } | null> {
  const ext = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
  // The first folder must be the user's id: the storage policy only allows writes there.
  const path = `${userId}/${eventId}-${kind}-${Date.now()}.${ext}`;
  const { error } = await supabase.storage.from(BUCKET).upload(path, file, { contentType: file.type });
  if (error) return null;
  return { path, url: supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl };
}

function pathFromUrl(url: string | null): string | null {
  if (!url) return null;
  const marker = `/${BUCKET}/`;
  const i = url.indexOf(marker);
  return i === -1 ? null : decodeURIComponent(url.slice(i + marker.length));
}

export async function createEvent(formData: FormData): Promise<EventActionState> {
  const supabase = await createClient();
  const user = await getActiveOrgUser(supabase);
  if (!user) return { error: "Your organization is not active." };

  const { data, fieldErrors, banner, logo } = validateEventInput(formData);
  if (!data || Object.keys(fieldErrors).length > 0) return { fieldErrors };

  // Generate the id here so image paths can use it BEFORE the row exists.
  // That way a failed upload never leaves a half-created event behind.
  const id = randomUUID();
  const uploaded: string[] = [];
  const cleanup = async () => {
    if (uploaded.length > 0) await supabase.storage.from(BUCKET).remove(uploaded);
  };

  let bannerUrl: string | null = null;
  let logoUrl: string | null = null;

  if (banner) {
    const up = await uploadImage(supabase, user.id, id, "banner", banner);
    if (!up) return { error: "Could not upload the banner. Please try again." };
    uploaded.push(up.path);
    bannerUrl = up.url;
  }
  if (logo) {
    const up = await uploadImage(supabase, user.id, id, "logo", logo);
    if (!up) {
      await cleanup();
      return { error: "Could not upload the logo. Please try again." };
    }
    uploaded.push(up.path);
    logoUrl = up.url;
  }

  let slug = await uniqueSlug(data.name);
  let inserted = false;
  for (let attempt = 0; attempt < 3 && !inserted; attempt++) {
    const { error } = await supabase.from("events").insert({
      id,
      org_id: user.id, // RLS also enforces org_id = auth.uid()
      slug,
      banner_url: bannerUrl,
      logo_url: logoUrl,
      ...eventColumns(data),
    });
    if (!error) {
      inserted = true;
    } else if (error.code === "23505") {
      // Someone took the same slug between our check and the insert: add a random suffix and retry
      slug = `${slugify(data.name)}-${randomUUID().slice(0, 6)}`;
    } else {
      break;
    }
  }
  if (!inserted) {
    await cleanup();
    return { error: "Could not create the event. Please try again." };
  }

  // Every event gets a landing page settings row (the builder fills it in during Phase 4)
  const { error: pageError } = await supabase.from("landing_pages").insert({ event_id: id });
  if (pageError) {
    await supabase.from("events").delete().eq("id", id);
    await cleanup();
    return { error: "Could not create the event page. Please try again." };
  }

  revalidatePath("/dashboard");
  revalidatePath("/dashboard/events");
  redirect(`/dashboard/events/${id}`); // must stay outside try/catch
}

export async function updateEvent(eventId: string, formData: FormData): Promise<EventActionState> {
  const supabase = await createClient();
  const user = await getActiveOrgUser(supabase);
  if (!user) return { error: "Your organization is not active." };

  // Ownership check: RLS plus explicit org_id. A foreign or invalid id simply finds nothing.
  const { data: existing } = await supabase
    .from("events")
    .select("id, status, slug, banner_url, logo_url")
    .eq("id", eventId)
    .eq("org_id", user.id)
    .maybeSingle();
  if (!existing) return { error: "Event not found." };
  if (existing.status === "cancelled") return { error: "A cancelled event cannot be edited." };

  const { data, fieldErrors, banner, logo } = validateEventInput(formData);

  // The page link can change only while the event is a draft (published links must not break)
  let slug: string = existing.slug;
  const requested = str(formData, "slug").trim();
  if (existing.status === "draft" && requested && requested !== existing.slug) {
    const parsedSlug = slugSchema.safeParse(requested);
    if (!parsedSlug.success) {
      fieldErrors.slug = [parsedSlug.error.issues[0].message];
    } else {
      const { data: clash } = await createServiceClient()
        .from("events")
        .select("id")
        .eq("slug", parsedSlug.data)
        .neq("id", eventId)
        .maybeSingle();
      if (clash) fieldErrors.slug = ["This link is already taken. Try another."];
      else slug = parsedSlug.data;
    }
  }
  if (!data || Object.keys(fieldErrors).length > 0) return { fieldErrors };

  const uploaded: string[] = [];
  const cleanup = async () => {
    if (uploaded.length > 0) await supabase.storage.from(BUCKET).remove(uploaded);
  };

  let bannerUrl: string | null = existing.banner_url;
  let logoUrl: string | null = existing.logo_url;
  const replaced: (string | null)[] = []; // old files to delete once the update succeeds

  if (banner) {
    const up = await uploadImage(supabase, user.id, eventId, "banner", banner);
    if (!up) return { error: "Could not upload the banner. Please try again." };
    uploaded.push(up.path);
    replaced.push(pathFromUrl(existing.banner_url));
    bannerUrl = up.url;
  }
  if (logo) {
    const up = await uploadImage(supabase, user.id, eventId, "logo", logo);
    if (!up) {
      await cleanup();
      return { error: "Could not upload the logo. Please try again." };
    }
    uploaded.push(up.path);
    replaced.push(pathFromUrl(existing.logo_url));
    logoUrl = up.url;
  }

  const { error } = await supabase
    .from("events")
    .update({ ...eventColumns(data), slug, banner_url: bannerUrl, logo_url: logoUrl })
    .eq("id", eventId)
    .eq("org_id", user.id);

  if (error) {
    await cleanup();
    if (error.code === "23505") return { fieldErrors: { slug: ["This link is already taken. Try another."] } };
    return { error: "Could not save your changes. Please try again." };
  }

  const oldFiles = replaced.filter((p): p is string => !!p);
  if (oldFiles.length > 0) await supabase.storage.from(BUCKET).remove(oldFiles);

  revalidatePath("/dashboard");
  revalidatePath("/dashboard/events");
  revalidatePath(`/dashboard/events/${eventId}`, "layout");
  return { saved: true };
}
