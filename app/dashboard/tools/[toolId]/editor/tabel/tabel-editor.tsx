"use client";

import { useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState } from "react";
import { ArrowDown, ArrowUp, ChevronsDownUp, ChevronsUpDown, Columns3, Copy, Download, Eye, EyeOff, FileUp, Plus, Redo2, Search, SlidersHorizontal, Trash2, Undo2, X } from "lucide-react";
import { Button } from "@/app/components/shadcn/button";
import { Input } from "@/app/components/shadcn/input";
import { NativeSelect } from "@/app/components/shadcn/native-select";
import { Checkbox } from "@/app/components/shadcn/checkbox";
import { DropdownMenu as Menu, DropdownMenuCheckboxItem, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/app/components/shadcn/dropdown-menu";
import { ConfirmDialog } from "@/app/components/ui/confirm-dialog";
import type { DropdownMenuItem as MenuItem } from "@/app/components/ui/dropdown-menu";
import { useAutosave, wachtOpAutosaves, type AutosaveStatus } from "../../producten/editor/use-autosave";
import { useEditorRepository } from "../repository";
import { cn } from "@/app/lib/cn";
import { draftBasis, draftVanProduct, type ProductMetRelaties } from "@/app/lib/werkzaamheid";
import { valideerDraft } from "@/app/lib/werkzaamheid-db";
import {
  bouwRijen,
  dupliceerRij,
  extraEenheidOpties,
  heeftFilters,
  KOLOMMEN,
  pasWijzigingenToe,
  remapIds,
  STANDAARD_WEERGAVE,
  verplaatsRij,
  voegRijToe,
  type CelEdit,
  type Kolom,
  type RijRef,
  type TabelRij,
  type TypeFilter,
  type Weergave,
} from "@/app/lib/tabel/model";
import { bulkPas, type BulkOp } from "@/app/lib/tabel/bulk";
import { controleerPlan, exporteerCsv, maakImportPlan, maakPlakPlan, naarTsv, parseTsv, pasImportToe, type ImportPlan, type PlakPlan } from "@/app/lib/tabel/plak";
import { LEGE_UNDO, ongedaan, opnieuw, voegStapToe, zonderProduct, type UndoStand, type UndoStap } from "@/app/lib/tabel/undo";
import { kiesKolommen } from "@/app/lib/tabel/kolom-layout";
import { TabelGrid, celSleutel, type Bewerking, type Cel, type Ongeldig } from "./tabel-grid";
import { BulkDialoog, ImportDialoog, PlakDialoog, type BulkDialoogSoort } from "./tabel-dialogen";

export type TabelOpslagStatus = { status: AutosaveStatus; fout: string | null; ongeldig: boolean; opnieuw: () => void };
export type TabelHandle = { wacht: () => Promise<boolean> };

type Props = {
  toolId: string;
  producten: ProductMetRelaties[];
  setProducten: (lijst: ProductMetRelaties[]) => void;
  markeerBewerkt: (ids: string[]) => void;
  btw: number;
  focusProductId: string | null;
  onFocusProduct: (id: string | null) => void;
  onStatus: (s: TabelOpslagStatus) => void;
  onOpenInEditor: (productId: string) => void;
  onNieuwOnderdeel: () => void;
  onProductVerwijderd: (productId: string) => void;
  previewOpen: boolean;
  onTogglePreview: () => void;
  handleRef: React.Ref<TabelHandle>;
};

const KOLOM_OPSLAG = "kp-tabel-kolommen-v2";
const INKLAP_OPSLAG = "kp-tabel-ingeklapt";
const STANDAARD_KOLOMMEN: Kolom[] = KOLOMMEN.filter((k) => k.standaard).map((k) => k.key);

function leesKolommen(): Kolom[] {
  try {
    const ruw = JSON.parse(localStorage.getItem(KOLOM_OPSLAG) ?? "null");
    if (Array.isArray(ruw)) {
      const ok = KOLOMMEN.map((k) => k.key).filter((k) => ruw.includes(k));
      if (ok.includes("naam")) return ok;
    }
  } catch {
    /* geen opslag beschikbaar */
  }
  return STANDAARD_KOLOMMEN;
}

function leesIngeklapt(toolId: string): ReadonlySet<string> {
  try {
    const ruw = JSON.parse(localStorage.getItem(`${INKLAP_OPSLAG}:${toolId}`) ?? "null");
    if (Array.isArray(ruw)) return new Set(ruw.filter((x): x is string => typeof x === "string"));
  } catch {
    /* geen opslag beschikbaar */
  }
  return new Set(); // standaard alles uitgeklapt
}

const stuur = (a: Kolom[]) => KOLOMMEN.map((k) => k.key).filter((k) => a.includes(k));

export function TabelEditor(props: Props) {
  const { toolId } = props;
  const repo = useEditorRepository();

  // --- Bron van waarheid voor de tabel: de gedeelde productenlijst. Schrijven gaat altijd via setLijst, zodat opeenvolgende
  // wijzigingen (en een lopende opslag) nooit een verouderde lijst lezen.
  const lijst = useRef(props.producten);
  useEffect(() => {
    lijst.current = props.producten;
  }, [props.producten]);
  const { setProducten, markeerBewerkt } = props;
  const setLijst = useCallback(
    (volgende: ProductMetRelaties[]) => {
      lijst.current = volgende;
      setProducten(volgende);
    },
    [setProducten]
  );

  // --- Weergave
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [zoek, setZoek] = useState("");
  const [typeFilter, setTypeFilter] = useState<TypeFilter | null>(null);
  const [zichtbaarFilter, setZichtbaarFilter] = useState<Weergave["zichtbaar"]>("alle");
  const [prijsOntbreekt, setPrijsOntbreekt] = useState(false);
  const [sorteer, setSorteer] = useState<Weergave["sorteer"]>(null);
  const [ingeklapt, setIngeklappt] = useState<ReadonlySet<string>>(() => leesIngeklapt(toolId));
  const setIngeklapt = (f: (s: ReadonlySet<string>) => ReadonlySet<string>) =>
    setIngeklappt((s) => {
      const n = f(s);
      try {
        localStorage.setItem(`${INKLAP_OPSLAG}:${toolId}`, JSON.stringify([...n]));
      } catch {
        /* niet erg */
      }
      return n;
    });
  const [kolommen, setKolommenState] = useState<Kolom[]>(STANDAARD_KOLOMMEN);
  useEffect(() => {
    // Eenmalig na het mounten: de bewaarde kolomkeuze (localStorage bestaat niet tijdens het renderen op de server).
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setKolommenState(leesKolommen());
  }, []);
  const setKolommen = (k: Kolom[]) => {
    const n = stuur(k.includes("naam") ? k : ["naam", ...k]);
    setKolommenState(n);
    try {
      localStorage.setItem(KOLOM_OPSLAG, JSON.stringify(n));
    } catch {
      /* niet erg */
    }
  };

  const weergave: Weergave = useMemo(
    () => ({ ...STANDAARD_WEERGAVE, plat: true, ingeklapt, zoek, onderdeel: props.focusProductId, type: typeFilter, zichtbaar: zichtbaarFilter, prijsOntbreekt, sorteer, btw: `${props.btw}%` }),
    [ingeklapt, zoek, props.focusProductId, typeFilter, zichtbaarFilter, prijsOntbreekt, sorteer, props.btw]
  );
  const rijen = useMemo(() => bouwRijen(props.producten, weergave), [props.producten, weergave]);
  const filtersActief = heeftFilters(weergave);
  // Beschikbare breedte van het tabelvlak: bepaalt welke kolommen passen (zonder horizontaal scrollen) en of we de compacte lijst tonen.
  const sectieRef = useRef<HTMLElement>(null);
  const [breedte, setBreedte] = useState(0);
  useEffect(() => {
    const el = sectieRef.current;
    if (!el) return;
    const meet = () => setBreedte(Math.round(el.clientWidth - 24));
    meet();
    const o = new ResizeObserver(meet);
    o.observe(el);
    return () => o.disconnect();
  }, []);
  const { kolommen: zichtKolommen, kaart } = useMemo(() => kiesKolommen(stuur(kolommen), breedte), [kolommen, breedte]);
  const kleinScherm = breedte > 0 && breedte < 900;
  const aantalRijen = useMemo(() => rijen.filter((r) => r.soort !== "groep").length, [rijen]);

  // --- Selectie en actieve cel
  const [selectie, setSelectie] = useState<ReadonlySet<string>>(new Set());
  const laatsteGeklikt = useRef<number | null>(null);
  const [actief, setActief] = useState<Cel | null>(null);
  const [bewerking, setBewerking] = useState<Bewerking | null>(null);
  const [ongeldig, setOngeldig] = useState<ReadonlyMap<string, Ongeldig>>(new Map());
  const [melding, setMelding] = useState<string | null>(null);
  const [dialoog, setDialoog] = useState<BulkDialoogSoort | null>(null);
  const [teVerwijderen, setTeVerwijderen] = useState<{ refs: RijRef[]; tekst: string } | { onderdeel: string; naam: string } | null>(null);
  const [plakPlan, setPlakPlan] = useState<{ plan: PlakPlan; fouten: { melding: string; tekst: string; kolom: Kolom; rij: string }[] } | null>(null);
  const [importPlan, setImportPlan] = useState<{ plan: ImportPlan; bestand: string } | null>(null);

  const rijIndex = useMemo(() => new Map(rijen.map((r, i) => [r.key, i])), [rijen]);

  // Een selectie die niet meer bestaat (filter, verwijderd) laten we los.
  const bestaandeSelectie = useMemo(() => new Set([...selectie].filter((k) => rijIndex.has(k))), [selectie, rijIndex]);
  const geselecteerdeRijen = useMemo(() => rijen.filter((r) => bestaandeSelectie.has(r.key) && r.ref), [rijen, bestaandeSelectie]);
  const refs = useMemo(() => geselecteerdeRijen.map((r) => r.ref!), [geselecteerdeRijen]);

  // --- Opslaan (één autosave voor alle onderdelen, bulk in één transactie)
  const basis = useRef(new Map<string, string>());
  // Wat we het laatst hebben opgeslagen (inhoud, volgorde en zichtbaarheid), om onnodige opslagen over te slaan.
  const opgeslagenSig = useRef(new Map<string, string>());
  const vuil = useRef(new Set<string>());
  const [versie, setVersie] = useState(0);
  const [ongeldigProduct, setOngeldigProduct] = useState<string | null>(null);
  useEffect(() => {
    // Beginstand: wat de server nu heeft. Alleen voor onderdelen die we nog niet kennen.
    for (const p of props.producten) {
      if (!basis.current.has(p.id)) {
        basis.current.set(p.id, draftBasis(draftVanProduct(p)));
        opgeslagenSig.current.set(p.id, productSig(p));
      }
    }
  }, [props.producten]);

  const autosave = useAutosave(
    versie,
    async () => {
      if (!repo.slaBulkOp) return { ok: false as const, error: "Opslaan werkt hier niet." };
      const items: { productId: string; draft: ReturnType<typeof draftVanProduct>; basis?: string; actief: boolean }[] = [];
      const sigs = new Map<string, string>();
      let slecht: string | null = null;
      for (const id of vuil.current) {
        const p = lijst.current.find((x) => x.id === id);
        if (!p) continue;
        const draft = draftVanProduct(p);
        const sig = productSig(p);
        if (sig === opgeslagenSig.current.get(id)) continue;
        const fout = valideerDraft(draft);
        if (fout) {
          slecht = `${p.naam}: ${fout}`;
          continue;
        }
        items.push({ productId: id, draft, basis: basis.current.get(id), actief: p.actief });
        sigs.set(id, sig);
      }
      setOngeldigProduct(slecht);
      if (items.length === 0) return { ok: true as const };
      const r = await repo.slaBulkOp(items);
      if (!r.ok) return { ok: false as const, error: r.error };
      let volgende = lijst.current;
      for (const [id, res] of Object.entries(r.resultaten)) {
        basis.current.set(id, res.basis);
        const sig = sigs.get(id);
        if (sig) opgeslagenSig.current.set(id, sig);
        volgende = volgende.map((x) => (x.id === id ? remapIds(x, res.ids) : x));
      }
      if (volgende !== lijst.current) setLijst(volgende);
      return { ok: true as const };
    },
    { vertraging: 600 }
  );
  const { status, fout: opslagFout, opnieuw: opnieuwOpslaan, flush } = autosave;
  const statusRef = useRef(status);
  useEffect(() => {
    statusRef.current = status;
  }, [status]);
  useEffect(() => {
    props.onStatus({ status, fout: opslagFout, ongeldig: ongeldigProduct !== null, opnieuw: opnieuwOpslaan });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, opslagFout, ongeldigProduct, opnieuwOpslaan]);

  useImperativeHandle(
    props.handleRef,
    () => ({
      wacht: async () => {
        flush();
        const klaar = await wachtOpAutosaves(12000);
        return klaar && statusRef.current === "klaar";
      },
    }),
    [flush]
  );

  // --- Wijzigingen toepassen (één undo-stap per handeling)
  const [undo, setUndo] = useState<UndoStand>(LEGE_UNDO);
  const paspast = useCallback(
    (nieuw: Map<string, ProductMetRelaties>, label: string) => {
      if (nieuw.size === 0) return false;
      const voor = new Map<string, ProductMetRelaties>();
      const na = new Map<string, ProductMetRelaties>();
      for (const [id, p] of nieuw) {
        const oud = lijst.current.find((x) => x.id === id);
        if (!oud) continue;
        if (draftBasis(draftVanProduct(oud)) === draftBasis(draftVanProduct(p)) && oud.actief === p.actief && sameVolgorde(oud, p)) continue;
        voor.set(id, oud);
        na.set(id, p);
      }
      if (na.size === 0) return false;
      setLijst(lijst.current.map((x) => na.get(x.id) ?? x));
      markeerBewerkt([...na.keys()]);
      for (const id of na.keys()) vuil.current.add(id);
      setUndo((s) => voegStapToe(s, { label, voor, na }));
      setVersie((v) => v + 1);
      return true;
    },
    [markeerBewerkt, setLijst]
  );
  const herstel = useCallback(
    (stap: UndoStap, richting: "voor" | "na") => {
      const doel = richting === "voor" ? stap.voor : stap.na;
      const bestaand = new Set(lijst.current.map((p) => p.id));
      setLijst(lijst.current.map((p) => (bestaand.has(p.id) && doel.has(p.id) ? doel.get(p.id)! : p)));
      markeerBewerkt([...doel.keys()]);
      for (const id of doel.keys()) vuil.current.add(id);
      setOngeldig(new Map());
      setBewerking(null);
      setVersie((v) => v + 1);
    },
    [markeerBewerkt, setLijst]
  );
  const maakOngedaan = useCallback(() => {
    const r = ongedaan(undo);
    if (!r) return;
    setUndo(r.stand);
    herstel(r.stap, "voor");
    setMelding(`Ongedaan gemaakt: ${r.stap.label}`);
  }, [undo, herstel]);
  const maakOpnieuw = useCallback(() => {
    const r = opnieuw(undo);
    if (!r) return;
    setUndo(r.stand);
    herstel(r.stap, "na");
    setMelding(`Opnieuw gedaan: ${r.stap.label}`);
  }, [undo, herstel]);

  // --- Cellen bewerken
  const kolomVan = (c: Cel) => zichtKolommen[c.kolom];
  const rijBijCel = (c: Cel) => rijen[c.rij];

  const pasEditToe = useCallback(
    (rij: TabelRij, kolom: Kolom, tekst: string, label?: string): boolean => {
      const ref = rij.ref!;
      const product = lijst.current.find((p) => p.id === ref.productId);
      if (!product) return false;
      const sleutel = celSleutel(rij.key, kolom);
      const r = pasWijzigingenToe(product, toolId, [{ ref, kolom, tekst }]);
      const u = r.uitkomsten[0];
      if (!u.ok) {
        setOngeldig((m) => new Map(m).set(sleutel, { tekst, melding: u.melding }));
        setMelding(`${KOLOMMEN.find((k) => k.key === kolom)!.label} van “${rij.waarden.naam || "nieuwe rij"}”: ${u.melding}`);
        return false;
      }
      setOngeldig((m) => {
        if (!m.has(sleutel)) return m;
        const n = new Map(m);
        n.delete(sleutel);
        return n;
      });
      setMelding(null);
      paspast(new Map([[product.id, r.product]]), label ?? `${KOLOMMEN.find((k) => k.key === kolom)!.label.toLowerCase()} aangepast`);
      return true;
    },
    [paspast, toolId]
  );

  const startBewerken = (c: Cel, beginTekst?: string) => {
    const rij = rijBijCel(c);
    const k = kolomVan(c);
    if (!rij || !k || !rij.ref || !rij.bewerkbaar.includes(k) || k === "actief") return;
    const huidig = ongeldig.get(celSleutel(rij.key, k))?.tekst ?? rij.waarden[k];
    setBewerking({ rij: rij.key, kolom: k, tekst: beginTekst ?? huidig, nieuw: beginTekst !== undefined });
  };

  const beweeg = useCallback(
    (van: Cel, dr: number, dk: number) => {
      let r = van.rij + dr;
      let k = van.kolom + dk;
      if (k < 0) {
        k = zichtKolommen.length - 1;
        r -= 1;
      }
      if (k >= zichtKolommen.length) {
        k = 0;
        r += 1;
      }
      r = Math.max(0, Math.min(rijen.length - 1, r));
      // Groepskoppen zijn geen cellen: overslaan.
      while (rijen[r]?.soort === "groep" && r + (dr || 1) >= 0 && r + (dr || 1) < rijen.length) r += dr || 1;
      if (rijen[r]?.soort === "groep") return;
      setActief({ rij: r, kolom: k });
    },
    [rijen, zichtKolommen.length]
  );

  const commit = (richting: "omlaag" | "rechts" | "links" | "blijf") => {
    const b = bewerking;
    if (!b) return;
    const rij = rijen.find((r) => r.key === b.rij);
    if (!rij || !rij.ref) {
      setBewerking(null);
      return;
    }
    const huidig = rij.waarden[b.kolom];
    if (b.tekst === huidig && !ongeldig.has(celSleutel(rij.key, b.kolom))) {
      setBewerking(null);
    } else {
      const ok = pasEditToe(rij, b.kolom, b.tekst);
      if (!ok) {
        // Ongeldig: de invoer blijft rood in de cel staan, de cursor blijft waar hij is.
        setBewerking(null);
        return;
      }
      setBewerking(null);
    }
    if (richting === "blijf" || !actief) return;
    if (richting === "omlaag") beweeg(actief, 1, 0);
    else if (richting === "rechts") beweeg(actief, 0, 1);
    else beweeg(actief, 0, -1);
  };

  // --- Rijen toevoegen, dupliceren, verwijderen, verplaatsen
  const productVan = (id: string) => lijst.current.find((p) => p.id === id);

  const voegToe = (productId: string, groep: "materialen" | "extras", na?: string) => {
    const p = productVan(productId);
    if (!p) return;
    const r = voegRijToe(p, toolId, groep, na);
    if ("fout" in r) return setMelding(r.fout);
    paspast(new Map([[p.id, r.product]]), groep === "materialen" ? "materiaal toegevoegd" : "extra optie toegevoegd");
    setIngeklapt((s) => {
      const n = new Set(s);
      n.delete(`p:${productId}`);
      n.delete(`g:${productId}:${groep}`);
      return n;
    });
    // De nieuwe rij krijgt meteen de focus op de naam.
    setNieuweRij({ key: r.ref.soort === "materiaal" ? `m:${productId}:${r.ref.sleutel}` : `e:${productId}:${r.ref.sleutel}` });
  };
  const [nieuweRij, setNieuweRij] = useState<{ key: string } | null>(null);
  const rijenRef = useRef(rijen);
  useEffect(() => {
    rijenRef.current = rijen;
  }, [rijen]);
  useEffect(() => {
    if (!nieuweRij) return;
    // Na de volgende render bestaat de nieuwe rij; dan krijgt de naam meteen de cursor.
    const id = requestAnimationFrame(() => {
      const i = rijenRef.current.findIndex((r) => r.key === nieuweRij.key);
      setNieuweRij(null);
      if (i < 0) return;
      setActief({ rij: i, kolom: 0 });
      setBewerking({ rij: nieuweRij.key, kolom: "naam", tekst: rijenRef.current[i].waarden.naam, nieuw: false });
    });
    return () => cancelAnimationFrame(id);
  }, [nieuweRij]);

  const voegToeAlgemeen = () => {
    const rij = actief ? rijen[actief.rij] : undefined;
    const pid = rij?.productId ?? props.focusProductId ?? props.producten[0]?.id;
    if (!pid) return setMelding("Maak eerst een onderdeel aan.");
    voegToe(pid, rij?.soort === "extra" || rij?.groep === "extras" ? "extras" : "materialen", rij?.ref?.sleutel);
  };

  const voegToeAanOnderdeel = (groep: "materialen" | "extras") => {
    const rij = actief ? rijen[actief.rij] : undefined;
    const pid = rij?.productId ?? props.focusProductId ?? props.producten[0]?.id;
    if (!pid) return setMelding("Maak eerst een onderdeel aan.");
    voegToe(pid, groep);
  };

  const dupliceer = (rij: TabelRij) => {
    if (!rij.ref) return;
    const p = productVan(rij.productId);
    if (!p) return;
    const r = dupliceerRij(p, toolId, rij.ref);
    if ("fout" in r) return setMelding(r.fout);
    paspast(new Map([[p.id, r.product]]), "rij gedupliceerd");
  };

  const verwijderBevestigd = async () => {
    const t = teVerwijderen;
    setTeVerwijderen(null);
    if (!t) return;
    if ("onderdeel" in t) {
      // Een heel onderdeel verwijderen kan niet ongedaan worden gemaakt.
      if (!(await maakStil())) return setMelding("Wacht even: er wordt nog opgeslagen.");
      const r = await repo.verwijderWerkzaamheid(t.onderdeel);
      if (!r.ok) return setMelding("Verwijderen is niet gelukt.");
      setLijst(lijst.current.filter((p) => p.id !== t.onderdeel));
      vuil.current.delete(t.onderdeel);
      setUndo((s) => zonderProduct(s, t.onderdeel));
      props.onProductVerwijderd(t.onderdeel);
      setMelding(`Onderdeel “${t.naam}” is verwijderd.`);
      return;
    }
    const u = bulkPas(lijst.current, toolId, t.refs, { soort: "verwijder" });
    if (u.fouten.length) setMelding(u.fouten[0]);
    if (paspast(u.producten, `${u.rijen} ${u.rijen === 1 ? "rij" : "rijen"} verwijderd`)) {
      setSelectie(new Set());
      setMelding(u.fouten[0] ?? `${u.rijen} ${u.rijen === 1 ? "rij" : "rijen"} verwijderd. Ctrl+Z maakt dit ongedaan.`);
    }
  };
  const maakStil = async () => {
    flush();
    const ok = await wachtOpAutosaves(12000);
    return ok && statusRef.current === "klaar";
  };

  const verplaats = (rij: TabelRij, naarIndex: number) => {
    if (!rij.ref) return;
    const p = productVan(rij.productId);
    if (!p) return;
    const r = verplaatsRij(p, toolId, rij.ref, naarIndex);
    if (r) paspast(new Map([[p.id, r.product]]), "volgorde gewijzigd");
  };

  // --- Bulk
  const voerBulkUit = (op: BulkOp, label: string) => {
    if (refs.length === 0) return;
    const u = bulkPas(lijst.current, toolId, refs, op);
    const gelukt = paspast(u.producten, label);
    setMelding(
      gelukt
        ? `${label}: ${u.rijen} ${u.rijen === 1 ? "rij" : "rijen"} aangepast${u.overgeslagen ? `, ${u.overgeslagen} overgeslagen` : ""}. Ctrl+Z maakt dit ongedaan.`
        : u.fouten[0] ?? "Er is niets aangepast."
    );
    setDialoog(null);
    return gelukt;
  };

  // --- Kopiëren en plakken
  const kopieer = (e?: React.ClipboardEvent) => {
    let matrix: string[][] = [];
    if (geselecteerdeRijen.length > 0) {
      matrix = geselecteerdeRijen.map((r) => zichtKolommen.map((k) => r.waarden[k]));
    } else if (actief) {
      const r = rijen[actief.rij];
      const k = kolomVan(actief);
      if (r && k) matrix = [[r.waarden[k]]];
    }
    if (matrix.length === 0) return;
    const tekst = naarTsv(matrix);
    if (e) {
      e.preventDefault();
      e.clipboardData.setData("text/plain", tekst);
    } else void navigator.clipboard?.writeText(tekst).catch(() => {});
    setMelding(`${matrix.length * (matrix[0]?.length ?? 1) === 1 ? "Cel" : `${matrix.length} rijen`} gekopieerd.`);
  };

  const plak = (e: React.ClipboardEvent) => {
    if (bewerking) return;
    const tekst = e.clipboardData.getData("text/plain");
    if (!tekst || !actief) return;
    e.preventDefault();
    const matrix = parseTsv(tekst);
    const sel = geselecteerdeRijen.length > 1 ? geselecteerdeRijen.map((r) => ({ rij: rijIndex.get(r.key)!, kolom: actief.kolom })) : undefined;
    const plan = maakPlakPlan(rijen, zichtKolommen, actief, matrix, sel);
    const controle = controleerPlan(lijst.current, toolId, plan.edits);
    const fouten = controle.fouten.map((f) => ({ melding: f.melding, tekst: f.tekst, kolom: f.kolom, rij: rijen.find((r) => r.ref && r.ref.productId === f.ref.productId && r.ref.sleutel === f.ref.sleutel && r.ref.soort === f.ref.soort)?.waarden.naam ?? "" }));
    const eenvoudig = !plan.ambigu && fouten.length === 0 && plan.edits.length > 0;
    if (eenvoudig) pasPlakToe(plan.edits);
    else if (plan.edits.length === 0 && plan.cellen > 0) setMelding("Hier kun je niet plakken: deze cellen zijn niet te bewerken.");
    else setPlakPlan({ plan, fouten });
  };

  const pasPlakToe = (edits: CelEdit[]) => {
    const perProduct = new Map<string, CelEdit[]>();
    for (const e of edits) perProduct.set(e.ref.productId, [...(perProduct.get(e.ref.productId) ?? []), e]);
    const nieuw = new Map<string, ProductMetRelaties>();
    let aantal = 0;
    for (const [pid, lijstEdits] of perProduct) {
      const p = productVan(pid);
      if (!p) continue;
      const r = pasWijzigingenToe(p, toolId, lijstEdits);
      aantal += r.uitkomsten.filter((u) => u.ok).length;
      if (r.gewijzigd) nieuw.set(pid, r.product);
    }
    if (paspast(nieuw, `${aantal} ${aantal === 1 ? "cel" : "cellen"} geplakt`)) setMelding(`${aantal} ${aantal === 1 ? "cel" : "cellen"} geplakt. Ctrl+Z maakt dit ongedaan.`);
    setPlakPlan(null);
  };

  // --- Import en export
  const exporteer = () => {
    const csv = exporteerCsv(props.producten, `${props.btw}%`, (p) => bouwRijen([p], { ...STANDAARD_WEERGAVE, btw: `${props.btw}%` }));
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "rekentool-prijzen.csv";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const leesBestand = async (bestand: File) => {
    try {
      const buf = new Uint8Array(await bestand.arrayBuffer());
      if (buf.byteLength > 5 * 1024 * 1024) return setMelding("Dit bestand is te groot (maximaal 5 MB).");
      let matrix: string[][];
      if (buf[0] === 0x50 && buf[1] === 0x4b) {
        const { readSheet } = await import("read-excel-file/universal-single-thread");
        const blad = (await readSheet(buf)) as unknown[][];
        matrix = blad.map((r) => r.map((c) => (c === null || c === undefined ? "" : typeof c === "number" ? String(c).replace(".", ",") : String(c))));
      } else {
        const Papa = (await import("papaparse")).default;
        let t = new TextDecoder("utf-8").decode(buf);
        if (t.charCodeAt(0) === 0xfeff) t = t.slice(1);
        matrix = (Papa.parse<string[]>(t, { skipEmptyLines: "greedy" }).data as string[][]).map((r) => r.map((c) => String(c ?? "")));
      }
      const plan = maakImportPlan(lijst.current, toolId, matrix, (p) => bouwRijen([p], { ...STANDAARD_WEERGAVE, btw: `${props.btw}%` }));
      setImportPlan({ plan, bestand: bestand.name });
    } catch {
      setMelding("Dit bestand kon niet worden gelezen. Gebruik een CSV- of Excel-bestand (.xlsx).");
    }
  };
  const bestandRef = useRef<HTMLInputElement>(null);

  const pasImportDefinitief = () => {
    if (!importPlan) return;
    const nieuw = pasImportToe(lijst.current, toolId, importPlan.plan);
    const n = importPlan.plan.nieuw.length + importPlan.plan.gewijzigd.length;
    if (paspast(nieuw, `import van ${n} ${n === 1 ? "rij" : "rijen"}`)) setMelding(`Import toegepast: ${importPlan.plan.nieuw.length} nieuw, ${importPlan.plan.gewijzigd.length} gewijzigd. Ctrl+Z maakt dit ongedaan.`);
    setImportPlan(null);
  };

  // --- Toetsenbord
  const onToets = (e: React.KeyboardEvent, c: Cel) => {
    if (bewerking) return;
    const rij = rijBijCel(c);
    const k = kolomVan(c);
    const mod = e.ctrlKey || e.metaKey;
    if (mod && (e.key === "z" || e.key === "Z")) {
      e.preventDefault();
      return e.shiftKey ? maakOpnieuw() : maakOngedaan();
    }
    if (mod && (e.key === "y" || e.key === "Y")) {
      e.preventDefault();
      return maakOpnieuw();
    }
    if (mod && (e.key === "c" || e.key === "v")) return; // via clipboard-events
    if (mod && (e.key === "a" || e.key === "A")) {
      e.preventDefault();
      return toggleAlles(true);
    }
    switch (e.key) {
      case "ArrowDown":
        e.preventDefault();
        if (e.altKey && rij?.index !== undefined && rij.ref) return verplaats(rij, rij.index + 1);
        return beweeg(c, 1, 0);
      case "ArrowUp":
        e.preventDefault();
        if (e.altKey && rij?.index !== undefined && rij.ref) return verplaats(rij, rij.index - 1);
        return beweeg(c, -1, 0);
      case "ArrowRight":
        e.preventDefault();
        return beweeg(c, 0, 1);
      case "ArrowLeft":
        e.preventDefault();
        return beweeg(c, 0, -1);
      case "Tab":
        e.preventDefault();
        return beweeg(c, 0, e.shiftKey ? -1 : 1);
      case "Home":
        e.preventDefault();
        return setActief({ rij: e.ctrlKey ? 0 : c.rij, kolom: 0 });
      case "End":
        e.preventDefault();
        return setActief({ rij: e.ctrlKey ? rijen.length - 1 : c.rij, kolom: zichtKolommen.length - 1 });
      case "PageDown":
        e.preventDefault();
        return beweeg(c, 10, 0);
      case "PageUp":
        e.preventDefault();
        return beweeg(c, -10, 0);
      case "Enter":
      case "F2":
        e.preventDefault();
        if (k === "actief" && rij?.ref && rij.bewerkbaar.includes("actief")) return zetActief(rij, !rij.actief);
        if (rij?.soort === "onderdeel" && k === "naam" && e.key === "Enter" && !rij.bewerkbaar.includes("naam")) return inklappen(rij);
        return startBewerken(c);
      case " ":
        e.preventDefault();
        if (k === "actief" && rij?.ref && rij.bewerkbaar.includes("actief")) return zetActief(rij, !rij.actief);
        return rij && toggleSelectie(c.rij, e.shiftKey);
      case "Escape":
        if (selectie.size > 0) setSelectie(new Set());
        return;
      case "Delete":
      case "Backspace":
        if (e.shiftKey || mod) {
          if (refs.length > 0) {
            e.preventDefault();
            setTeVerwijderen({ refs: refs.filter((r) => r.soort !== "onderdeel"), tekst: `${refs.length} rijen` });
          }
          return;
        }
        if (rij?.ref && k && rij.bewerkbaar.includes(k) && (k === "tempo" || k === "vervangt")) {
          e.preventDefault();
          pasEditToe(rij, k, "");
        }
        return;
      default:
        if (e.key.length === 1 && !mod && !e.altKey) {
          if (rij?.ref && k && rij.bewerkbaar.includes(k) && k !== "actief") {
            e.preventDefault();
            startBewerken(c, e.key);
          }
        }
    }
  };

  const zetActief = (rij: TabelRij, aan: boolean) => {
    if (!rij.ref) return;
    pasEditToe(rij, "actief", aan ? "Ja" : "Nee", aan ? "zichtbaar gemaakt" : "verborgen voor klanten");
  };
  const onderdeelSleutels = props.producten.map((p) => `p:${p.id}`);
  const alleIngeklapt = onderdeelSleutels.length > 0 && onderdeelSleutels.every((k) => ingeklapt.has(k));
  const alleInklappen = () => setIngeklapt(() => (alleIngeklapt ? new Set() : new Set(onderdeelSleutels)));
  const inklappen = (rij: TabelRij) =>
    setIngeklapt((s) => {
      const n = new Set(s);
      if (n.has(rij.key)) n.delete(rij.key);
      else n.add(rij.key);
      return n;
    });

  const toggleSelectie = (index: number, shift: boolean) => {
    const rij = rijen[index];
    if (!rij || !rij.ref) return;
    setSelectie((s) => {
      const n = new Set(s);
      if (shift && laatsteGeklikt.current !== null) {
        const [a, b] = [Math.min(laatsteGeklikt.current, index), Math.max(laatsteGeklikt.current, index)];
        const aan = !s.has(rij.key);
        for (let i = a; i <= b; i++) {
          const r = rijen[i];
          if (!r?.ref) continue;
          if (aan) n.add(r.key);
          else n.delete(r.key);
        }
      } else if (n.has(rij.key)) n.delete(rij.key);
      else n.add(rij.key);
      return n;
    });
    laatsteGeklikt.current = index;
  };
  const toggleAlles = (aan?: boolean) => {
    const leaf = rijen.filter((r) => r.ref);
    const alles = leaf.every((r) => selectie.has(r.key));
    setSelectie(aan === false || (aan === undefined && alles) ? new Set() : new Set(leaf.map((r) => r.key)));
  };
  const toggleGroep = (groep: TabelRij) => {
    const kinderen: string[] = [];
    for (let i = (rijIndex.get(groep.key) ?? -1) + 1; i < rijen.length && rijen[i].soort !== "groep" && rijen[i].soort !== "onderdeel"; i++) kinderen.push(rijen[i].key);
    setSelectie((s) => {
      const n = new Set(s);
      const alle = kinderen.every((k) => n.has(k));
      for (const k of kinderen) {
        if (alle) n.delete(k);
        else n.add(k);
      }
      return n;
    });
  };

  const menuVoor = (rij: TabelRij): MenuItem[] => {
    const items: MenuItem[] = [];
    if (rij.soort === "onderdeel") {
      items.push({ label: "Openen in de editor", onSelect: () => props.onOpenInEditor(rij.productId) });
      items.push({ label: "Materiaal toevoegen", onSelect: () => voegToe(rij.productId, "materialen") });
      items.push({ label: "Extra optie toevoegen", onSelect: () => voegToe(rij.productId, "extras") });
      items.push({ label: "Onderdeel verwijderen", destructive: true, onSelect: () => setTeVerwijderen({ onderdeel: rij.productId, naam: rij.waarden.naam }) });
      return items;
    }
    items.push({ label: "Dupliceren", icon: Copy, onSelect: () => dupliceer(rij) });
    if (rij.index !== undefined) {
      items.push({ label: "Omhoog", icon: ArrowUp, disabled: rij.index === 0, onSelect: () => verplaats(rij, rij.index! - 1) });
      items.push({ label: "Omlaag", icon: ArrowDown, onSelect: () => verplaats(rij, rij.index! + 1) });
    }
    items.push({ label: "Verwijderen", icon: Trash2, destructive: true, onSelect: () => rij.ref && setTeVerwijderen({ refs: [rij.ref], tekst: `“${rij.waarden.naam}”` }) });
    return items;
  };

  const onderdeelOpties = props.producten.map((p) => ({ id: p.id, naam: p.naam }));
  const focusNaam = props.focusProductId ? props.producten.find((p) => p.id === props.focusProductId)?.naam : null;
  const kanSleep = !sorteer && !filtersActief;

  return (
    <section ref={sectieRef} aria-label="Tabelweergave" className="flex min-h-0 min-w-0 flex-1 flex-col gap-2 bg-background p-3" onCopy={kopieer} onPaste={plak}>
      <div className="flex flex-wrap items-center gap-1.5" role="toolbar" aria-label="Tabel">
        <div className="relative min-w-[7rem] flex-1 sm:max-w-[16rem]">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <Input value={zoek} onChange={(e) => setZoek(e.target.value)} placeholder="Zoeken op naam" aria-label="Zoeken op naam" className="h-8 pl-8 text-base sm:text-sm" />
        </div>
        {kleinScherm && (
          <Button type="button" variant="outline" size="sm" className="h-8 rounded-full" aria-expanded={filtersOpen} onClick={() => setFiltersOpen((v) => !v)}>
            <SlidersHorizontal aria-hidden="true" />
            {breedte >= 560 ? "Filters" : <span className="sr-only">Filters</span>}
            {filtersActief ? " •" : ""}
          </Button>
        )}
        <div className={cn("flex flex-wrap items-center gap-1.5", kleinScherm && !filtersOpen && "hidden", kleinScherm && "w-full")}>
          <div className="w-34">
            <NativeSelect size="sm" aria-label="Onderdeel" title="Toon één onderdeel" value={props.focusProductId ?? ""} onChange={(e) => props.onFocusProduct(e.target.value || null)} className="rounded-full">
              <option value="">Alle onderdelen</option>
              {onderdeelOpties.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.naam}
                </option>
              ))}
            </NativeSelect>
          </div>
          <div className="w-32">
            <NativeSelect size="sm" aria-label="Type" value={typeFilter ?? ""} onChange={(e) => setTypeFilter((e.target.value || null) as TypeFilter | null)} className="rounded-full">
              <option value="">Alle typen</option>
              <option value="onderdeel">Onderdelen</option>
              <option value="materiaal">Materialen</option>
              <option value="extra">Extra opties</option>
              <option value="toeslag">Toeslagen</option>
            </NativeSelect>
          </div>
          <div className="w-36">
            <NativeSelect size="sm" aria-label="Zichtbaar voor klanten" value={zichtbaarFilter} onChange={(e) => setZichtbaarFilter(e.target.value as Weergave["zichtbaar"])} className="rounded-full">
              <option value="alle">Zichtbaarheid: alle</option>
              <option value="ja">Alleen zichtbaar</option>
              <option value="nee">Alleen verborgen</option>
            </NativeSelect>
          </div>
          <Button type="button" variant={prijsOntbreekt ? "secondary" : "outline"} size="sm" className={cn("h-8 rounded-full", prijsOntbreekt && "border-destructive/50 text-destructive")} aria-pressed={prijsOntbreekt} aria-label="Prijs ontbreekt" onClick={() => setPrijsOntbreekt((v) => !v)}>
            Prijs ontbreekt
          </Button>
          {(filtersActief || sorteer) && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-8"
              onClick={() => {
                setZoek("");
                setTypeFilter(null);
                setZichtbaarFilter("alle");
                setPrijsOntbreekt(false);
                setSorteer(null);
                props.onFocusProduct(null);
              }}
            >
              <X aria-hidden="true" /> Wis filters
            </Button>
          )}
        </div>

        <div className="ml-auto flex items-center gap-1">
          <Button type="button" variant="ghost" size="icon-sm" onClick={maakOngedaan} disabled={undo.undo.length === 0} aria-label="Ongedaan maken (Ctrl+Z)" title="Ongedaan maken (Ctrl+Z)">
            <Undo2 aria-hidden="true" />
          </Button>
          <Button type="button" variant="ghost" size="icon-sm" onClick={maakOpnieuw} disabled={undo.redo.length === 0} aria-label="Opnieuw (Ctrl+Y)" title="Opnieuw (Ctrl+Y)">
            <Redo2 aria-hidden="true" />
          </Button>
          <Button type="button" variant="ghost" size="icon-sm" onClick={alleInklappen} aria-label="Alles in-/uitklappen" title={alleIngeklapt ? "Alles uitklappen" : "Alles inklappen"} disabled={onderdeelSleutels.length === 0}>
            {alleIngeklapt ? <ChevronsUpDown aria-hidden="true" /> : <ChevronsDownUp aria-hidden="true" />}
          </Button>
          <Menu>
            <DropdownMenuTrigger asChild>
              <Button type="button" variant="ghost" size="icon-sm" aria-label="Kolommen" title="Kolommen tonen of verbergen">
                <Columns3 aria-hidden="true" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {KOLOMMEN.map((k) => (
                <DropdownMenuCheckboxItem key={k.key} checked={kolommen.includes(k.key)} disabled={k.key === "naam"} onCheckedChange={(aan) => setKolommen(aan ? [...kolommen, k.key] : kolommen.filter((x) => x !== k.key))} onSelect={(e) => e.preventDefault()}>
                  {k.label}
                  {kolommen.includes(k.key) && !zichtKolommen.includes(k.key) && <span className="ml-2 text-xs text-muted-foreground">(past niet)</span>}
                </DropdownMenuCheckboxItem>
              ))}
            </DropdownMenuContent>
          </Menu>
          <Menu>
            <DropdownMenuTrigger asChild>
              <Button type="button" variant="ghost" size="icon-sm" aria-label="Importeren en exporteren" title="Importeren en exporteren">
                <Download aria-hidden="true" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onSelect={exporteer}>
                <Download className="h-4 w-4" aria-hidden="true" /> Exporteren (CSV)
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => bestandRef.current?.click()}>
                <FileUp className="h-4 w-4" aria-hidden="true" /> Importeren (CSV of Excel)…
              </DropdownMenuItem>
            </DropdownMenuContent>
          </Menu>
          <input
            ref={bestandRef}
            type="file"
            accept=".csv,.xlsx,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
            className="sr-only"
            aria-label="Bestand kiezen om te importeren"
            tabIndex={-1}
            onChange={(e) => {
              const f = e.target.files?.[0];
              e.target.value = "";
              if (f) void leesBestand(f);
            }}
          />
          {!kleinScherm && (
            <Button type="button" variant="ghost" size="sm" className="h-8" onClick={props.onTogglePreview} aria-pressed={props.previewOpen} aria-label="Voorbeeld" title="Voorbeeld van je rekentool naast de tabel">
              {props.previewOpen ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}
              <span className="hidden xl:inline">Voorbeeld</span>
            </Button>
          )}
          <Menu>
            <DropdownMenuTrigger asChild>
              <Button type="button" size="sm" className="h-8">
                <Plus aria-hidden="true" /> Toevoegen
              </Button>
            </DropdownMenuTrigger>
            {/* Na het sluiten geen focus terug naar de knop: de nieuwe rij staat dan al in bewerking en zou meteen worden afgesloten. */}
            <DropdownMenuContent align="end" onCloseAutoFocus={(e) => e.preventDefault()}>
              <DropdownMenuItem onSelect={voegToeAlgemeen}>Rij (onder de gekozen regel)</DropdownMenuItem>
              <DropdownMenuItem onSelect={() => voegToeAanOnderdeel("materialen")}>Materiaal</DropdownMenuItem>
              <DropdownMenuItem onSelect={() => voegToeAanOnderdeel("extras")}>Extra optie</DropdownMenuItem>
              <DropdownMenuItem onSelect={props.onNieuwOnderdeel}>Onderdeel</DropdownMenuItem>
            </DropdownMenuContent>
          </Menu>
        </div>
      </div>

      {focusNaam && (
        <p className="text-sm text-muted-foreground">
          Je ziet alleen <strong className="text-foreground">{focusNaam}</strong>.{" "}
          <button type="button" className="cursor-pointer font-semibold text-primary underline" onClick={() => props.onFocusProduct(null)}>
            Toon alle onderdelen
          </button>
        </p>
      )}

      <div aria-live="polite" role="status" className={cn("min-h-4 text-xs", melding && /niet|kan|ongeldig|Vul|Kies|Geef|Onbekende|Dit /.test(melding) ? "font-medium text-destructive" : "text-muted-foreground")}>
        {ongeldigProduct ? `Niet opgeslagen: ${ongeldigProduct}` : melding ?? `${aantalRijen} ${aantalRijen === 1 ? "regel" : "regels"}${filtersActief ? " (gefilterd)" : ""}`}
      </div>

      <TabelGrid
        rijen={rijen}
        kolommen={zichtKolommen}
        selectie={bestaandeSelectie}
        actief={actief}
        bewerking={bewerking}
        ongeldig={ongeldig}
        sorteer={sorteer}
        kanSleep={kanSleep}
        kaart={kaart}
        extraEenheden={(r) => extraEenheidOpties(productVan(r.productId)?.eenheid ?? "m2").map((o) => o.label)}
        onSorteer={(k) => setSorteer((s) => (s?.kolom !== k ? { kolom: k, richting: "oplopend" } : s.richting === "oplopend" ? { kolom: k, richting: "aflopend" } : null))}
        onActief={(c) => setActief(c)}
        onBewerkTekst={(tekst) => setBewerking((b) => (b ? { ...b, tekst } : b))}
        onCommit={commit}
        onAnnuleer={() => setBewerking(null)}
        onStartBewerken={startBewerken}
        onToggleSelectie={toggleSelectie}
        onToggleAlles={() => toggleAlles()}
        onToggleGroep={toggleGroep}
        onInklappen={inklappen}
        onZetActief={zetActief}
        onKies={(rij, k, tekst) => {
          setBewerking(null);
          pasEditToe(rij, k, tekst);
        }}
        onVoegToe={(r) => voegToe(r.productId, r.groep ?? "materialen")}
        onVerplaats={verplaats}
        onToets={onToets}
        menuVoor={menuVoor}
      />

      {bestaandeSelectie.size > 0 && (
        <div role="region" aria-label="Acties voor geselecteerde rijen" className="flex flex-wrap items-center gap-1.5 rounded-lg border border-border bg-background px-3 py-2 shadow-lg">
          <span className="text-sm font-semibold" aria-live="polite">
            {bestaandeSelectie.size} {bestaandeSelectie.size === 1 ? "rij" : "rijen"} geselecteerd
          </span>
          <Button type="button" size="sm" variant="outline" className="h-8" onClick={() => setDialoog("prijs")}>
            Prijs aanpassen
          </Button>
          <Button type="button" size="sm" variant="outline" className="h-8" onClick={() => setDialoog("eenheid")}>
            Eenheid
          </Button>
          <Button type="button" size="sm" variant="outline" className="h-8" onClick={() => voerBulkUit({ soort: "actief", waarde: true }, "Zichtbaar gemaakt")}>
            <Eye className="h-4 w-4" aria-hidden="true" /> Zichtbaar
          </Button>
          <Button type="button" size="sm" variant="outline" className="h-8" onClick={() => voerBulkUit({ soort: "actief", waarde: false }, "Verborgen voor klanten")}>
            <EyeOff className="h-4 w-4" aria-hidden="true" /> Verbergen
          </Button>
          <Button type="button" size="sm" variant="outline" className="h-8" onClick={() => setDialoog("verplaats")}>
            Verplaatsen naar…
          </Button>
          <Button type="button" size="sm" variant="outline" className="h-8 text-destructive" onClick={() => setTeVerwijderen({ refs: refs.filter((r) => r.soort !== "onderdeel"), tekst: `${refs.filter((r) => r.soort !== "onderdeel").length} rijen` })}>
            <Trash2 className="h-4 w-4" aria-hidden="true" /> Verwijderen
          </Button>
          <Button type="button" size="sm" variant="ghost" className="ml-auto h-8" onClick={() => setSelectie(new Set())}>
            Selectie wissen
          </Button>
        </div>
      )}

      <BulkDialoog
        soort={dialoog}
        onClose={() => setDialoog(null)}
        aantal={bestaandeSelectie.size}
        voorbeeld={geselecteerdeRijen.filter((r) => r.soort === "materiaal" || r.soort === "extra").slice(0, 3).map((r) => ({ naam: r.waarden.naam, prijs: r.waarden.prijs }))}
        onderdelen={onderdeelOpties}
        extraEenheden={extraEenheidOpties("m2").map((o) => o.label)}
        onPrijs={(op, label) => voerBulkUit(op, label)}
        onEenheid={(tekst) => voerBulkUit({ soort: "eenheid", tekst }, "Eenheid aangepast")}
        onVerplaats={(naar) => voerBulkUit({ soort: "verplaats", naarProductId: naar }, "Rijen verplaatst")}
      />
      <PlakDialoog plan={plakPlan} onClose={() => setPlakPlan(null)} onToepassen={() => plakPlan && pasPlakToe(controleerPlan(lijst.current, toolId, plakPlan.plan.edits).goed)} />
      <ImportDialoog data={importPlan} onClose={() => setImportPlan(null)} onToepassen={pasImportDefinitief} />
      <ConfirmDialog
        open={teVerwijderen !== null}
        onClose={() => setTeVerwijderen(null)}
        onConfirm={() => void verwijderBevestigd()}
        title={teVerwijderen && "onderdeel" in teVerwijderen ? "Onderdeel verwijderen?" : "Rijen verwijderen?"}
        description={
          teVerwijderen && "onderdeel" in teVerwijderen
            ? `“${teVerwijderen.naam}” verdwijnt met alle materialen en extra opties uit je rekentool. Dit kun je niet ongedaan maken.`
            : teVerwijderen
              ? `${teVerwijderen.tekst} verdwijnt uit je rekentool. Met Ctrl+Z haal je ze terug zolang je deze pagina open hebt.`
              : ""
        }
      />
    </section>
  );
}

// Inhoud + volgorde + zichtbaarheid van een onderdeel (draftBasis zelf negeert volgorde en zichtbaarheid van het onderdeel).
function productSig(p: ProductMetRelaties): string {
  return `${draftBasis(draftVanProduct(p))}#${p.actief}#${(p.materiaalCategorieen[0]?.materialen ?? []).map((m) => m.id).join(",")}|${p.extraOpties.map((e) => e.id).join(",")}`;
}

// Volgorde-verschil (slepen/omhoog/omlaag) telt als wijziging, ook al is de inhoud gelijk.
function sameVolgorde(a: ProductMetRelaties, b: ProductMetRelaties): boolean {
  const ids = (p: ProductMetRelaties) => [...(p.materiaalCategorieen[0]?.materialen ?? []).map((m) => m.id), "|", ...p.extraOpties.map((e) => e.id)].join(",");
  return ids(a) === ids(b);
}
