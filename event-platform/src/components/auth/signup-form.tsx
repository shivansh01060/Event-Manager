"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { signup } from "@/lib/actions/auth";
import {
  signupSchema,
  validateLogo,
  type ActionState,
} from "@/lib/validations/auth";
import { FormField } from "@/components/form-field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { AuthShell } from "@/components/auth/auth-shell";
import { PasswordInput } from "@/components/auth/password-input";

type Errors = Record<string, string[] | undefined>;

export function SignupForm() {
  const [state, formAction, pending] = useActionState<ActionState, FormData>(
    signup,
    {},
  );
  const [clientErrors, setClientErrors] = useState<Errors>({});

  // Client-side validation with the SAME Zod schema the server uses
  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    const fd = new FormData(e.currentTarget);
    const strings = Object.fromEntries(
      [...fd.entries()].filter(([, v]) => typeof v === "string"),
    );
    const parsed = signupSchema.safeParse(strings);
    const errs: Errors = parsed.success
      ? {}
      : { ...parsed.error.flatten().fieldErrors };
    const logoError = validateLogo(fd.get("logo") as File | null);
    if (logoError) errs.logo = [logoError];

    if (Object.keys(errs).length > 0) {
      e.preventDefault(); // stops the server action from running
      setClientErrors(errs);
    } else {
      setClientErrors({});
    }
  }

  const errors: Errors =
    Object.keys(clientErrors).length > 0
      ? clientErrors
      : (state.fieldErrors ?? {});
  const v = state.values ?? {};
  const [password, setPassword] = useState("");
  // One point per rule met
  const strength = [password.length >= 8, /[A-Za-z]/.test(password), /[0-9]/.test(password), password.length >= 12].filter(Boolean).length;

  return (
    <AuthShell
      variant="signup"
      title="Create your account."
      intro="Set up your organization and start managing events."
    >
        <form
          action={formAction}
          onSubmit={onSubmit}
          onReset={() => setPassword("")}
          noValidate
          className="space-y-4"
        >
          {state.error && (
            <div
              role="alert"
              className="rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive"
            >
              {state.error}
            </div>
          )}

          <FormField
            label="Organization name"
            htmlFor="name"
            error={errors.name?.[0]}
          >
            <Input
              id="name"
              name="name"
              defaultValue={v.name}
              autoComplete="organization"
            />
          </FormField>

          <FormField label="Email" htmlFor="email" error={errors.email?.[0]}>
            <Input
              id="email"
              name="email"
              type="email"
              defaultValue={v.email}
              autoComplete="email"
            />
          </FormField>

          <FormField
            label="Phone"
            htmlFor="phone"
            error={errors.phone?.[0]}
            hint="Example: +91 98765 43210"
          >
            <Input
              id="phone"
              name="phone"
              type="tel"
              defaultValue={v.phone}
              autoComplete="tel"
            />
          </FormField>

          <FormField
            label="Description (optional)"
            htmlFor="description"
            error={errors.description?.[0]}
          >
            <Textarea
              id="description"
              name="description"
              rows={3}
              defaultValue={v.description}
            />
          </FormField>

          <FormField
            label="Logo (optional)"
            htmlFor="logo"
            error={errors.logo?.[0]}
            hint="PNG, JPG or WebP, up to 2 MB"
          >
            <Input
              id="logo"
              name="logo"
              type="file"
              accept="image/png,image/jpeg,image/webp"
            />
          </FormField>

          <FormField
            label="Password"
            htmlFor="password"
            error={errors.password?.[0]}
            hint="At least 8 characters, with a letter and a number"
          >
            <PasswordInput
              id="password"
              name="password"
              autoComplete="new-password"
              onChange={(e) => setPassword(e.target.value)}
            />
          </FormField>

          <div className="grid grid-cols-4 gap-1.5" role="meter" aria-label="Password strength" aria-valuemin={0} aria-valuemax={4} aria-valuenow={strength}>
            {[1, 2, 3, 4].map((i) => (
              <span key={i} className={`h-1 rounded-full transition-colors ${i <= strength ? "bg-primary" : "bg-muted"}`} />
            ))}
          </div>

          <FormField
            label="Confirm password"
            htmlFor="confirmPassword"
            error={errors.confirmPassword?.[0]}
          >
            <PasswordInput
              id="confirmPassword"
              name="confirmPassword"
              autoComplete="new-password"
            />
          </FormField>

          <Button type="submit" className="w-full" disabled={pending}>
            {pending ? "Creating account..." : "Create account"}
          </Button>

          <p className="text-center text-sm text-muted-foreground">
            Already have an account?{" "}
            <Link
              href="/login"
              className="font-medium text-foreground underline underline-offset-4"
            >
              Sign in
            </Link>
          </p>
        </form>
    </AuthShell>
  );
}
