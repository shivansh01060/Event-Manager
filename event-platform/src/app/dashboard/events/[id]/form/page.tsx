import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { ensureDefaultFormFields } from "@/lib/form-defaults";
import { getEventById } from "@/lib/queries/events";
import { getFormFields } from "@/lib/queries/form-fields";
import { FormBuilder } from "@/components/form-builder/form-builder";

export const metadata = { title: "Registration form" };

export default async function FormBuilderPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const event = await getEventById(supabase, user.id, id);
  if (!event) notFound();

  await ensureDefaultFormFields(supabase, id); // first visit: creates Full name, Email, Phone
  const fields = await getFormFields(supabase, id);

  return (
    <div className="max-w-3xl space-y-4">
      <div>
        <h2 className="text-lg font-semibold">Registration form</h2>
        <p className="text-sm text-muted-foreground">
          Choose what you collect from participants. This form appears on your public event page automatically.
        </p>
      </div>
      <FormBuilder eventId={id} initialFields={fields} />
    </div>
  );
}
