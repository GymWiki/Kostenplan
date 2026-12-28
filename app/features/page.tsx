import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Reveal } from "@/app/components/ui/reveal";
import { MarketingShell } from "@/app/components/landing-v2/marketing-shell";
import { Breadcrumbs } from "@/app/components/marketing/breadcrumbs";
import { alleContent } from "@/app/lib/content";

const TITLE = "Functionaliteiten";
const DESCRIPTION =
  "Alles wat Kostenplan doet: van de rekentool-bouwer en prijsweergave tot het aanvragenoverzicht en je eigen klantenportaal.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/features" },
  openGraph: {
    title: `${TITLE} · Kostenplan`,
    description: DESCRIPTION,
    url: "/features",
    siteName: "Kostenplan",
    locale: "nl_NL",
    type: "website",
    images: ["/opengraph-image"],
  },
  twitter: {
    card: "summary_large_image",
    title: `${TITLE} · Kostenplan`,
    description: DESCRIPTION,
    images: ["/opengraph-image"],
  },
};

export default function FeaturesPage() {
  const features = alleContent("features");

  return (
    <MarketingShell>
      <Breadcrumbs items={[{ label: "Functionaliteiten", href: "/features" }]} />

      <main id="main-content" className="flex-1">
        <section className="mx-auto max-w-6xl px-4 pb-20 pt-10 sm:px-6 sm:pb-28 sm:pt-14">
          <Reveal className="max-w-3xl">
            <h1 className="text-[2.5rem] leading-[1.05] text-foreground sm:text-6xl">
              Functionaliteiten
            </h1>
            <p className="mt-5 max-w-2xl text-lg text-muted-foreground">
              Van de rekentool-bouwer tot je aanvragenoverzicht — dit is wat Kostenplan concreet voor
              je doet.
            </p>
          </Reveal>

          <div className="mt-12 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {features.map((feature, i) => (
              <Reveal key={feature.slug} delay={i * 80}>
                <Link
                  href={`/features/${feature.slug}`}
                  className="group flex h-full flex-col justify-between gap-3 v2-card v2-card-hover p-6"
                >
                  <div>
                    <h2 className="text-lg font-semibold tracking-tight text-foreground">{feature.frontmatter.title}</h2>
                    <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                      {feature.frontmatter.description}
                    </p>
                  </div>
                  <span className="flex items-center gap-1.5 text-sm font-semibold text-(--v2-accent)">
                    Bekijken
                    <ArrowRight className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-0.5" />
                  </span>
                </Link>
              </Reveal>
            ))}
          </div>
        </section>
      </main>
    </MarketingShell>
  );
}
