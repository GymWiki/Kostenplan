import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Reveal } from "@/app/components/ui/reveal";
import { MarketingShell } from "@/app/components/landing-v2/marketing-shell";
import { Breadcrumbs } from "@/app/components/marketing/breadcrumbs";
import { alleContent } from "@/app/lib/content";

const TITLE = "Kennisbank: rekentools, offertes en prijsberekening";
const DESCRIPTION =
  "Praktische artikelen over het bouwen van een rekentool, het automatiseren van offertes en het online laten berekenen van prijzen door klanten.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/kennisbank" },
  openGraph: {
    title: `${TITLE} · Kostenplan`,
    description: DESCRIPTION,
    url: "/kennisbank",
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

export default function KennisbankPage() {
  const artikelen = alleContent("kennisbank");

  return (
    <MarketingShell>
      <Breadcrumbs items={[{ label: "Kennisbank", href: "/kennisbank" }]} />

      <main id="main-content" className="flex-1">
        <section className="mx-auto max-w-6xl px-4 pb-20 pt-10 sm:px-6 sm:pb-28 sm:pt-14">
          <Reveal className="max-w-3xl">
            <h1 className="text-[2.5rem] leading-[1.05] text-foreground sm:text-6xl">
              Kennisbank
            </h1>
            <p className="mt-5 max-w-2xl text-lg text-muted-foreground">
              Praktische uitleg over rekentools, offertes automatiseren en klanten zelf een prijs
              laten berekenen.
            </p>
          </Reveal>

          <div className="mt-12 flex flex-col gap-4">
            {artikelen.map((artikel, i) => (
              <Reveal key={artikel.slug} delay={i * 60}>
                <Link
                  href={`/kennisbank/${artikel.slug}`}
                  className="group flex flex-col gap-2 v2-card v2-card-hover p-6 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div>
                    <h2 className="text-lg font-semibold tracking-tight text-foreground">{artikel.frontmatter.title}</h2>
                    <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                      {artikel.frontmatter.description}
                    </p>
                  </div>
                  <span className="flex shrink-0 items-center gap-1.5 text-sm font-semibold text-(--v2-accent)">
                    Lezen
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
