"use client";

import Link from "next/link";
import { useState } from "react";
import { Check } from "lucide-react";
import { V2Cta } from "@/app/components/landing-v2/cta";
import { PAKKETTEN, VERGELIJKING, eur } from "@/app/lib/landing/feiten";
import { PRIJZEN, jaarlijkseBesparing } from "@/app/lib/subscription";

// Dezelfde bron als de betaling (subscription.ts) en de vergelijkingstabel (feiten.ts).
const TOON = ["Rekentools (aantal)", "Onderdelen", "Eigen logo en kleuren", "Aanvragen, offertes en facturen", "Rekentool op je website"];

// Uitgebreide vergelijking per pakket (zelfde bron als de kaarten hierboven).
export function V2Vergelijking() {
  return (
    <section id="vergelijking" aria-labelledby="h-vergelijking" className="mt-16 scroll-mt-24">
      <h2 id="h-vergelijking" className="text-3xl leading-[1.1] sm:text-4xl">
        Alle verschillen op een rij
      </h2>
      <div className="mt-6 overflow-hidden rounded-2xl border v2-bd v2-surface">
        <table className="w-full border-collapse text-left text-xs sm:text-sm">
          <caption className="sr-only">Vergelijking van de pakketten Gratis, Plus en Pro</caption>
          <thead>
            <tr className="border-b v2-bd">
              <th scope="col" className="px-2 py-2.5 sm:px-4 sm:py-3 font-semibold">Onderdeel</th>
              {PAKKETTEN.map((p) => (
                <th key={p.id} scope="col" className="px-2 py-2.5 sm:px-4 sm:py-3 font-semibold">{p.naam}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {VERGELIJKING.map((r) => (
              <tr key={r.label} className="border-b v2-bd last:border-b-0">
                <th scope="row" className="px-2 py-2.5 sm:px-4 sm:py-3 font-medium">{r.label}</th>
                {r.waarden.map((w, i) => (
                  <td key={i} className={`px-2 py-2.5 sm:px-4 sm:py-3 ${w === "Nee" ? "v2-nee" : "font-semibold"}`}>{w}</td>
                ))}
              </tr>
            ))}
            <tr>
              <th scope="row" className="px-2 py-2.5 sm:px-4 sm:py-3 font-medium">Prijs per maand</th>
              {PAKKETTEN.map((p) => (
                <td key={p.id} className="px-2 py-2.5 sm:px-4 sm:py-3 font-semibold">{p.maand === 0 ? "€ 0" : eur(p.maand)}</td>
              ))}
            </tr>
            <tr className="border-t v2-bd">
              <th scope="row" className="px-2 py-2.5 sm:px-4 sm:py-3 font-medium">Prijs per jaar</th>
              {PAKKETTEN.map((p) => (
                <td key={p.id} className="px-2 py-2.5 sm:px-4 sm:py-3 font-semibold">{p.jaar === 0 ? "€ 0" : eur(p.jaar)}</td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  );
}

export function V2Prijzen() {
  const [jaar, setJaar] = useState(false);
  const rijen = VERGELIJKING.filter((r) => TOON.includes(r.label));
  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <p className="text-base v2-ink2">
          Een maandabonnement zeg je op met één maand opzegtermijn. Een jaarabonnement zeg je op tegen het einde van de 12 maanden.
        </p>
        <div role="group" aria-label="Betaalperiode" className="inline-flex rounded-full border v2-bd v2-surface p-0.5">
          {[
            [false, "Per maand"],
            [true, "Per jaar"],
          ].map(([v, l]) => (
            <button key={String(l)} type="button" aria-pressed={jaar === v} onClick={() => setJaar(v as boolean)} className={`min-h-11 cursor-pointer rounded-full px-4 text-sm font-semibold transition-colors ${jaar === v ? "bg-(--v2-deep) text-white" : "hover:bg-(--v2-soft)"}`}>
              {l as string}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-8 grid gap-4 md:grid-cols-3">
        {PAKKETTEN.map((p, k) => {
          const plus = p.id === "PLUS";
          const besparing = p.maand > 0 && p.maand * 12 > p.jaar ? p.maand * 12 - p.jaar : 0;
          return (
            <div key={p.id} style={{ ["--i" as string]: k }} className={`v2-onthul flex flex-col rounded-3xl p-6 sm:p-7 ${plus ? "v2-lit md:-my-3 md:py-10" : "v2-card v2-card-hover"}`}>
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xl font-semibold">{p.naam}</h3>
                {plus && <span className="rounded-full bg-(--v2-mint) px-2.5 py-0.5 text-xs font-semibold text-(--v2-deep)">Voor aanvragen</span>}
              </div>
              <p className="mt-1 text-sm opacity-80">{p.kort}</p>
              <p className="mt-5 flex items-baseline gap-2">
                <span key={String(jaar)} className="v2-wissel v2-mono text-4xl font-medium tracking-tight">{p.maand === 0 ? "€ 0" : eur(jaar ? p.jaar : p.maand)}</span>
                <span className="text-sm opacity-80">{p.maand === 0 ? "altijd gratis" : jaar ? "per jaar" : "per maand"}</span>
              </p>
              <p className="mt-1 h-5 text-sm font-semibold">
                {jaar && besparing > 0 && (
                  <span className={plus ? "text-(--v2-mint)" : "text-(--v2-accent)"}>
                    Bespaar {eur(besparing)} per jaar ({jaarlijkseBesparing(p.id as "PLUS" | "PRO")}%)
                  </span>
                )}
              </p>
              <ul className="mt-5 flex flex-1 flex-col gap-2.5 border-t border-current/15 pt-5 text-sm">
                {rijen.map((r) => {
                  const w = r.waarden[k];
                  const nee = w === "Nee";
                  return (
                    <li key={r.label} className="flex items-start gap-2.5">
                      <Check aria-hidden="true" className={`mt-0.5 h-4 w-4 shrink-0 ${nee ? "invisible" : ""}`} />
                      <span className={nee ? "v2-nee" : ""}>
                        {r.label}: <span className={nee ? "" : "font-semibold"}>{nee ? "Nee" : w}</span>
                      </span>
                    </li>
                  );
                })}
              </ul>
              <V2Cta href={p.id === "GRATIS" ? "/probeer" : "/registreren"} bron="prijzen" actie="pakket-kiezen" pakket={p.id} variant={plus ? "licht" : "ghost"} className="mt-7 w-full">
                {p.id === "GRATIS" ? "Begin" : "Kies"}
                <span className="sr-only"> met {p.naam}</span>
              </V2Cta>
            </div>
          );
        })}
      </div>

      <p className="mt-6 text-sm v2-ink2">
        Kostenplan maakt gebruik van de kleineondernemersregeling (KOR) en rekent daarom geen btw. De prijzen hierboven zijn de eindprijs.
      </p>
      <p className="mt-3 text-sm v2-ink2">
        Plus kost {eur(PRIJZEN.PLUS.JAARLIJKS)} per jaar, Pro {eur(PRIJZEN.PRO.JAARLIJKS)} per jaar. Je bouwt eerst gratis een voorbeeld zonder account en kiest pas later een pakket.{" "}
        <Link href="/prijzen#vergelijking" className="v2-link">
          Volledige vergelijking
        </Link>
      </p>
    </div>
  );
}
