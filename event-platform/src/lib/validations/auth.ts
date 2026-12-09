import { z } from "zod";

export const MAX_LOGO_BYTES = 2 * 1024 * 1024; // 2 MB
export const LOGO_TYPES = ["image/png", "image/jpeg", "image/webp"];

const email = z.string().trim().email("Enter a valid email address");

export const loginSchema = z.object({
  email,
  password: z.string().min(1, "Password is required"),
});

export const signupSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, "Organization name must be at least 2 characters")
      .max(120, "Organization name is too long"),
    email,
    phone: z
      .string()
      .trim()
      .regex(
        /^\+?[0-9\s-]+$/,
        "Phone can only contain digits, spaces, - and a leading +",
      )
      .refine((v) => {
        const digits = v.replace(/\D/g, "").length;
        return digits >= 7 && digits <= 15;
      }, "Phone must have 7 to 15 digits"),
    description: z
      .string()
      .trim()
      .max(500, "Keep the description under 500 characters")
      .optional(),
    password: z
      .string()
      .min(8, "Password must be at least 8 characters")
      .regex(/[A-Za-z]/, "Password must contain a letter")
      .regex(/[0-9]/, "Password must contain a number"),
    confirmPassword: z.string(),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

// The logo is a File, so it is checked separately. Returns an error message or null.
export function validateLogo(file: File | null | undefined): string | null {
  if (!file || file.size === 0) return null; // logo is optional
  if (!LOGO_TYPES.includes(file.type))
    return "Logo must be a PNG, JPG or WebP image";
  if (file.size > MAX_LOGO_BYTES) return "Logo must be smaller than 2 MB";
  return null;
}

// Shape returned by server actions to forms (used with useActionState)
export type ActionState = {
  error?: string;
  fieldErrors?: Record<string, string[] | undefined>;
  values?: Record<string, string>; // echoed back so the form keeps what was typed
};
