import { Reveal } from "@/components/public-event/reveal";

type Fact = { label: string; value: string };

// The "About" section as a card that opens up as it scrolls into view.
// Motion lives in landing-motion.css (.ev-card / .ev-card-content).
export function AboutCard({ heading, body, facts }: { heading: string; body: string; facts: Fact[] }) {
  return (
    <section id="about" className="scroll-mt-8 py-12">
      <Reveal>
        <div
          className="ev-card overflow-hidden rounded-3xl border"
          style={{
            borderColor: "color-mix(in srgb, var(--ev-text) 14%, transparent)",
            background: "color-mix(in srgb, var(--ev-primary) 6%, transparent)",
          }}
        >
          <div className="ev-card-content grid md:grid-cols-[1.6fr_1fr]">
            <div className="p-7 sm:p-10">
              <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">{heading}</h2>
              <span className="mb-6 mt-3 block h-1 w-14 rounded" style={{ background: "var(--ev-primary)" }} />
              <p className="max-w-prose whitespace-pre-line text-lg leading-relaxed">{body}</p>
            </div>
            {facts.length > 0 && (
              <dl
                className="grid content-center gap-5 p-7 sm:p-10"
                style={{ background: "var(--ev-primary)", color: "var(--ev-on-primary)" }}
              >
                {facts.map((f) => (
                  <div key={f.label}>
                    <dt className="text-sm" style={{ opacity: 0.8 }}>{f.label}</dt>
                    <dd className="text-lg font-semibold leading-snug">{f.value}</dd>
                  </div>
                ))}
              </dl>
            )}
          </div>
        </div>
      </Reveal>
    </section>
  );
}
