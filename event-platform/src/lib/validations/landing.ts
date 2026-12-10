import { z } from "zod";

// ---------- templates, fonts, theme ----------
export const TEMPLATE_KEYS = ["classic", "bold"] as const;
export type TemplateKey = (typeof TEMPLATE_KEYS)[number];
export const TEMPLATES: { key: TemplateKey; label: string; description: string }[] = [
  { key: "classic", label: "Classic", description: "Banner image on top, content centred." },
  { key: "bold", label: "Bold", description: "Full-width colour hero with a large headline." },
];

export const FONT_KEYS = ["inter", "poppins", "playfair", "space"] as const;
export type FontKey = (typeof FONT_KEYS)[number];
export const FONT_LABELS: Record<FontKey, string> = {
  inter: "Inter (clean sans-serif)",
  poppins: "Poppins (friendly)",
  playfair: "Playfair Display (elegant serif)",
  space: "Space Grotesk (techy)",
};

export type Theme = { primary: string; background: string; text: string; font: FontKey };
export const DEFAULT_THEME: Theme = { primary: "#2563eb", background: "#ffffff", text: "#0f172a", font: "inter" };

const HEX = /^#[0-9a-fA-F]{6}$/;

// The database default is {"font":"Inter",...}; stored data may be old or hand-edited.
// This always returns a safe theme so a bad value can never break a public page.
export function normalizeTheme(raw: unknown): Theme {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const color = (v: unknown, fallback: string) => (typeof v === "string" && HEX.test(v) ? v : fallback);
  const f = typeof r.font === "string" ? r.font.toLowerCase() : "";
  return {
    primary: color(r.primary, DEFAULT_THEME.primary),
    background: color(r.background, DEFAULT_THEME.background),
    text: color(r.text, DEFAULT_THEME.text),
    font: (FONT_KEYS as readonly string[]).includes(f) ? (f as FontKey) : "inter",
  };
}

// ---------- sections ----------
export const SECTION_TYPES = ["about", "schedule", "speakers", "sponsors", "venue", "faqs", "contact"] as const;
export type SectionType = (typeof SECTION_TYPES)[number];
export const SECTION_LABELS: Record<SectionType, string> = {
  about: "About the Event",
  schedule: "Event Schedule",
  speakers: "Speakers / Guests",
  sponsors: "Sponsors",
  venue: "Venue Details",
  faqs: "FAQs",
  contact: "Contact Information",
};

export type AboutContent = { body: string };
export type ScheduleItem = { time: string; title: string; description: string };
export type ScheduleContent = { items: ScheduleItem[] };
export type SpeakerItem = { name: string; role: string; bio: string; photo_url: string };
export type SpeakersContent = { items: SpeakerItem[] };
export type SponsorItem = { name: string; website: string; logo_url: string };
export type SponsorsContent = { items: SponsorItem[] };
export type VenueContent = { details: string; map_url: string };
export type FaqItem = { question: string; answer: string };
export type FaqsContent = { items: FaqItem[] };
export type ContactContent = { email: string; phone: string; note: string };
export type SectionContent =
  | AboutContent
  | ScheduleContent
  | SpeakersContent
  | SponsorsContent
  | VenueContent
  | FaqsContent
  | ContactContent;

export function emptyContent(type: SectionType): SectionContent {
  switch (type) {
    case "about": return { body: "" };
    case "venue": return { details: "", map_url: "" };
    case "contact": return { email: "", phone: "", note: "" };
    default: return { items: [] }; // schedule, speakers, sponsors, faqs
  }
}

// Rows saved by the schema default are "{}": fill in anything missing so renderers never crash.
export function normalizeContent(type: SectionType, raw: unknown): SectionContent {
  const base = emptyContent(type) as Record<string, unknown>;
  const src = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  for (const key of Object.keys(base)) {
    const v = src[key];
    if (Array.isArray(base[key]) ? Array.isArray(v) : typeof v === "string") base[key] = v;
  }
  return base as SectionContent;
}

export type PageSettings = {
  template: TemplateKey;
  headline: string;
  subheading: string;
  highlights: string[];
  theme: Theme;
};

export type SectionRow = {
  id: string;
  type: SectionType;
  title: string | null;
  content: SectionContent;
  position: number;
  is_visible: boolean;
};

export type LandingIssue = { path: (string | number)[]; message: string };
export type LandingActionState = {
  saved?: boolean;
  error?: string;
  issues?: LandingIssue[];
  sections?: SectionRow[];
};

// ---------- validation ----------
// Images must come from OUR storage bucket (uploaded with the upload button), never an arbitrary URL.
export const IMAGE_URL_PREFIX = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/event-media/`;

const imageUrl = z
  .string()
  .max(500)
  .refine((v) => v === "" || v.startsWith(IMAGE_URL_PREFIX), "Use the upload button to add images");
const webLink = z
  .string()
  .trim()
  .max(500, "Link is too long")
  .refine((v) => v === "" || /^https?:\/\/\S+$/i.test(v), "Link must start with http:// or https://");
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const hex = z.string().regex(HEX, "Choose a valid colour");

export const pageSchema = z.object({
  template: z.enum(TEMPLATE_KEYS),
  headline: z.string().trim().min(1, "Headline is required").max(150, "Headline is too long"),
  subheading: z.string().trim().max(250, "Keep the subheading under 250 characters"),
  highlights: z
    .array(z.string().trim().min(1, "Highlight cannot be empty").max(120, "Highlight is too long"))
    .max(8, "At most 8 highlights"),
  theme: z.object({ primary: hex, background: hex, text: hex, font: z.enum(FONT_KEYS) }),
});

const sectionBase = {
  id: z.string().uuid().optional(), // missing for sections that are not saved yet
  title: z.string().trim().max(80, "Heading is too long"),
  is_visible: z.boolean(),
};

const sectionSchema = z.discriminatedUnion("type", [
  z.object({ ...sectionBase, type: z.literal("about"), content: z.object({ body: z.string().trim().max(5000, "Keep this under 5000 characters") }) }),
  z.object({
    ...sectionBase,
    type: z.literal("schedule"),
    content: z.object({
      items: z.array(z.object({
        time: z.string().trim().max(40, "Too long"),
        title: z.string().trim().min(1, "Title is required").max(150, "Title is too long"),
        description: z.string().trim().max(500, "Keep this under 500 characters"),
      })).max(30, "At most 30 items"),
    }),
  }),
  z.object({
    ...sectionBase,
    type: z.literal("speakers"),
    content: z.object({
      items: z.array(z.object({
        name: z.string().trim().min(1, "Name is required").max(100, "Name is too long"),
        role: z.string().trim().max(100, "Too long"),
        bio: z.string().trim().max(500, "Keep this under 500 characters"),
        photo_url: imageUrl,
      })).max(20, "At most 20 speakers"),
    }),
  }),
  z.object({
    ...sectionBase,
    type: z.literal("sponsors"),
    content: z.object({
      items: z.array(z.object({
        name: z.string().trim().min(1, "Name is required").max(100, "Name is too long"),
        website: webLink,
        logo_url: imageUrl,
      })).max(30, "At most 30 sponsors"),
    }),
  }),
  z.object({
    ...sectionBase,
    type: z.literal("venue"),
    content: z.object({ details: z.string().trim().max(1000, "Keep this under 1000 characters"), map_url: webLink }),
  }),
  z.object({
    ...sectionBase,
    type: z.literal("faqs"),
    content: z.object({
      items: z.array(z.object({
        question: z.string().trim().min(1, "Question is required").max(200, "Question is too long"),
        answer: z.string().trim().min(1, "Answer is required").max(1000, "Keep this under 1000 characters"),
      })).max(30, "At most 30 questions"),
    }),
  }),
  z.object({
    ...sectionBase,
    type: z.literal("contact"),
    content: z.object({
      email: z.string().trim().max(120, "Too long").refine((v) => v === "" || EMAIL.test(v), "Enter a valid email"),
      phone: z.string().trim().max(30, "Too long"),
      note: z.string().trim().max(500, "Keep this under 500 characters"),
    }),
  }),
]);

export const landingSaveSchema = z.object({
  page: pageSchema,
  banner_url: imageUrl, // "" means no banner
  sections: z
    .array(sectionSchema)
    .max(SECTION_TYPES.length)
    .refine((list) => new Set(list.map((s) => s.type)).size === list.length, "Each section can be added only once"),
});
