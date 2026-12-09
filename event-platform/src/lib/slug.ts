// Matches the CHECK constraint on events.slug in the database.
export const SLUG_REGEX = /^[a-z0-9]+(-[a-z0-9]+)*$/;

// "TechFest 2027!" -> "techfest-2027"
export function slugify(input: string): string {
  const slug = input
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "") // strip accents: café -> cafe
    .replace(/[^a-z0-9]+/g, "-") // anything else becomes a hyphen
    .replace(/^-+|-+$/g, "") // no leading/trailing hyphens
    .slice(0, 60)
    .replace(/-+$/, "");
  return slug || "event";
}
