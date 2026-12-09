"use server";

import { redirect } from "next/navigation";
import { createClient, createServiceClient } from "@/lib/supabase/server";
import {
  loginSchema,
  signupSchema,
  validateLogo,
  type ActionState,
} from "@/lib/validations/auth";

const str = (fd: FormData, key: string) => String(fd.get(key) ?? "");

export async function signup(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const raw = {
    name: str(formData, "name"),
    email: str(formData, "email"),
    phone: str(formData, "phone"),
    description: str(formData, "description"),
    password: str(formData, "password"),
    confirmPassword: str(formData, "confirmPassword"),
  };
  // Never echo passwords back
  const values = {
    name: raw.name,
    email: raw.email,
    phone: raw.phone,
    description: raw.description,
  };

  // 1. Server-side validation (client validation can be bypassed, this cannot)
  const parsed = signupSchema.safeParse(raw);
  const logoEntry = formData.get("logo");
  const logoFile =
    logoEntry instanceof File && logoEntry.size > 0 ? logoEntry : null;
  const logoError = validateLogo(logoFile);

  if (!parsed.success || logoError) {
    const fieldErrors: Record<string, string[] | undefined> = parsed.success
      ? {}
      : { ...parsed.error.flatten().fieldErrors };
    if (logoError) fieldErrors.logo = [logoError];
    return { fieldErrors, values };
  }
  const { name, email, phone, description, password } = parsed.data;
  const cleanEmail = email.toLowerCase();

  // 2. Create the auth user (Supabase hashes the password)
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email: cleanEmail,
    password,
  });
  if (error) {
    const taken = /already registered/i.test(error.message);
    return {
      error: taken
        ? "An account with this email already exists."
        : error.message,
      values,
    };
  }
  if (!data.user || !data.session) {
    return {
      error:
        "Account created but you were not signed in. In Supabase, turn off Authentication > Providers > Email > Confirm email.",
      values,
    };
  }
  const uid = data.user.id;

  // If anything below fails we undo the auth user so the email is not stuck half-registered
  const rollback = async (uploadedPath?: string) => {
    if (uploadedPath)
      await supabase.storage.from("org-logos").remove([uploadedPath]);
    await createServiceClient().auth.admin.deleteUser(uid);
    await supabase.auth.signOut();
  };

  // 3. Upload logo (stored under <user_id>/ so the storage policy allows it)
  let logoUrl: string | null = null;
  let uploadedPath: string | undefined;
  if (logoFile) {
    const ext =
      logoFile.type === "image/png"
        ? "png"
        : logoFile.type === "image/webp"
          ? "webp"
          : "jpg";
    uploadedPath = `${uid}/logo-${Date.now()}.${ext}`;
    const { error: upErr } = await supabase.storage
      .from("org-logos")
      .upload(uploadedPath, logoFile, { contentType: logoFile.type });
    if (upErr) {
      await rollback();
      return { error: "Could not upload the logo. Please try again.", values };
    }
    logoUrl = supabase.storage.from("org-logos").getPublicUrl(uploadedPath)
      .data.publicUrl;
  }

  // 4. Create the organization profile (RLS: id must equal auth.uid())
  const { error: insErr } = await supabase.from("organizations").insert({
    id: uid,
    name,
    email: cleanEmail,
    phone,
    description: description || null,
    logo_url: logoUrl,
  });
  if (insErr) {
    await rollback(uploadedPath);
    return {
      error: "Could not create your organization. Please try again.",
      values,
    };
  }

  redirect("/dashboard"); // must be outside try/catch
}

export async function login(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const raw = {
    email: str(formData, "email"),
    password: str(formData, "password"),
  };
  const values = { email: raw.email };

  const parsed = loginSchema.safeParse(raw);
  if (!parsed.success) {
    return { fieldErrors: parsed.error.flatten().fieldErrors, values };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword({
    email: parsed.data.email.toLowerCase(),
    password: parsed.data.password,
  });
  // Same message for wrong email and wrong password so attackers cannot probe which emails exist
  if (error || !data.user)
    return { error: "Invalid email or password.", values };

  const { data: org } = await supabase
    .from("organizations")
    .select("is_active")
    .eq("id", data.user.id)
    .single();
  if (!org) {
    await supabase.auth.signOut();
    return { error: "No organization profile found for this account.", values };
  }
  if (!org.is_active) {
    await supabase.auth.signOut();
    return {
      error: "This organization has been deactivated. Contact support.",
      values,
    };
  }

  redirect("/dashboard");
}

export async function logout() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}
