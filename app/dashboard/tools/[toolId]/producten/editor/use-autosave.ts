"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export type AutosaveStatus = "klaar" | "wijzigingen" | "opslaan" | "fout";

// Alle hooks die nog niet-opgeslagen werk hebben, zodat de editor ze samen kan laten opslaan
// (bij het verlaten van een veld, bij een schakelaar of keuzelijst, als het tabblad verdwijnt).
const registratie = new Set<() => void>();
export const flushAlleAutosaves = () => registratie.forEach((f) => f());

// Hoeveel opslagen er nu lopen. De tabelmodus wacht hierop voordat hij start of stopt, zodat nooit twee schermen tegelijk hetzelfde onderdeel schrijven.
let lopend = 0;
export async function wachtOpAutosaves(maxMs = 10000): Promise<boolean> {
  flushAlleAutosaves();
  const tot = Date.now() + maxMs;
  await new Promise((r) => setTimeout(r, 30));
  while (lopend > 0) {
    if (Date.now() > tot) return false;
    await new Promise((r) => setTimeout(r, 40));
  }
  return true;
}

// Eigenschappen voor het element om een paneel heen: een veld verlaten of een schakelaar/keuzelijst/keuzerondje
// wijzigen slaat direct op in plaats van na de wachttijd van tekstvelden.
const DIRECT = "INPUT[type=checkbox],INPUT[type=radio],INPUT[type=file],INPUT[type=color],SELECT";
export const autosaveVangnet = {
  onBlurCapture: () => flushAlleAutosaves(),
  onChangeCapture: (e: React.SyntheticEvent) => {
    if ((e.target as Element | null)?.matches?.(DIRECT)) setTimeout(flushAlleAutosaves, 30);
  },
};

// Werk dat bij het sluiten van een paneel nog niet is opgeslagen, wordt op de achtergrond afgemaakt (met een paar
// nieuwe pogingen) en houdt de waarschuwing bij het sluiten van het tabblad aan zolang het niet gelukt is.
let achtergrond = 0;
if (typeof window !== "undefined") {
  window.addEventListener("beforeunload", (e) => {
    if (achtergrond > 0) e.preventDefault();
  });
}
async function bewaarOpAchtergrond(doe: () => Promise<{ ok: boolean }>) {
  achtergrond += 1;
  lopend += 1;
  try {
    for (let poging = 0; poging < 5; poging++) {
      try {
        if ((await doe()).ok) return;
      } catch {
        /* netwerk: opnieuw proberen */
      }
      await new Promise((r) => setTimeout(r, 2000 * (poging + 1)));
    }
  } finally {
    achtergrond -= 1;
    lopend -= 1;
  }
}

const MAX_POGINGEN = 5;
const TIME_OUT_MS = 8000;

// Debounced autosave (standaard ±800 ms) met statusindicator en opnieuw-proberen.
// `waarde` is de volledige formulierstate; `opslaan` krijgt de nieuwste
// waarde en geeft { ok, error } terug. Wijzigingen tijdens het opslaan
// worden na afloop alsnog opgeslagen (nooit twee opslagen tegelijk). Bij
// een fout blijft de wijziging staan en wordt het automatisch opnieuw
// geprobeerd (oplopende wachttijd, ook zodra de verbinding terug is).
export function useAutosave<T>(
  waarde: T,
  opslaan: (waarde: T) => Promise<{ ok: true } | { ok: false; error: string }>,
  { vertraging = 800, uitgeschakeld = false }: { vertraging?: number; uitgeschakeld?: boolean } = {}
) {
  const [status, setStatus] = useState<AutosaveStatus>("klaar");
  const [fout, setFout] = useState<string | null>(null);

  const nieuwste = useRef(waarde);
  const laatstOpgeslagen = useRef(waarde);
  const bezig = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const herhaal = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pogingen = useRef(0);
  const opslaanRef = useRef(opslaan);
  const uitgeschakeldRef = useRef(uitgeschakeld);
  useEffect(() => {
    opslaanRef.current = opslaan;
    uitgeschakeldRef.current = uitgeschakeld;
  });

  const draaiRef = useRef<() => Promise<void>>(async () => {});
  const planHerhaling = useCallback(() => {
    if (herhaal.current) clearTimeout(herhaal.current);
    if (pogingen.current >= MAX_POGINGEN) return;
    pogingen.current += 1;
    herhaal.current = setTimeout(() => void draaiRef.current(), Math.min(30000, 2000 * 2 ** (pogingen.current - 1)));
  }, []);

  const draai = useCallback(async () => {
    if (bezig.current) return;
    if (herhaal.current) clearTimeout(herhaal.current);
    bezig.current = true;
    lopend += 1;
    // Bij een nieuwe poging na een fout blijft de foutmelding staan tot het lukt (geen flikkerende status).
    setStatus((s) => (s === "fout" ? s : "opslaan"));
    try {
      while (nieuwste.current !== laatstOpgeslagen.current) {
        const teSlaan = nieuwste.current;
        // Een verbinding die blijft hangen telt als een fout (anders blijft de status eeuwig op "Opslaan…").
        const resultaat = await Promise.race([
          opslaanRef.current(teSlaan),
          new Promise<never>((_, afwijzen) => setTimeout(() => afwijzen(new Error("time-out")), TIME_OUT_MS)),
        ]);
        if (!resultaat.ok) {
          setFout(resultaat.error);
          setStatus("fout");
          planHerhaling();
          return;
        }
        laatstOpgeslagen.current = teSlaan;
        pogingen.current = 0;
      }
      setFout(null);
      setStatus("klaar");
    } catch {
      setFout("Controleer je internetverbinding of log opnieuw in (in een nieuw tabblad). Je wijzigingen staan nog op dit scherm.");
      setStatus("fout");
      planHerhaling();
    } finally {
      bezig.current = false;
      lopend -= 1;
    }
  }, [planHerhaling]);
  useEffect(() => {
    draaiRef.current = draai;
  }, [draai]);

  useEffect(() => {
    nieuwste.current = waarde;
    if (uitgeschakeld || waarde === laatstOpgeslagen.current) return;
    // Een nieuwe wijziging begint met een schone lei voor het opnieuw proberen.
    pogingen.current = 0;
    setStatus((s) => (s === "opslaan" ? s : "wijzigingen"));
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => void draai(), vertraging);
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, [waarde, vertraging, uitgeschakeld, draai]);

  // Direct opslaan: een veld wordt verlaten, een schakelaar wijzigt, het tabblad verdwijnt.
  const flush = useCallback(() => {
    if (uitgeschakeldRef.current || nieuwste.current === laatstOpgeslagen.current) return;
    if (timer.current) clearTimeout(timer.current);
    void draai();
  }, [draai]);
  useEffect(() => {
    registratie.add(flush);
    const onZichtbaar = () => {
      if (document.visibilityState === "hidden") flush();
    };
    const onOnline = () => {
      if (!uitgeschakeldRef.current && nieuwste.current !== laatstOpgeslagen.current) {
        pogingen.current = 0;
        void draai();
      }
    };
    document.addEventListener("visibilitychange", onZichtbaar);
    window.addEventListener("pagehide", flush);
    window.addEventListener("online", onOnline);
    return () => {
      registratie.delete(flush);
      document.removeEventListener("visibilitychange", onZichtbaar);
      window.removeEventListener("pagehide", flush);
      window.removeEventListener("online", onOnline);
    };
  }, [flush, draai]);

  // Niet-opgeslagen werk: waarschuw bij sluiten/verversen.
  useEffect(() => {
    if (status === "klaar") return;
    const handler = (e: BeforeUnloadEvent) => {
      e.preventDefault();
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [status]);

  // Paneel sluit (bijv. een ander onderdeel geselecteerd) met nog niet
  // opgeslagen werk: sla dat alsnog op in plaats van het te laten vallen.
  useEffect(() => {
    return () => {
      if (herhaal.current) clearTimeout(herhaal.current);
      if (!uitgeschakeldRef.current && nieuwste.current !== laatstOpgeslagen.current && !bezig.current) {
        const teSlaan = nieuwste.current;
        void bewaarOpAchtergrond(() => opslaanRef.current(teSlaan));
      }
    };
  }, []);

  const opnieuw = useCallback(() => {
    pogingen.current = 0;
    void draai();
  }, [draai]);

  // Voor ids die de server na opslaan teruggeeft: markeer de nieuwe waarde als
  // al opgeslagen zodat dat geen nieuwe opslag-ronde start.
  const markeerOpgeslagen = useCallback((w: T) => {
    laatstOpgeslagen.current = w;
    nieuwste.current = w;
  }, []);

  return { status, fout, opnieuw, markeerOpgeslagen, flush };
}

// Autosave voor een gewoon <form> (uncontrolled velden, een bestandsveld of velden die je programmatisch vult): bij elke
// wijziging wordt de volledige inhoud van het formulier opnieuw uitgelezen en opgeslagen. Geef de ref door aan het
// formulier en zet `onChange={form.onChange}` erop.
export function useFormAutosave(
  formRef: React.RefObject<HTMLFormElement | null>,
  opslaan: (data: FormData) => Promise<{ ok: true } | { ok: false; error: string }>,
  { uitgeschakeld = false }: { uitgeschakeld?: boolean } = {}
) {
  const lees = useCallback(() => {
    const f = formRef.current;
    if (!f) return "";
    return JSON.stringify(
      [...new FormData(f).entries()].map(([k, v]) => [k, typeof v === "string" ? v : v.size === 0 ? "" : `bestand:${v.name}:${v.size}:${v.lastModified}`])
    );
  }, [formRef]);
  const [snap, setSnap] = useState("");
  const auto = useAutosave(
    snap,
    async () => {
      const f = formRef.current;
      if (!f) return { ok: true };
      const r = await opslaan(new FormData(f));
      // Een geüpload bestand is nu bewaard: niet bij de volgende opslag opnieuw meesturen.
      if (r.ok) f.querySelectorAll<HTMLInputElement>("input[type=file]").forEach((i) => (i.value = ""));
      return r;
    },
    { uitgeschakeld }
  );
  const { markeerOpgeslagen } = auto;
  // Begintoestand: wat het formulier nu toont is al opgeslagen.
  useEffect(() => {
    const s = lees();
    markeerOpgeslagen(s);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- eenmalig: de DOM-stand van het formulier is pas na het mounten te lezen
    setSnap(s);
  }, [lees, markeerOpgeslagen]);
  // Na elke render opnieuw uitlezen (velden die programmatisch zijn gevuld hebben geen change-event).
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => {
    const s = lees();
    // eslint-disable-next-line react-hooks/set-state-in-effect -- de DOM-stand lezen kan niet tijdens het renderen; zelfde waarde = geen nieuwe render
    setSnap((vorige) => (vorige === s || vorige === "" ? vorige : s));
  });
  const onChange = useCallback(() => setSnap(lees()), [lees]);
  return { ...auto, onChange };
}
