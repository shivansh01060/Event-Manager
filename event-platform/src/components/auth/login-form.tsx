"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { login } from "@/lib/actions/auth";
import { loginSchema, type ActionState } from "@/lib/validations/auth";
import { FormField } from "@/components/form-field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

type Errors = Record<string, string[] | undefined>;

export function LoginForm() {
  const [state, formAction, pending] = useActionState<ActionState, FormData>(
    login,
    {},
  );
  const [clientErrors, setClientErrors] = useState<Errors>({});

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    const fd = new FormData(e.currentTarget);
    const parsed = loginSchema.safeParse(Object.fromEntries(fd.entries()));
    if (!parsed.success) {
      e.preventDefault();
      setClientErrors({ ...parsed.error.flatten().fieldErrors });
    } else {
      setClientErrors({});
    }
  }

  const errors: Errors =
    Object.keys(clientErrors).length > 0
      ? clientErrors
      : (state.fieldErrors ?? {});

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-2xl">Welcome back</CardTitle>
        <CardDescription>Log in to manage your events.</CardDescription>
      </CardHeader>
      <CardContent>
        <form
          action={formAction}
          onSubmit={onSubmit}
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

          <FormField label="Email" htmlFor="email" error={errors.email?.[0]}>
            <Input
              id="email"
              name="email"
              type="email"
              defaultValue={state.values?.email}
              autoComplete="email"
            />
          </FormField>

          <FormField
            label="Password"
            htmlFor="password"
            error={errors.password?.[0]}
          >
            <Input
              id="password"
              name="password"
              type="password"
              autoComplete="current-password"
            />
          </FormField>

          <Button type="submit" className="w-full" disabled={pending}>
            {pending ? "Logging in..." : "Log in"}
          </Button>

          <p className="text-center text-sm text-muted-foreground">
            New here?{" "}
            <Link
              href="/signup"
              className="font-medium text-foreground underline underline-offset-4"
            >
              Create an account
            </Link>
          </p>
        </form>
      </CardContent>
    </Card>
  );
}
