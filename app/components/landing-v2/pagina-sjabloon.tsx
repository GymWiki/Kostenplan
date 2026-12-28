import Image from "next/image";
import Link from "next/link";
import { Check } from "lucide-react";
import { MarketingShell } from "@/app/components/landing-v2/marketing-shell";
import { V2Cta } from "@/app/components/landing-v2/cta";
import { FaqSection, type Faq } from "@/app/components/marketing/faq-section";
import { Reveal } from "@/app/components/ui/reveal";

// Gedeeld sjabloon voor de inhoudspagina's: kop met direct antwoord, tekst-en-beeldblokken, kaarten, stappen,
// vragen (met FAQPage JSON-LD) en een afsluitende oproep. Alle teksten komen uit de pagina zelf.

export type Beeld = {
  src: string;
  alt: string;
  breedte: number;
  hoogte: number;
  bijschrift?: string;
  // Hoge beelden (volledige rekentool) tonen we van boven en afgekapt.
  hoog?: boolean;
};

export type Blok =
  | { soort: "tekst-beeld"; id: string; titel: string; tekst: string[]; punten?: string[]; beeld: Beeld; omgekeerd?: boolean }
  | { soort: "kaarten"; id: string; titel: string; intro?: string; kaarten: { titel: string; tekst: string; meta?: string; href?: string }[] }
  | { soort: "stappen"; id: string; titel: string; intro?: string; stappen: { titel: string; tekst: string }[] }
  | { soort: "tekst"; id: string; titel: string; tekst: string[]; punten?: string[] }
  | { soort: "eigen"; id: string; inhoud: React.ReactNode };

export type PaginaInhoud = {
  eyebrow: string;
  h1: string;
  antwoord: string;
  beeld: Beeld;
  blokken: Blok[];
  faqs: Faq[];
  vragenTitel?: string;
  slot: { titel: string; tekst: string };
  links: { href: string; label: string }[];
};

export function BeeldKader({ beeld, prioriteit = false }: { beeld: Beeld; prioriteit?: boolean }) {
  return (
    <figure className="min-w-0">
      <div className="v2-card overflow-hidden p-1.5 sm:p-2">
        <div className={beeld.hoog ? "relative max-h-[34rem] overflow-hidden rounded-[1.1rem]" : "overflow-hidden rounded-[1.1rem]"}>
          <Image
            src={beeld.src}
            alt={beeld.alt}
            width={beeld.breedte}
            height={beeld.hoogte}
            sizes="(min-width: 1024px) 560px, 100vw"
            priority={prioriteit}
            className="h-auto w-full"
          />
        </div>
      </div>
      {beeld.bijschrift ? <figcaption className="mt-3 text-sm v2-ink2">{beeld.bijschrift}</figcaption> : null}
    </figure>
  );
}

function Kop({ id, titel, intro }: { id: string; titel: string; intro?: string }) {
  return (
    <>
      <h2 id={id} className="max-w-3xl text-4xl leading-[1.05] sm:text-5xl">
        {titel}
      </h2>
      {intro ? <p className="mt-4 max-w-2xl text-lg v2-ink2">{intro}</p> : null}
    </>
  );
}

function Punten({ punten }: { punten: string[] }) {
  return (
    <ul className="mt-6 grid gap-3">
      {punten.map((p) => (
        <li key={p} className="flex gap-3 text-base">
          <Check aria-hidden="true" className="mt-1 h-4 w-4 shrink-0 text-(--v2-accent)" />
          <span>{p}</span>
        </li>
      ))}
    </ul>
  );
}

function BlokWeergave({ blok, index }: { blok: Blok; index: number }) {
  const zacht = index % 2 === 1;
  const sectie = `${zacht ? "v2-soft" : "border-t v2-bd"}`;
  const binnen = "mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-28";

  if (blok.soort === "eigen") {
    return (
      <section id={blok.id} className={sectie}>
        <div className={binnen}>{blok.inhoud}</div>
      </section>
    );
  }
  if (blok.soort === "tekst-beeld") {
    return (
      <section aria-labelledby={blok.id} className={sectie}>
        <div className={`${binnen} grid items-center gap-10 lg:grid-cols-2 lg:gap-16`}>
          <div className={blok.omgekeerd ? "lg:order-2" : ""}>
            <h2 id={blok.id} className="text-4xl leading-[1.05] sm:text-5xl">
              {blok.titel}
            </h2>
            {blok.tekst.map((t) => (
              <p key={t} className="mt-4 max-w-xl text-lg v2-ink2">
                {t}
              </p>
            ))}
            {blok.punten ? <Punten punten={blok.punten} /> : null}
          </div>
          <Reveal className={blok.omgekeerd ? "lg:order-1" : ""}>
            <BeeldKader beeld={blok.beeld} />
          </Reveal>
        </div>
      </section>
    );
  }
  if (blok.soort === "tekst") {
    return (
      <section aria-labelledby={blok.id} className={sectie}>
        <div className={binnen}>
          <h2 id={blok.id} className="max-w-3xl text-4xl leading-[1.05] sm:text-5xl">
            {blok.titel}
          </h2>
          {blok.tekst.map((t) => (
            <p key={t} className="mt-4 max-w-2xl text-lg v2-ink2">
              {t}
            </p>
          ))}
          {blok.punten ? <Punten punten={blok.punten} /> : null}
        </div>
      </section>
    );
  }
  if (blok.soort === "kaarten") {
    return (
      <section aria-labelledby={blok.id} className={sectie}>
        <div className={binnen}>
          <Kop id={blok.id} titel={blok.titel} intro={blok.intro} />
          <ul className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {blok.kaarten.map((k, i) => (
              <Reveal as="li" key={k.titel} className={`v2-card v2-card-hover p-6 ${k.href ? "relative" : ""}`}>
                <div style={{ "--i": i % 3 } as React.CSSProperties}>
                  <h3 className="text-xl font-semibold tracking-tight">
                    {k.href ? (
                      <Link href={k.href} className="after:absolute after:inset-0 after:content-[''] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-(--v2-accent)">
                        {k.titel}
                      </Link>
                    ) : (
                      k.titel
                    )}
                  </h3>
                  <p className="mt-2 text-base v2-ink2">{k.tekst}</p>
                  {k.href ? <p className="mt-4 text-sm font-semibold text-(--v2-accent)" aria-hidden="true">Probeer deze rekentool →</p> : null}
                  {k.meta ? <p className="v2-mono mt-4 text-sm v2-ink2">{k.meta}</p> : null}
                </div>
              </Reveal>
            ))}
          </ul>
        </div>
      </section>
    );
  }
  return (
    <section aria-labelledby={blok.id} className={sectie}>
      <div className={binnen}>
        <Kop id={blok.id} titel={blok.titel} intro={blok.intro} />
        <ol className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-4">
          {blok.stappen.map((s) => (
            <li key={s.titel} className="v2-card p-6">
              <h3 className="text-lg font-semibold tracking-tight">{s.titel}</h3>
              <p className="mt-2 text-base v2-ink2">{s.tekst}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

export function Pagina({ inhoud }: { inhoud: PaginaInhoud }) {
  const { eyebrow, h1, antwoord, beeld, blokken, faqs, slot, links, vragenTitel } = inhoud;
  return (
    <MarketingShell>
      <main id="main-content" className="flex-1">
        <section aria-labelledby="h-hero" className="v2-hero-bg mx-auto max-w-6xl px-4 pb-16 pt-12 sm:px-6 sm:pb-24 sm:pt-16">
          <div className="grid items-center gap-10 lg:grid-cols-[minmax(0,6fr)_minmax(0,5fr)] lg:gap-14">
            <div>
              <p className="v2-eyebrow">{eyebrow}</p>
              <h1 id="h-hero" className="mt-3 text-5xl leading-[1.02] sm:text-6xl">
                {h1}
              </h1>
              <p className="v2-geo mt-6 max-w-xl text-lg v2-ink2">{antwoord}</p>
              <div className="mt-8 flex flex-wrap items-center gap-4">
                <V2Cta href="/probeer" bron="hero">
                  Maak rekentool
                </V2Cta>
                <Link href="/#prijzen" className="v2-link text-base font-semibold">
                  Bekijk de prijzen
                </Link>
              </div>
            </div>
            <BeeldKader beeld={beeld} prioriteit />
          </div>
        </section>

        {blokken.map((b, i) => (
          <BlokWeergave key={b.id} blok={b} index={i} />
        ))}

        <FaqSection faqs={faqs} id="vragen" titel={vragenTitel ?? "Veelgestelde vragen"} intro="Staat je vraag er niet bij? Mail ons gerust via de footer hieronder." />

        <section aria-labelledby="h-slot" className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
          <div className="v2-lit on-deep rounded-[2rem] px-6 py-14 text-center sm:px-12">
            <h2 id="h-slot" className="mx-auto max-w-2xl text-4xl leading-[1.05] text-white sm:text-5xl">
              {slot.titel}
            </h2>
            <p className="mx-auto mt-4 max-w-xl text-lg text-[#dbe8c0]">{slot.tekst}</p>
            <div className="mt-8 flex justify-center">
              <V2Cta href="/probeer" bron="afsluiter" variant="licht">
                Maak rekentool
              </V2Cta>
            </div>
          </div>
          {links.length > 0 ? (
            <nav aria-label="Verder lezen" className="mt-10">
              <ul className="flex flex-wrap gap-x-6 gap-y-2 text-base">
                {links.map((l) => (
                  <li key={l.href}>
                    <Link href={l.href} className="v2-link font-medium">
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ) : null}
        </section>
      </main>
    </MarketingShell>
  );
}
