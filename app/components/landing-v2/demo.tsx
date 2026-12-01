"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { Check } from "lucide-react";
import { bouwDemoDraft, STIJLEN } from "@/app/lib/landing/demo-data";
import { draftNaarKosten, draftNaarProducten } from "@/app/lib/draft-editor";
import { berekenKostenOpbouw } from "@/app/lib/werkzaamheid-kosten";
import { presetById } from "@/app/lib/presets";
import { formatCurrency } from "@/app/lib/format";
import { trackKlik } from "@/app/lib/landing/track";
import type { PreviewProduct } from "@/app/lib/werkzaamheid";

// De hero: links wat de klant op de website van de hovenier doet, rechts wat de hovenier
// ontvangt. Eén rekenmotor (dezelfde als in de editor), met de voorbeeldprijzen uit de presets.
const STIJL = STIJLEN.groenhof;
const EH: Record<string, { kort: string; vraag: string; meervoud: string }> = {
  m2: { kort: "m²", vraag: "Hoeveel m²?", meervoud: "m²" },
  m1: { kort: "m", vraag: "Hoeveel meter?", meervoud: "meter" },
  stuks: { kort: "stuks", vraag: "Hoeveel stuks?", meervoud: "stuks" },
};

function useTween(doel: number) {
  const [waarde, setWaarde] = useState(doel);
  const van = useRef(doel);
  useEffect(() => {
    const duur = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 380;
    const start = van.current;
    const t0 = performance.now();
    let raf = 0;
    const stap = (nu: number) => {
      const p = duur === 0 ? 1 : Math.min(1, (nu - t0) / duur);
      const e = 1 - Math.pow(1 - p, 3);
      const w = start + (doel - start) * e;
      van.current = w;
      setWaarde(w);
      if (p < 1) raf = requestAnimationFrame(stap);
    };
    raf = requestAnimationFrame(stap);
    return () => cancelAnimationFrame(raf);
  }, [doel]);
  return waarde;
}

type Rij = { sleutel: string; naam: string; regel: string; wanneer: string; nieuw?: boolean };

export function Demo() {
  const uid = useId();
  const { producten, kosten, namen, presets } = useMemo(() => {
    const d = bouwDemoDraft(STIJL);
    return {
      producten: draftNaarProducten(d),
      kosten: draftNaarKosten(d),
      namen: d.calculator.werkzaamheden.map((w) => w.draft.naam),
      presets: d.calculator.werkzaamheden.map((w) => presetById(w.presetId ?? "")!),
    };
  }, []);

  const [i, setI] = useState(0);
  const [mi, setMi] = useState(1);
  const [q, setQ] = useState(presets[0].voorbeeldHoeveelheid);
  const [lengte, setLengte] = useState(5);
  const [breedte, setBreedte] = useState(4);
  const [zijde, setZijde] = useState<"klant" | "hovenier">("klant");
  const [verstuurd, setVerstuurd] = useState<{ sleutel: string; rij: Rij } | null>(null);

  const preset = presets[i];
  const eh = EH[preset.eenheid] ?? EH.m2;
  const isLB = preset.rekenmethode === "lengte-breedte";
  const aantal = isLB ? lengte * breedte : q;
  const product = producten[i] as unknown as PreviewProduct;
  const materialen = product.materiaalCategorieen[0].materialen;
  const gekozen = materialen[Math.min(mi, materialen.length - 1)];

  const bereken = (p: number, optie: number, h: number) => {
    const pr = producten[p] as unknown as PreviewProduct;
    const m = pr.materiaalCategorieen[0].materialen;
    return berekenKostenOpbouw({ product: pr, optieId: m[Math.min(optie, m.length - 1)]?.id ?? null, hoeveelheid: h, costSettings: kosten });
  };
  const opbouw = useMemo(() => bereken(i, mi, aantal), [i, mi, aantal]); // eslint-disable-line react-hooks/exhaustive-deps

  const seed: Rij[] = useMemo(
    () =>
      [1, 2].map((p, n) => {
        const pr = presets[p];
        const o = bereken(p, 1, pr.voorbeeldHoeveelheid);
        return { sleutel: pr.id, naam: namen[p], regel: `${pr.voorbeeldHoeveelheid} ${EH[pr.eenheid]?.kort ?? ""} · ${formatCurrency(o.totaal + Math.round(o.totaal * ((kosten as { btwPercentage?: number }).btwPercentage ?? 21)) / 100)}`, wanneer: n === 0 ? "gisteren" : "maandag" };
      }),
    [] // eslint-disable-line react-hooks/exhaustive-deps
  );

  const sleutel = `${i}-${mi}-${aantal}`;
  const isVerstuurd = verstuurd?.sleutel === sleutel;
  const rijen: Rij[] = verstuurd ? [verstuurd.rij, ...seed] : seed;

  function kiesOnderdeel(n: number) {
    setI(n);
    setMi(1);
    setQ(presets[n].voorbeeldHoeveelheid);
  }
  function stuur() {
    trackKlik("hero", "cta");
    setZijde("hovenier");
    setVerstuurd({
      sleutel,
      rij: { sleutel: `nieuw-${sleutel}`, naam: namen[i], regel: `${aantal} ${eh.kort} · ${formatCurrency(totaalIncl)}`, wanneer: "zojuist", nieuw: true },
    });
  }
  const getal = (v: string) => {
    const n = parseInt(v.replace(/\D/g, ""), 10);
    return Number.isFinite(n) ? Math.min(n, 500) : 0;
  };
  const btwPct = (kosten as { btwPercentage?: number }).btwPercentage ?? 21;
  const btw = Math.round(opbouw.totaal * btwPct) / 100;
  const totaalIncl = opbouw.totaal + btw;
  const inclGetoond = useTween(totaalIncl);
  const maatTekst = isLB ? `${lengte} × ${breedte} m = ${aantal} m²` : `${aantal} ${eh.kort}`;

  const regels: [string, number][] = [
    [`Materiaal · ${gekozen?.naam ?? ""}`, opbouw.materiaal],
    ["Arbeid", opbouw.arbeid],
    ["Voorrijkosten", opbouw.voorrijkosten],
    ["Transport", opbouw.transport],
  ];

  return (
    <div className="v2-deep on-deep rounded-[1.75rem] p-3 sm:rounded-[2.25rem] sm:p-5 lg:p-6">
      <div role="group" aria-label="Kies een weergave" className="mb-3 hidden gap-1 rounded-full bg-white/10 p-1 lg:inline-flex">
        {([
          ["klant", "Wat je klant ziet"],
          ["hovenier", "Wat jij ontvangt"],
        ] as const).map(([k, l]) => (
          <button key={k} type="button" aria-pressed={zijde === k} onClick={() => setZijde(k)} className={`min-h-10 cursor-pointer rounded-full px-4 text-sm font-semibold transition-colors ${zijde === k ? "bg-white text-(--v2-deep)" : "text-[#cfe7d8] hover:bg-white/10"}`}>
            {l}
          </button>
        ))}
      </div>
      <div className="grid gap-3">
        {/* LINKS: de klant */}
        <section aria-labelledby={`${uid}-k`} className={`flex flex-col ${zijde === "klant" ? "" : "lg:hidden"}`}>
          <h2 id={`${uid}-k`} className="px-2 pb-3 pt-1 text-sm font-semibold text-[#cfe7d8] lg:sr-only">
            Wat je klant ziet, op jouw website
          </h2>
          {/* Een website van een fictieve hovenier, met de rekentool op zijn eigen pagina. */}
          <div className="v2-surface flex-1 overflow-hidden rounded-2xl text-(--v2-ink)">
            <div aria-hidden="true" className="flex items-center gap-2 border-b v2-bd bg-(--v2-bg) px-3 py-2">
              <span className="flex gap-1.5">
                <i className="block h-2 w-2 rounded-full bg-(--v2-line)" />
                <i className="block h-2 w-2 rounded-full bg-(--v2-line)" />
                <i className="block h-2 w-2 rounded-full bg-(--v2-line)" />
              </span>
              <span className="v2-mono min-w-0 flex-1 truncate text-center text-[11px] v2-ink2">{STIJL.site}/rekentool</span>
              <span className="w-8" />
            </div>
            <div aria-hidden="true" className="flex items-center justify-between gap-4 border-b v2-bd px-4 py-3">
              <span className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg font-serif text-lg font-bold text-white" style={{ background: STIJL.kleur }}>
                  {STIJL.letter}
                </span>
                <span className="text-sm font-semibold">{STIJL.naam}</span>
              </span>
              <span className="hidden items-center gap-5 text-xs v2-ink2 sm:flex">
                <span>Diensten</span>
                <span>Projecten</span>
                <span className="border-b-2 pb-0.5 font-semibold text-(--v2-ink)" style={{ borderColor: STIJL.kleur }}>
                  Rekentool
                </span>
                <span>Contact</span>
              </span>
              <span className="flex flex-col gap-1 sm:hidden">
                <span className="h-0.5 w-5 bg-(--v2-ink)" />
                <span className="h-0.5 w-5 bg-(--v2-ink)" />
                <span className="h-0.5 w-3.5 bg-(--v2-ink)" />
              </span>
            </div>
            <div aria-hidden="true" className="relative h-12 overflow-hidden sm:h-14" style={{ background: STIJL.achtergrond }}>
              <svg viewBox="0 0 200 64" preserveAspectRatio="xMaxYMax meet" className="absolute inset-y-0 right-0 h-full w-1/2 max-w-[13rem]">
                <g fill={STIJL.kleur}>
                  <rect x="10" y="30" width="56" height="40" rx="18" opacity=".5" />
                  <rect x="60" y="38" width="46" height="32" rx="14" opacity=".32" />
                  <rect x="112" y="24" width="64" height="46" rx="20" opacity=".6" />
                  <rect x="168" y="36" width="40" height="34" rx="14" opacity=".38" />
                </g>
              </svg>
              <p className="absolute inset-y-0 left-4 flex items-center text-sm font-semibold sm:text-base">Tuinaanleg en onderhoud</p>
            </div>

            <div className="flex flex-col gap-4 p-4 sm:p-6" style={{ background: STIJL.achtergrond }}>
              <div>
                <h3 className="text-lg font-semibold tracking-tight">Stel je project samen</h3>
                <p className="mt-0.5 text-sm v2-ink2">Kies een onderdeel en zie direct wat het ongeveer kost.</p>
              </div>

              <div role="group" aria-label="Onderdelen" className="grid gap-2 sm:grid-cols-3">
                {namen.map((n, k) => (
                  <button
                    key={n}
                    type="button"
                    aria-pressed={i === k}
                    onClick={() => kiesOnderdeel(k)}
                    className={`min-h-12 cursor-pointer rounded-xl border-2 bg-white px-3 py-2 text-left text-sm font-semibold transition-colors ${i === k ? "" : "border-transparent hover:border-(--v2-line)"}`}
                    style={i === k ? { borderColor: STIJL.kleur } : undefined}
                  >
                    {n}
                  </button>
                ))}
              </div>

              <div className="rounded-xl bg-white p-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-semibold">{namen[i]}</p>
                    <p className="mt-0.5 text-sm v2-ink2">{preset.uitleg}</p>
                  </div>
                  <p className="shrink-0 text-sm font-semibold [font-variant-numeric:tabular-nums]">≈ {formatCurrency(Math.round(opbouw.totaal + btw))}</p>
                </div>

                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  {isLB ? (
                    <>
                      {([
                        ["Lengte", lengte, setLengte],
                        ["Breedte", breedte, setBreedte],
                      ] as const).map(([l, w, set]) => (
                        <div key={l}>
                          <label htmlFor={`${uid}-${l}`} className="text-sm font-semibold">
                            {l}
                          </label>
                          <div className="mt-1 flex items-center gap-2">
                            <input id={`${uid}-${l}`} inputMode="numeric" value={w || ""} onChange={(e) => set(getal(e.target.value))} className="h-11 w-full min-w-0 rounded-lg border border-(--v2-ink2)/50 bg-white px-3 text-right text-base [font-variant-numeric:tabular-nums]" />
                            <span className="text-sm v2-ink2">meter</span>
                          </div>
                        </div>
                      ))}
                    </>
                  ) : (
                    <div>
                      <label htmlFor={`${uid}-a`} className="text-sm font-semibold">
                        {eh.vraag}
                      </label>
                      <div className="mt-1 flex items-center gap-2">
                        <input id={`${uid}-a`} inputMode="numeric" value={q || ""} onChange={(e) => setQ(getal(e.target.value))} className="h-11 w-full min-w-0 rounded-lg border border-(--v2-ink2)/50 bg-white px-3 text-right text-base [font-variant-numeric:tabular-nums]" />
                        <span className="text-sm v2-ink2">{eh.meervoud}</span>
                      </div>
                    </div>
                  )}
                  <div className={isLB ? "sm:col-span-2" : ""}>
                    <label htmlFor={`${uid}-m`} className="text-sm font-semibold">
                      Materiaal <span className="ml-1 text-xs font-normal v2-ink2">Verplicht</span>
                    </label>
                    <select id={`${uid}-m`} value={Math.min(mi, materialen.length - 1)} onChange={(e) => setMi(Number(e.target.value))} className="mt-1 h-11 w-full cursor-pointer rounded-lg border border-(--v2-ink2)/50 bg-white px-3 text-base">
                      {preset.materialen.map((m, k) => (
                        <option key={m.naam} value={k}>
                          {m.naam} · {formatCurrency(m.prijs)} / {eh.kort}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between gap-4 rounded-xl px-4 py-3.5 text-white" style={{ background: STIJL.kleur }} aria-live="polite" aria-atomic="true">
                <span className="text-sm font-medium">Totaal tot nu toe (incl. btw)</span>
                <span className="text-2xl font-semibold tracking-tight [font-variant-numeric:tabular-nums]">{formatCurrency(Math.round(inclGetoond * 100) / 100)}</span>
              </div>
              <button type="button" onClick={stuur} disabled={isVerstuurd} className="inline-flex min-h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-xl px-4 text-base font-semibold text-white transition-opacity disabled:cursor-default disabled:opacity-80" style={{ background: STIJL.kleur }}>
                {isVerstuurd ? (
                  <>
                    <Check className="h-4 w-4" aria-hidden="true" /> Aanvraag verstuurd
                  </>
                ) : (
                  "Verstuur aanvraag"
                )}
              </button>
              <p className="text-xs v2-ink2">Voorbeeld met voorbeeldprijzen. Een fictief bedrijf.</p>
            </div>
          </div>
        </section>

        {/* RECHTS: de hovenier */}
        <section aria-labelledby={`${uid}-h`} className={`flex flex-col ${zijde === "hovenier" ? "" : "lg:hidden"}`}>
          <h2 id={`${uid}-h`} className="px-2 pb-3 pt-1 text-sm font-semibold text-[#cfe7d8] lg:sr-only">
            Wat jij ontvangt
          </h2>
          <div className="flex flex-1 flex-col gap-3">
            <div className="v2-surface overflow-hidden rounded-2xl text-(--v2-ink)">
              <p className="border-b v2-bd bg-(--v2-bg) px-4 py-2.5 text-xs font-semibold v2-ink2">Jouw aanvragen · bedragen incl. btw</p>
              <ul aria-live="polite">
                {rijen.map((r) => (
                  <li key={r.sleutel} className={`flex items-center gap-3 border-b v2-bd px-4 py-3 last:border-b-0 ${r.nieuw ? "v2-binnen bg-(--v2-soft)" : ""}`}>
                    <span aria-hidden="true" className={`h-2 w-2 shrink-0 rounded-full ${r.nieuw ? "bg-(--v2-green)" : "bg-(--v2-line)"}`} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold">{r.naam}</span>
                      <span className="v2-mono block text-xs v2-ink2">{r.regel}</span>
                    </span>
                    {r.nieuw ? <span className="rounded-full bg-(--v2-green) px-2 py-0.5 text-[11px] font-semibold text-white">Nieuw</span> : <span className="text-xs v2-ink2">{r.wanneer}</span>}
                  </li>
                ))}
              </ul>
            </div>

            <div className="v2-surface flex-1 rounded-2xl p-4 text-(--v2-ink) sm:p-6">
              <div className="flex items-baseline justify-between gap-3">
                <h3 className="text-lg font-semibold tracking-tight">Conceptofferte</h3>
                <span className="text-xs font-semibold text-(--v2-green)">Concept</span>
              </div>
              <p className="mt-0.5 text-sm v2-ink2">
                {STIJL.naam} · {namen[i]}, {maatTekst}
              </p>
              <table className="mt-4 w-full text-sm">
                <caption className="sr-only">Regels van de conceptofferte</caption>
                <tbody className="v2-mono divide-y divide-(--v2-line) border-y v2-bd">
                  {regels.map(([k, v]) => (
                    <tr key={k}>
                      <th scope="row" className="py-2 pr-3 text-left font-normal">
                        {k}
                      </th>
                      <td className="py-2 text-right">{formatCurrency(v)}</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot className="v2-mono">
                  <tr>
                    <th scope="row" className="pt-3 text-left font-normal">
                      Totaal excl. btw
                    </th>
                    <td className="pt-3 text-right">{formatCurrency(opbouw.totaal)}</td>
                  </tr>
                  <tr>
                    <th scope="row" className="pt-1.5 text-left font-normal">
                      Btw {btwPct}%
                    </th>
                    <td className="pt-1.5 text-right">{formatCurrency(btw)}</td>
                  </tr>
                  <tr className="font-medium">
                    <th scope="row" className="pt-2 text-left">
                      Totaal incl. btw
                    </th>
                    <td className="pt-2 text-right text-base">{formatCurrency(totaalIncl)}</td>
                  </tr>
                </tfoot>
              </table>
              <p className="mt-4 text-sm v2-ink2">Jij controleert en past aan. Pas daarna verstuur je hem.</p>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
