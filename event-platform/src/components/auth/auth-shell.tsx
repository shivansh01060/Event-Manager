import Link from "next/link";
import { CalendarDays } from "lucide-react";
import { PreviewPanel } from "@/components/auth/preview-panel";

type Props = { title: string; intro: string; variant?: "login" | "signup"; children: React.ReactNode };

const brand = (
  <Link href="/" className="flex items-center gap-2 text-xl font-semibold tracking-tight">
    <CalendarDays className="size-6" aria-hidden />
    Event Manager
  </Link>
);

export function AuthShell({ title, intro, variant = "login", children }: Props) {
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <aside className="hidden border-r bg-neutral-50 bg-[radial-gradient(#d4d4d4_1px,transparent_1px)] bg-size-[14px_14px] lg:block">
        <div className="sticky top-0 flex h-screen flex-col justify-between gap-6 overflow-hidden p-12">
          {brand}
          <div>
            <PreviewPanel variant={variant} />
          </div>
          <div>
            <p className="text-2xl font-semibold tracking-tight">{variant === "login" ? "Streamline your events from planning to check-in." : "The operating system for modern event teams."}</p>
            <p className="mt-2 text-muted-foreground">Registration, tickets and analytics in one place.</p>
          </div>
        </div>
      </aside>
      <section className="flex items-center justify-center px-6 py-10">
        <div className="w-full max-w-sm [&_[data-slot=input]]:h-11 [&_button[type=submit]]:h-11">
          <div className="mb-8 flex justify-center lg:hidden">{brand}</div>
          <h1 className="text-3xl font-semibold tracking-tight">{title}</h1>
          <p className="mt-2 mb-8 text-muted-foreground">{intro}</p>
          {children}
        </div>
      </section>
    </div>
  );
}
