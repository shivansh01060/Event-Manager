import { z } from "zod";
import { SLUG_REGEX } from "@/lib/slug";
import type { ActionState } from "./auth";

export const EVENT_CATEGORIES = [
  "Conference",
  "Workshop",
  "Hackathon",
  "Meetup",
  "Seminar",
  "Webinar",
  "Cultural",
  "Sports",
  "Other",
] as const;

export const MAX_EVENT_IMAGE_BYTES = 3 * 1024 * 1024; // 3 MB each
const IMAGE_TYPES = ["image/png", "image/jpeg", "image/webp"];

export type FieldErrors = Record<string, string[] | undefined>;
export type EventActionState = ActionState & { saved?: boolean };

// ---- Step 1: basics ----
const basicsShape = {
  name: z
    .string()
    .trim()
    .min(3, "Event name must be at least 3 characters")
    .max(150, "Event name is too long"),
  category: z
    .string()
    .refine((v) => (EVENT_CATEGORIES as readonly string[]).includes(v), "Choose a category"),
  description: z.string().trim().max(2000, "Keep the description under 2000 characters").optional(),
};
export const basicsSchema = z.object(basicsShape);

// ---- Step 2: date and place ----
const scheduleShape = {
  event_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Choose the event date"),
  start_time: z.string().regex(/^\d{2}:\d{2}$/, "Choose a start time"),
  end_time: z.string().regex(/^\d{2}:\d{2}$/, "Choose an end time"),
  mode: z.enum(["online", "offline"]),
  venue: z.string().trim().max(200, "Venue is too long").optional(),
  online_link: z
    .string()
    .trim()
    .max(500, "Link is too long")
    .optional()
    .refine((v) => !v || /^https?:\/\/\S+$/i.test(v), "Link must start with http:// or https://"),
};

type ScheduleLike = {
  mode: "online" | "offline";
  venue?: string;
  online_link?: string;
  start_time: string;
  end_time: string;
};
const endAfterStart = (d: ScheduleLike) => d.end_time > d.start_time; // "HH:MM" strings compare correctly
const hasVenueIfOffline = (d: ScheduleLike) => d.mode !== "offline" || !!d.venue?.trim();
const hasLinkIfOnline = (d: ScheduleLike) => d.mode !== "online" || !!d.online_link?.trim();

export const scheduleSchema = z
  .object(scheduleShape)
  .refine(endAfterStart, { message: "End time must be after the start time", path: ["end_time"] })
  .refine(hasVenueIfOffline, { message: "Enter the venue for an offline event", path: ["venue"] })
  .refine(hasLinkIfOnline, { message: "Enter the join link for an online event", path: ["online_link"] });

// ---- Step 3: organizer and contact ----
const organizerShape = {
  organizer_name: z
    .string()
    .trim()
    .min(2, "Organizer name must be at least 2 characters")
    .max(120, "Organizer name is too long"),
  contact_email: z.string().trim().email("Enter a valid contact email"),
  // Same rule as the sign-up phone field
  contact_phone: z
    .string()
    .trim()
    .regex(/^\+?[0-9\s-]+$/, "Phone can only contain digits, spaces, - and a leading +")
    .refine((v) => {
      const digits = v.replace(/\D/g, "").length;
      return digits >= 7 && digits <= 15;
    }, "Phone must have 7 to 15 digits"),
};
export const organizerSchema = z.object(organizerShape);

// ---- Everything together (used by the server action) ----
export const eventSchema = z
  .object({ ...basicsShape, ...scheduleShape, ...organizerShape })
  .refine(endAfterStart, { message: "End time must be after the start time", path: ["end_time"] })
  .refine(hasVenueIfOffline, { message: "Enter the venue for an offline event", path: ["venue"] })
  .refine(hasLinkIfOnline, { message: "Enter the join link for an online event", path: ["online_link"] });

export const slugSchema = z
  .string()
  .trim()
  .min(3, "Link must be at least 3 characters")
  .max(60, "Link is too long")
  .regex(SLUG_REGEX, "Use lowercase letters, numbers and single hyphens only");

// Returns an error message or null. Banner and logo are optional.
export function validateImage(file: File | null | undefined, label: string): string | null {
  if (!file || file.size === 0) return null;
  if (!IMAGE_TYPES.includes(file.type)) return `${label} must be a PNG, JPG or WebP image`;
  if (file.size > MAX_EVENT_IMAGE_BYTES) return `${label} must be smaller than 3 MB`;
  return null;
}

// What the form keeps in its state (everything is a string, as in HTML inputs)
export type EventValues = {
  name: string;
  category: string;
  description: string;
  event_date: string;
  start_time: string;
  end_time: string;
  mode: "online" | "offline";
  venue: string;
  online_link: string;
  organizer_name: string;
  contact_email: string;
  contact_phone: string;
  slug: string;
};

export const EMPTY_EVENT_VALUES: EventValues = {
  name: "",
  category: "",
  description: "",
  event_date: "",
  start_time: "",
  end_time: "",
  mode: "offline",
  venue: "",
  online_link: "",
  organizer_name: "",
  contact_email: "",
  contact_phone: "",
  slug: "",
};
