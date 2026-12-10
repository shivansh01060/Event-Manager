import { SECTION_LABELS, type SectionType } from "@/lib/validations/landing";

// Event-aware copy for the public landing page.
// An organizer's own section title always wins; these only replace the generic defaults.

const DEFAULT_HEADINGS: Record<SectionType, string> = {
  about: "What it’s all about",
  schedule: "How the day unfolds",
  speakers: "Who you’ll meet",
  sponsors: "With support from",
  venue: "Getting there",
  faqs: "Questions, answered",
  contact: "Talk to the organizers",
};

const CATEGORY_HEADINGS: Record<string, Partial<Record<SectionType, string>>> = {
  Conference: { about: "Why this conference matters", schedule: "The day at a glance", speakers: "On stage", sponsors: "Made possible by" },
  Workshop: { about: "What you’ll walk away with", schedule: "How the session runs", speakers: "Your instructors", faqs: "Good to know before you come" },
  Hackathon: { about: "The challenge", schedule: "From kickoff to final demo", speakers: "Mentors and judges", sponsors: "Fuelled by", venue: "Where we build", faqs: "Before you start hacking" },
  Meetup: { about: "Who this is for", schedule: "How the evening goes", speakers: "Hosts and speakers", venue: "Where to find us" },
  Seminar: { about: "What we’ll cover", speakers: "Presenters", schedule: "Session plan" },
  Webinar: { about: "What you’ll take away", schedule: "Running order", speakers: "Your hosts" },
  Cultural: { about: "The story behind it", schedule: "The line-up", speakers: "Performers and guests", venue: "Find the venue" },
  Sports: { about: "The game plan", schedule: "Match day schedule", speakers: "Players and coaches", sponsors: "Backed by", venue: "The ground" },
};

const CTA_LABELS: Record<string, string> = {
  Conference: "Get my pass",
  Workshop: "Save my seat",
  Hackathon: "Join the hackathon",
  Meetup: "Count me in",
  Seminar: "Reserve my seat",
  Webinar: "Save my spot",
  Cultural: "Get my entry",
  Sports: "Sign me up",
};

// Used only when the organizer left the subheading empty
const TAGLINES: Record<string, (name: string) => string> = {
  Conference: (n) => `Ideas, people and conversations worth travelling for. ${n} brings them into one room.`,
  Workshop: (n) => `Hands-on from the first minute. Come to ${n} curious and leave with something you built.`,
  Hackathon: (n) => `Form a team, pick a problem, ship it before the clock runs out at ${n}.`,
  Meetup: (n) => `Good people, good conversations. Pull up a chair at ${n}.`,
  Seminar: (n) => `A focused session with people who know the subject inside out. That’s ${n}.`,
  Webinar: (n) => `Join ${n} from wherever you are. All you need is a screen.`,
  Cultural: (n) => `Music, colour and a crowd that came to celebrate. Be part of ${n}.`,
  Sports: (n) => `Lace up. ${n} is where the competition gets real.`,
};

export function sectionHeading(
  type: SectionType,
  storedTitle: string | null | undefined,
  event: { category: string | null; mode: string | null }
): string {
  const title = storedTitle?.trim();
  if (title && title !== SECTION_LABELS[type]) return title;
  if (type === "venue" && event.mode === "online") return "How to join";
  return CATEGORY_HEADINGS[event.category ?? ""]?.[type] ?? DEFAULT_HEADINGS[type];
}

export function ctaLabel(category: string | null): string {
  return CTA_LABELS[category ?? ""] ?? "Register now";
}

export function fallbackTagline(category: string | null, name: string): string | null {
  const make = TAGLINES[category ?? ""];
  return make ? make(name) : null;
}
