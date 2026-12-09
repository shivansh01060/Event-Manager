import { z } from "zod";

const wholeNumber = (label: string, min: number, max: number) =>
  z
    .string()
    .trim()
    .regex(/^\d+$/, `${label} must be a whole number`)
    .refine(
      (v) => Number(v) >= min && Number(v) <= max,
      `${label} must be between ${min} and ${max}`,
    );

// Empty string means "not set"
const isoOrEmpty = z
  .string()
  .optional()
  .refine(
    (v) => !v || !Number.isNaN(Date.parse(v)),
    "Enter a valid date and time",
  );

export const ticketSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Name is required")
    .max(80, "Name is too long"),
  description: z
    .string()
    .trim()
    .max(300, "Keep the description under 300 characters")
    .optional(),
  quantity: wholeNumber("Quantity", 1, 100000),
});

export const settingsSchema = z
  .object({
    registration_start: isoOrEmpty,
    registration_end: isoOrEmpty,
    max_registrations: z
      .string()
      .trim()
      .optional()
      .refine(
        (v) => !v || (/^\d+$/.test(v) && Number(v) >= 1 && Number(v) <= 100000),
        "Enter a whole number between 1 and 100000",
      ),
  })
  .refine(
    (d) =>
      !d.registration_start ||
      !d.registration_end ||
      new Date(d.registration_end) > new Date(d.registration_start),
    {
      message: "Closing time must be after the opening time",
      path: ["registration_end"],
    },
  );

export type TicketInput = {
  name: string;
  description: string;
  quantity: string;
};
// Dates here are ISO strings (converted from local time in the browser) or ""
export type SettingsInput = {
  registration_start: string;
  registration_end: string;
  max_registrations: string;
};
