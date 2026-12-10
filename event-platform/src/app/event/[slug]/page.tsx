import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { loadPublishedEvent } from "@/lib/queries/public-event";
import { EventPage } from "@/components/public-event/event-page";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const view = await loadPublishedEvent(slug);
  if (!view) return { title: "Event not found" };

  const title = view.page.headline || view.event.name;
  const description = (view.page.subheading || view.event.description || "").slice(0, 160) || undefined;
  return {
    title,
    description,
    openGraph: { title, description, images: view.event.banner_url ? [view.event.banner_url] : undefined },
  };
}

// Open to everyone, no login. Only published events are found here.
export default async function PublicEventPage({ params }: Props) {
  const { slug } = await params;
  const view = await loadPublishedEvent(slug);
  if (!view) notFound();
  return <EventPage view={view} />;
}
