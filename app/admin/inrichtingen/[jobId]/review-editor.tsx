"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { Trash2 } from "lucide-react";
import { Badge } from "@/app/components/shadcn/badge";
import { Button } from "@/app/components/shadcn/button";
import { Input } from "@/app/components/shadcn/input";
import { NativeSelect } from "@/app/components/shadcn/native-select";
import { Textarea } from "@/app/components/shadcn/textarea";
import { hartslagReviewAction, slaConceptOpAction, startReviewAction, stelVraagAction, zetOpKlaarAction } from "@/app/lib/actions/admin-inrichten";
import { beoordeelConcept } from "@/app/lib/import/beoordeel";
import type { Draft } from "@/app/lib/draft";
import type { Melding, OnderdeelBron } from "@/app/lib/import/concept";
import { METHODE_OPTIES } from "@/app/lib/werkzaamheid";

type Werk = Draft["calculator"]["werkzaamheden"][number];
type Props = {
  jobId: string;
  bewerkbaar: boolean;
  draft: Draft;
  bronnen: OnderdeelBron[];
  meldingen: Melding[];
  overgeslagen: { bronRij: number; reden: string }[];
  goedgekeurd: string[];
  werkgebiedTekst: string;
  vragen: { id: string; vraag: string; antwoord: string | null }[];
  pro: boolean;
};

const ERNST: Record<Melding["ernst"], "destructive" | "warning" | "secondary"> = { blokkerend: "destructive", "let-op": "warning", info: "secondary" };
let teller = 0;
const nieuweSleutel = (p: string) => `${p}-nieuw-${Date.now().toString(36)}${++teller}`;

// Het reviewscherm: per onderdeel wat is ingevuld, met de bronrij ernaast, de onzekere en ontbrekende velden gemarkeerd, en alles ter plekke aan te passen.
export function ReviewEditor({ jobId, bewerkbaar, draft: start, bronnen, meldingen, overgeslagen, goedgekeurd: startGoed, werkgebiedTekst, vragen, pro }: Props) {
  const [draft, setDraft] = useState<Draft>(start);
  const [goed, setGoed] = useState<string[]>(startGoed);
  const [melding, setMelding] = useState<{ ok: boolean; tekst: string } | null>(null);
  const [vraagTekst, setVraagTekst] = useState("");
  const [bezig, start_] = useTransition();
  const bronPerId = useMemo(() => new Map(bronnen.map((b) => [b.id, b])), [bronnen]);
  const problemen = useMemo(() => beoordeelConcept(draft), [draft]);
  const werken = draft.calculator.werkzaamheden;
  const nietGoed = werken.filter((w) => !goed.includes(w.id)).length;

  // De tijd van de review loopt zolang dit scherm open staat (hartslag elke halve minuut).
  const sessie = useRef<string | null>(null);
  useEffect(() => {
    if (!bewerkbaar) return;
    let actief = true;
    void startReviewAction(jobId).then((r) => {
      if (actief && r.ok) sessie.current = r.sessieId;
    });
    const timer = window.setInterval(() => sessie.current && void hartslagReviewAction(sessie.current), 30_000);
    const sluit = () => sessie.current && void hartslagReviewAction(sessie.current);
    window.addEventListener("pagehide", sluit);
    return () => {
      actief = false;
      window.clearInterval(timer);
      window.removeEventListener("pagehide", sluit);
      sluit();
    };
  }, [jobId, bewerkbaar]);

  const werkAan = (id: string, f: (w: Werk) => Werk) => setDraft((d) => ({ ...d, calculator: { ...d.calculator, werkzaamheden: d.calculator.werkzaamheden.map((w) => (w.id === id ? f(w) : w)) } }));
  const draftAan = (id: string, patch: Partial<Werk["draft"]>) => werkAan(id, (w) => ({ ...w, draft: { ...w.draft, ...patch } }));
  // Een wijziging maakt de goedkeuring van dat onderdeel ongeldig.
  const wijzig = (id: string, f: (w: Werk) => Werk) => {
    werkAan(id, f);
    setGoed((g) => g.filter((x) => x !== id));
  };

  const bewaar = () => start_(async () => {
    const r = await slaConceptOpAction(jobId, draft, goed);
    setMelding(r.ok ? { ok: true, tekst: r.melding ?? "Opgeslagen." } : { ok: false, tekst: r.fout });
  });
  const stelVraag = () => start_(async () => {
    const r = await stelVraagAction(jobId, vraagTekst);
    setMelding(r.ok ? { ok: true, tekst: r.melding ?? "Verstuurd." } : { ok: false, tekst: r.fout });
    if (r.ok) setVraagTekst("");
  });
  const klaar = () => start_(async () => {
    const opgeslagen = await slaConceptOpAction(jobId, draft, goed);
    if (!opgeslagen.ok) return setMelding({ ok: false, tekst: opgeslagen.fout });
    const r = await zetOpKlaarAction(jobId);
    if (r && !r.ok) setMelding({ ok: false, tekst: r.fout });
  });

  return (
    <div className="flex flex-col gap-6" data-review>
      <section aria-labelledby="r-overzicht" className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4">
        <h2 id="r-overzicht" className="text-lg font-bold text-foreground">Overzicht</h2>
        <p className="text-sm text-muted-foreground">
          {werken.length} onderdelen · {werken.length - nietGoed} goedgekeurd · {problemen.length === 0 ? "geen blokkades" : `${problemen.length} nog te doen`}
          {werkgebiedTekst ? ` · werkgebied volgens de hovenier: "${werkgebiedTekst}" (stel dit na oplevering in via Open in editor)` : ""}
        </p>
        {problemen.length > 0 && (
          <ul aria-label="Nog te doen" className="list-disc pl-5 text-sm text-destructive">
            {problemen.slice(0, 8).map((p, i) => <li key={i}>{p.onderdeel ? `${p.onderdeel}: ` : ""}{p.tekst}</li>)}
          </ul>
        )}
        {overgeslagen.length > 0 && <details className="text-sm text-muted-foreground"><summary>{overgeslagen.length} rijen overgeslagen</summary><ul className="pl-5">{overgeslagen.map((o, i) => <li key={i}>R{o.bronRij}: {o.reden}</li>)}</ul></details>}
        {melding && <p role={melding.ok ? "status" : "alert"} className={`rounded-md px-3 py-2 text-sm font-medium ${melding.ok ? "bg-accent text-accent-foreground" : "bg-destructive/10 text-destructive"}`}>{melding.tekst}</p>}
        {bewerkbaar && (
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="outline" className="h-11" disabled={bezig} onClick={bewaar}>Opslaan</Button>
            <Button type="button" className="h-11" disabled={bezig || problemen.length > 0 || nietGoed > 0 || vragen.some((v) => v.antwoord === null)} onClick={klaar}>
              Op Klaar zetten {pro ? "(volledig vrijgegeven)" : "(voorbeeld van 14 dagen)"}
            </Button>
          </div>
        )}
      </section>

      {werken.map((w) => {
        const bron = bronPerId.get(w.id);
        const eigen = meldingen.filter((m) => m.onderdeel === w.draft.naam);
        const goedgekeurd = goed.includes(w.id);
        return (
          <section key={w.id} aria-label={w.draft.naam} data-onderdeel={w.id} className={`flex flex-col gap-3 rounded-xl border p-4 ${goedgekeurd ? "border-primary" : "border-border"}`}>
            <div className="flex flex-wrap items-end gap-3">
              <label className="flex min-w-[14rem] flex-1 flex-col gap-1 text-sm font-semibold text-foreground">Naam
                <Input value={w.draft.naam} disabled={!bewerkbaar} onChange={(e) => wijzig(w.id, (x) => ({ ...x, draft: { ...x.draft, naam: e.target.value } }))} />
              </label>
              <label className="flex flex-col gap-1 text-sm font-semibold text-foreground">Rekenmethode
                <NativeSelect value={w.draft.methode ?? ""} disabled={!bewerkbaar} onChange={(e) => wijzig(w.id, (x) => ({ ...x, draft: { ...x.draft, methode: (e.target.value || null) as Werk["draft"]["methode"] } }))}>
                  <option value="">Kies…</option>
                  {METHODE_OPTIES.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                </NativeSelect>
              </label>
              <label className="flex flex-col gap-1 text-sm font-semibold text-foreground">Werktempo (per uur)
                <Input className="w-32" inputMode="decimal" value={w.draft.productiviteit} disabled={!bewerkbaar} onChange={(e) => wijzig(w.id, (x) => ({ ...x, draft: { ...x.draft, productiviteit: e.target.value } }))} />
              </label>
              <label className="flex min-h-11 items-center gap-2 text-sm font-semibold text-foreground">
                <input type="checkbox" checked={goedgekeurd} disabled={!bewerkbaar} onChange={(e) => setGoed((g) => (e.target.checked ? [...g, w.id] : g.filter((x) => x !== w.id)))} />
                Goedgekeurd
              </label>
              {bewerkbaar && <Button type="button" variant="outline" size="sm" aria-label={`${w.draft.naam} verwijderen`} onClick={() => { setDraft((d) => ({ ...d, calculator: { ...d.calculator, werkzaamheden: d.calculator.werkzaamheden.filter((x) => x.id !== w.id) } })); setGoed((g) => g.filter((x) => x !== w.id)); }}><Trash2 className="h-4 w-4" aria-hidden="true" /></Button>}
            </div>
            {bron && <p className="text-xs text-muted-foreground">Herkend als {bron.template} (zekerheid {Math.round(bron.zekerheid * 100)}%){bron.opmerking ? ` · ${bron.opmerking}` : ""}</p>}

            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <caption className="sr-only">Materialen van {w.draft.naam}</caption>
                <thead><tr className="text-left text-xs text-muted-foreground"><th className="pb-1 pr-2">Materiaal</th><th className="pb-1 pr-2">Prijs (€)</th><th className="pb-1 pr-2">Bronrij</th><th /></tr></thead>
                <tbody>
                  {w.draft.materialen.map((m) => {
                    const b = bron?.materialen.find((x) => x.sleutel === m.sleutel);
                    const leeg = m.prijs.trim() === "";
                    return (
                      <tr key={m.sleutel} data-materiaal={m.sleutel} className="align-top">
                        <td className="py-1 pr-2"><Input aria-label={`Naam materiaal ${m.naam}`} value={m.naam} disabled={!bewerkbaar} onChange={(e) => wijzig(w.id, (x) => ({ ...x, draft: { ...x.draft, materialen: x.draft.materialen.map((r) => (r.sleutel === m.sleutel ? { ...r, naam: e.target.value } : r)) } }))} /></td>
                        <td className="py-1 pr-2"><Input aria-label={`Prijs ${m.naam}`} inputMode="decimal" className={`w-28 ${leeg ? "border-destructive" : ""}`} aria-invalid={leeg ? true : undefined} value={m.prijs} disabled={!bewerkbaar} onChange={(e) => wijzig(w.id, (x) => ({ ...x, draft: { ...x.draft, materialen: x.draft.materialen.map((r) => (r.sleutel === m.sleutel ? { ...r, prijs: e.target.value } : r)) } }))} /></td>
                        <td className="py-1 pr-2 text-xs text-muted-foreground">
                          {b ? <>R{b.bronRij}: {b.cellen.filter(Boolean).join(" | ")} {b.zekerheid < 0.5 && <Badge variant="warning">onzeker</Badge>}</> : "handmatig"}
                          {leeg && <Badge variant="destructive" className="ml-1">prijs ontbreekt</Badge>}
                        </td>
                        <td className="py-1">{bewerkbaar && w.draft.materialen.length > 1 && <Button type="button" variant="ghost" size="sm" aria-label={`${m.naam} verwijderen`} onClick={() => wijzig(w.id, (x) => ({ ...x, draft: { ...x.draft, materialen: x.draft.materialen.filter((r) => r.sleutel !== m.sleutel) } }))}><Trash2 className="h-4 w-4" aria-hidden="true" /></Button>}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              {bewerkbaar && <Button type="button" variant="outline" size="sm" className="mt-1" onClick={() => wijzig(w.id, (x) => ({ ...x, draft: { ...x.draft, materialen: [...x.draft.materialen, { sleutel: nieuweSleutel("m"), naam: "", prijs: "", prijsMin: "", prijsMax: "", productiviteitOverride: "", isVoorbeeld: false }] } }))}>Materiaal toevoegen</Button>}
            </div>

            {(w.draft.extras?.length ?? 0) > 0 && (
              <ul className="flex flex-col gap-2 text-sm" aria-label="Extra's">
                {w.draft.extras!.map((e) => {
                  const b = bron?.extras.find((x) => x.sleutel === e.sleutel);
                  return (
                    <li key={e.sleutel} className="flex flex-wrap items-center gap-2">
                      <Input aria-label={`Naam extra ${e.naam}`} className="min-w-[10rem] flex-1" value={e.naam} disabled={!bewerkbaar} onChange={(ev) => wijzig(w.id, (x) => ({ ...x, draft: { ...x.draft, extras: x.draft.extras?.map((r) => (r.sleutel === e.sleutel ? { ...r, naam: ev.target.value } : r)) } }))} />
                      <Input aria-label={`Prijs extra ${e.naam}`} inputMode="decimal" className={`w-28 ${e.prijs.trim() === "" ? "border-destructive" : ""}`} value={e.prijs} disabled={!bewerkbaar} onChange={(ev) => wijzig(w.id, (x) => ({ ...x, draft: { ...x.draft, extras: x.draft.extras?.map((r) => (r.sleutel === e.sleutel ? { ...r, prijs: ev.target.value } : r)) } }))} />
                      <span className="text-xs text-muted-foreground">{e.altijd ? "toeslag" : "keuze"} · {e.type === "PER_STUK" ? "per stuk" : "per eenheid"}{b ? ` · R${b.bronRij}: ${b.cellen.filter(Boolean).join(" | ")}` : ""}</span>
                      {bewerkbaar && <Button type="button" variant="ghost" size="sm" aria-label={`${e.naam} verwijderen`} onClick={() => wijzig(w.id, (x) => ({ ...x, draft: { ...x.draft, extras: x.draft.extras?.filter((r) => r.sleutel !== e.sleutel) } }))}><Trash2 className="h-4 w-4" aria-hidden="true" /></Button>}
                    </li>
                  );
                })}
              </ul>
            )}

            {eigen.length > 0 && (
              <ul className="flex flex-col gap-1 text-xs" aria-label="Meldingen">
                {eigen.map((m, i) => <li key={i}><Badge variant={ERNST[m.ernst]}>{m.ernst}</Badge> <span className="text-foreground">{m.tekst}</span></li>)}
              </ul>
            )}
          </section>
        );
      })}

      <section aria-labelledby="r-vraag" className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4">
        <h2 id="r-vraag" className="text-lg font-bold text-foreground">Vragen aan de hovenier</h2>
        {vragen.length > 0 && (
          <ul className="flex flex-col gap-2 text-sm">
            {vragen.map((v) => <li key={v.id} data-vraag={v.id}><span className="font-medium text-foreground">{v.vraag}</span><br /><span className="text-muted-foreground">{v.antwoord === null ? "Nog geen antwoord." : `Antwoord: ${v.antwoord}`}</span></li>)}
          </ul>
        )}
        {bewerkbaar && (
          <div className="flex flex-col gap-2">
            <label htmlFor="r-vraagtekst" className="text-sm font-semibold text-foreground">Stel een vraag aan de hovenier</label>
            <Textarea id="r-vraagtekst" value={vraagTekst} onChange={(e) => setVraagTekst(e.target.value)} maxLength={600} placeholder="Bijvoorbeeld: wat is de prijs per m² van de klinkers?" />
            <p className="text-xs text-muted-foreground">De vraag gaat namens ons team; de hovenier krijgt een melding en de aanvraag blijft In behandeling.</p>
            <Button type="button" variant="outline" className="h-11 w-fit" disabled={bezig || vraagTekst.trim().length < 5} onClick={stelVraag}>Vraag versturen</Button>
          </div>
        )}
      </section>
    </div>
  );
}
