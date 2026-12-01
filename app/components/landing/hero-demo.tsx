"use client";

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { KostenOpbouwKaart } from "@/app/dashboard/tools/[toolId]/producten/editor/kosten-opbouw-kaart";
import { berekenKostenOpbouw } from "@/app/lib/werkzaamheid-kosten";
import { bouwDemoDraft, demoToestand, STIJLEN } from "@/app/lib/landing/demo-data";
import { draftNaarKosten, draftNaarProducten } from "@/app/lib/draft-editor";
import { parseGetal } from "@/app/lib/sjablonen";
import { presetById } from "@/app/lib/presets";
import { cn } from "@/app/lib/cn";
import type { Draft } from "@/app/lib/draft";
import type { NaarVoorbeeld, VanVoorbeeld } from "@/app/voorbeeld/[toolId]/voorbeeld-client";
import type { PreviewProduct } from "@/app/lib/werkzaamheid";

const STIJL = STIJLEN.groenhof;
const DEMO_SRC = "/demo/rekentool/groenhof";
const DEMO_TITEL = "Voorbeeld van een rekentool op de website van Groenhof Tuinen, een fictief hoveniersbedrijf";
const geenAbonnement = () => () => {};
const veld =
  "h-11 w-full min-w-0 rounded-xl border border-lp-rand bg-lp-wit px-2.5 text-base tabular-nums text-lp-inkt text-right";

function wijzigDraft(d: Draft, fn: (c: Draft) => void): Draft {
  const kopie = structuredClone(d);
  fn(kopie);
  return kopie;
}

// De hero: de ECHTE klant-rekentool (in een iframe, dus met echte
// breakpoints en server-rendered ingevuld) in de huisstijl van een fictief
// bedrijf, plus een lichte beheerweergave. Prijzen aanpassen bij "Wat jij
// instelt" rekent direct door in de rekentool.
export function HeroDemo() {
  const js = useSyncExternalStore(geenAbonnement, () => true, () => false);
  const [draft, setDraft] = useState(() => bouwDemoDraft(STIJL));
  const [kant, setKant] = useState<"klant" | "beheer">("klant");
  const [actief, setActief] = useState(0);
  const frame = useRef<HTMLIFrameElement>(null);
  const klaar = useRef(false);
  // De rekentool in het iframe is zwaar (eigen JavaScript). Met JavaScript laden we
  // hem pas als de pagina klaar is, zodat de kop en de knoppen eerst snel staan;
  // zonder JavaScript staat hetzelfde iframe in <noscript> (server-rendered, ingevuld).
  const [bron, setBron] = useState<string | null>(null);
  useEffect(() => {
    const laad = () => {
      const ri = (window as unknown as { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => void }).requestIdleCallback;
      if (ri) ri(() => setBron(DEMO_SRC), { timeout: 1500 });
      else window.setTimeout(() => setBron(DEMO_SRC), 300);
    };
    if (document.readyState === "complete") laad();
    else {
      window.addEventListener("load", laad, { once: true });
      return () => window.removeEventListener("load", laad);
    }
  }, []);

  const stuur = useCallback((d: Draft) => {
    if (!klaar.current) return;
    const bericht: NaarVoorbeeld = { type: "kp:state", ...demoToestand(d, STIJL) };
    frame.current?.contentWindow?.postMessage(bericht, window.location.origin);
  }, []);

  useEffect(() => {
    function ontvang(e: MessageEvent) {
      if (e.origin !== window.location.origin || e.source !== frame.current?.contentWindow) return;
      if ((e.data as VanVoorbeeld)?.type === "kp:ready") {
        klaar.current = true;
        stuur(draft);
      }
    }
    window.addEventListener("message", ontvang);
    return () => window.removeEventListener("message", ontvang);
  }, [draft, stuur]);

  const wijzig = (fn: (c: Draft) => void) => {
    setDraft((d) => {
      const nieuw = wijzigDraft(d, fn);
      stuur(nieuw);
      return nieuw;
    });
  };

  const producten = useMemo(() => draftNaarProducten(draft), [draft]);
  const kosten = useMemo(() => draftNaarKosten(draft), [draft]);
  const w = draft.calculator.werkzaamheden[actief];
  const preset = w.presetId ? presetById(w.presetId) : undefined;
  const eenheid = preset?.eenheid ?? "m2";
  const opbouw = useMemo(
    () => berekenKostenOpbouw({ product: producten[actief] as unknown as PreviewProduct, optieId: null, hoeveelheid: preset?.voorbeeldHoeveelheid ?? 20, costSettings: kosten }),
    [producten, actief, preset, kosten]
  );

  return (
    <div className="min-w-0">
      <div className="min-w-0">
        <div className={cn("mb-4 flex items-center justify-between gap-3", !js && "invisible")} aria-hidden={!js}>
          <div role="group" aria-label="Kijk mee vanuit" className="inline-flex gap-0.5 rounded-full border border-lp-lijn bg-lp-wit p-0.5">
            {(
              [
                ["klant", "Wat je klant ziet"],
                ["beheer", "Wat jij instelt"],
              ] as const
            ).map(([k, label]) => (
              <button
                key={k}
                type="button"
                aria-pressed={kant === k}
                tabIndex={js ? 0 : -1}
                onClick={() => setKant(k)}
                className={cn("min-h-10 cursor-pointer rounded-full px-3 text-sm font-medium transition-colors sm:px-4", kant === k ? "bg-lp-bos-800 text-white" : "bg-transparent text-lp-inkt hover:bg-lp-papier-2")}
              >
                {label}
              </button>
            ))}
          </div>
          <span className="hidden text-xs text-lp-inkt-2 sm:inline">Voorbeeld · fictief bedrijf</span>
        </div>

        {/* De website van een fictieve hovenier, met de rekentool op zijn eigen pagina. */}
        <div className="lp-product relative flex h-[600px] flex-col overflow-hidden rounded-2xl border border-lp-lijn bg-lp-wit sm:h-[680px]">
          <div aria-hidden="true" className="flex shrink-0 items-center gap-3 border-b border-lp-lijn bg-lp-papier-2 px-3 py-2.5">
            <span className="flex gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-lp-rand/40" />
              <span className="h-2.5 w-2.5 rounded-full bg-lp-rand/40" />
              <span className="h-2.5 w-2.5 rounded-full bg-lp-rand/40" />
            </span>
            <span className="flex min-w-0 flex-1 items-center justify-center rounded-md bg-lp-wit px-3 py-1 text-xs text-lp-inkt-2">
              <span className="truncate">{STIJL.site}/rekentool</span>
            </span>
            <span className="w-9 shrink-0 sm:w-12" />
          </div>
          <div aria-hidden="true" className="flex shrink-0 items-center justify-between gap-4 border-b border-lp-lijn px-4 py-3">
            <span className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg font-serif text-lg font-bold text-white" style={{ background: STIJL.kleur }}>
                {STIJL.letter}
              </span>
              <span className="text-sm font-semibold">{STIJL.naam}</span>
            </span>
            <span className="hidden items-center gap-5 text-xs text-lp-inkt-2 sm:flex">
              <span>Diensten</span>
              <span>Projecten</span>
              <span className="border-b-2 pb-0.5 font-semibold text-lp-inkt" style={{ borderColor: STIJL.kleur }}>Rekentool</span>
              <span>Contact</span>
            </span>
            <span className="flex flex-col gap-1 sm:hidden">
              <span className="h-0.5 w-5 bg-lp-inkt" />
              <span className="h-0.5 w-5 bg-lp-inkt" />
              <span className="h-0.5 w-3.5 bg-lp-inkt" />
            </span>
          </div>
          <div aria-hidden="true" className="relative h-14 shrink-0 overflow-hidden sm:h-16" style={{ background: STIJL.achtergrond }}>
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
          <div className="relative min-h-0 flex-1">
          {bron ? (
            <iframe ref={frame} src={bron} title={DEMO_TITEL} className={cn("h-full w-full border-0", kant === "beheer" && "invisible")} />
          ) : (
            <>
              <noscript>
                <style>{".lp-wacht{display:none!important}"}</style>
                <iframe src={DEMO_SRC} title={DEMO_TITEL} className="absolute inset-0 h-full w-full border-0" />
              </noscript>
              <div aria-hidden="true" className="lp-wacht flex h-full items-center justify-center bg-lp-wit font-lp-maat text-[11px] tracking-wide text-lp-inkt-2">
                Rekentool wordt geladen…
              </div>
            </>
          )}
          </div>
          {kant === "beheer" && (
            <div className="absolute inset-0 overflow-y-auto overscroll-contain bg-lp-staal p-4 sm:p-5">
              <p className="font-lp-maat text-[11px] tracking-wide text-lp-inkt-2">Zo stel jij het in · alleen zichtbaar voor jou</p>
              <div role="group" aria-label="Onderdeel" className="mt-3 flex flex-wrap gap-2">
                {draft.calculator.werkzaamheden.map((x, i) => (
                  <button
                    key={x.id}
                    type="button"
                    aria-pressed={actief === i}
                    onClick={() => setActief(i)}
                    className={cn("min-h-11 cursor-pointer rounded-xl border border-lp-lijn px-3 text-sm font-semibold", actief === i ? "bg-lp-inkt text-lp-papier" : "bg-lp-wit text-lp-inkt hover:bg-lp-papier-2")}
                  >
                    {x.draft.naam}
                  </button>
                ))}
              </div>

              <h3 className="mt-5 text-base font-semibold">Materialen en prijzen</h3>
              <ul className="mt-2 divide-y divide-lp-lijn border-y border-lp-lijn">
                {w.draft.materialen.map((m, j) => (
                  <li key={m.sleutel} className="flex items-center gap-3 py-2">
                    <label htmlFor={`prijs-${actief}-${j}`} className="min-w-0 flex-1 text-sm">
                      {m.naam}
                      <span className="block font-lp-maat text-[11px] text-lp-inkt-2">prijs per {eenheid === "m1" ? "meter" : eenheid === "m2" ? "m²" : "stuk"}</span>
                    </label>
                    <span className="text-sm text-lp-inkt-2">€</span>
                    <input
                      id={`prijs-${actief}-${j}`}
                      inputMode="decimal"
                      className={cn(veld, "w-24")}
                      value={m.prijs}
                      onChange={(e) => wijzig((c) => (c.calculator.werkzaamheden[actief].draft.materialen[j].prijs = e.target.value.replace(/[^0-9.,]/g, "")))}
                    />
                  </li>
                ))}
              </ul>

              <h3 className="mt-5 text-base font-semibold">Werktempo en tarieven</h3>
              <div className="mt-2 grid grid-cols-1 gap-3 min-[420px]:grid-cols-2">
                <label className="flex flex-col gap-1 text-sm">
                  Hoeveel {eenheid === "m1" ? "meter" : eenheid === "m2" ? "m²" : "stuks"} {w.draft.naam.toLowerCase()} in een dagdeel?
                  <input
                    inputMode="decimal"
                    className={veld}
                    value={w.draft.productiviteit}
                    onChange={(e) => wijzig((c) => (c.calculator.werkzaamheden[actief].draft.productiviteit = e.target.value.replace(/[^0-9.,]/g, "")))}
                  />
                </label>
                <label className="flex flex-col gap-1 text-sm">
                  Tarief per dagdeel (€)
                  <input
                    inputMode="decimal"
                    className={veld}
                    value={String(draft.tarieven.tarief)}
                    onChange={(e) => wijzig((c) => (c.tarieven.tarief = Math.min(10000, Math.max(0, parseGetal(e.target.value, 0)))))}
                  />
                </label>
              </div>

              <KostenOpbouwKaart className="mt-5 rounded-3xl" opbouw={opbouw} eenheid={eenheid} stap="DAGDEEL" />
              <p className="mt-3 text-sm text-lp-inkt-2">Ga terug naar “Wat je klant ziet”: de prijs in de rekentool is meegerekend. Voorbeeldprijzen, pas ze aan naar de jouwe.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
