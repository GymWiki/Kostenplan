"use client";

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Copy, Globe, HelpCircle, Monitor, Pencil, Smartphone, Trash2, X } from "lucide-react";
import { TabelEditor, type TabelHandle, type TabelOpslagStatus } from "./tabel/tabel-editor";
import { Badge } from "@/app/components/shadcn/badge";
import { Logo } from "@/app/components/ui/logo";
import { Button } from "@/app/components/shadcn/button";
import { ConfirmDialog } from "@/app/components/ui/confirm-dialog";
import { DropdownMenu } from "@/app/components/ui/dropdown-menu";
import { Input } from "@/app/components/shadcn/input";
import { Overlay } from "@/app/components/ui/overlay";
import { cn } from "@/app/lib/cn";
import { duplicateToolAction } from "@/app/lib/actions/tools";
import { verwijderRekentoolAction } from "@/app/lib/actions/rekentools";
import { STANDAARD_WEERGAVE_CONFIG, WEERGAVE_LABEL, type WeergaveConfig } from "@/app/lib/weergave/config";
import { heeftVanafPrijs, standaardVoorbeeldmaat } from "@/app/lib/weergave/vanaf";
import { WeergaveBlok, WeergaveTip, TegelBlok } from "./paneel-weergave";
import type { ProductMetRelaties } from "@/app/lib/werkzaamheid";
import type { Branding, CostSettings, SubscriptionTier, ToolStatus } from "@/app/generated/prisma/client";
import type { ToolEmbedConfig } from "@/app/lib/tools";
import type { NaarVoorbeeld, VanVoorbeeld } from "@/app/voorbeeld/[toolId]/voorbeeld-client";
import type { Waarschuwing } from "@/app/portaal/[slug]/bewerkbaar";
import { useEditorRepository } from "./repository";
import { OpslaanStatus } from "../producten/editor/opslaan-status";
import { autosaveVangnet, useAutosave, wachtOpAutosaves, type AutosaveStatus } from "../producten/editor/use-autosave";
import { useTarieven } from "../tarieven-context";
import { scrollFocusEnMarkeer, veldDoel } from "./veld-doelen";
import { PaneelAlgemeen } from "./paneel-algemeen";
import { PaneelPrijzen } from "./paneel-prijzen";
import { MENU, PaneelKop, SECTIES, SectieMenu } from "./sectie-nav";
import { PaneelStart } from "./paneel-start";
import { PaneelToevoegen, type AndereRekentool } from "./paneel-toevoegen";
import {
  PaneelAangepast,
  PaneelAanvraag,
  PaneelResultaat,
  PaneelUiterlijk,
  PaneelWebsite,
  type AanvraagStart,
  type ResultaatStart,
} from "./paneel-instellingen";
import { WerkzaamheidPaneel } from "./werkzaamheid-paneel";
import { MobieleEditor } from "./mobiele-editor";
import { KopProvider, MobieleKop } from "@/app/components/mobile/mobiele-kop";
import { PublicatieStatusLabel } from "./publicatie-status";
import { Sheet } from "@/app/components/ui/sheet";
import { WerkgebiedFormulier } from "@/app/components/werkgebied/werkgebied-formulier";
import type { WerkgebiedInstellingen } from "@/app/lib/werkgebied/schema";
import type { PublicatieStatus } from "@/app/lib/actions/publicatie";
import { slaOnboardingOp } from "@/app/lib/actions/onboarding";
import { Rondleiding } from "./rondleiding";

export type EditorProps = {
  toolId: string;
  toolNaam: string;
  toolStatus: ToolStatus;
  isAangepast: boolean;
  products: ProductMetRelaties[];
  branding: Branding;
  tier: SubscriptionTier;
  email: string;
  resultaat: ResultaatStart;
  aanvraag: AanvraagStart;
  // Weergave en plaatsing van de klant-rekentool (ontbreekt in de gast-flow: alles op één pagina).
  weergave?: WeergaveConfig;
  website: {
    toolUrl: string;
    embedCode: string | null;
    iframeCode?: string | null;
    // Basis om de code per plek op de site (varianten) in de editor te bouwen.
    embedOpties?: import("@/app/lib/embed-code").EmbedCodeOpties | null;
    heeftContact?: boolean;
    embedConfig: ToolEmbedConfig;
    magEmbedden: boolean;
    magPubliceren: boolean;
    limiet: number | null;
  };
  anderen: AndereRekentool[];
  magNieuweTool: boolean;
  // Werkgebied en minimum: de instelling van het bedrijf en (als die afwijkt) die van deze rekentool.
  werkgebied?: { bedrijf: WerkgebiedInstellingen; tool: WerkgebiedInstellingen | null };
  startPaneel: string;
  // Zachte onboarding: of de rondleiding vanzelf start (alleen de eerste keer) en welke hints al weggeklikt zijn.
  onboarding?: { rondleiding: boolean; hintsGesloten: string[] };
  // Openen in Uitproberen (link "Probeer je rekentool uit" op het dashboard).
  startModus?: "bewerken" | "uitproberen";
  // Stand van de gepubliceerde kopie voor de embed (alleen bij een echt account).
  publicatie?: PublicatieStatus;
  // Alleen voor de probeer-flow (gast): dezelfde editor, met een
  // account-maken-paneel in plaats van publiceren en embed.
  gast?: { logoMislukt: boolean; opslagMelding: string | null; accountPaneel: React.ReactNode; uiterlijkPaneel: React.ReactNode; bedrijfsnaam: string };
  // Standaard de voorbeeld-route van deze rekentool; de gast-flow en tests
  // geven hier een eigen bron.
  voorbeeldUrl?: string;
};

export type Modus = "bewerken" | "tabel" | "uitproberen";
type Opslag = { status: AutosaveStatus; fout: string | null; ongeldig: boolean; opnieuw: () => void };
const KLAAR: Opslag = { status: "klaar", fout: null, ongeldig: false, opnieuw: () => {} };

const mobielQuery = "(max-width: 767px)";
// Onder deze breedte (in pixels) wordt de voorvertoning verkleind getoond.
const VOORBEELD_MIN_BREEDTE = 900;
// Kleiner dan dit wordt de tekst in de voorvertoning te klein om te lezen.
const VOORBEELD_MIN_SCHAAL = 0.75;
function useIsMobiel() {
  return useSyncExternalStore(
    (cb) => {
      const m = window.matchMedia(mobielQuery);
      m.addEventListener("change", cb);
      return () => m.removeEventListener("change", cb);
    },
    () => window.matchMedia(mobielQuery).matches,
    () => false
  );
}

const PANEEL_TITEL = (p: string, products: ProductMetRelaties[]) => {
  if (p.startsWith("werkzaamheid:")) return products.find((x) => x.id === p.slice(13))?.naam || "Onderdeel";
  return (
    { menu: "Aanpassen", start: "Onderdelen", algemeen: "Algemeen", checklist: "Checklist", prijzen: "Prijzen", uiterlijk: "Uiterlijk", resultaat: "Resultaat", aanvraag: "Aanvraagformulier", weergave: "Weergave", website: "Zet op mijn website", account: "Account maken", toevoegen: "Onderdeel toevoegen", aangepast: "Aangepaste rekentool" } as Record<string, string>
  )[p] ?? "Aanpassen";
};

// De rekentool-editor: de echte klant-rekentool in het midden (iframe, echte
// breakpoints), het bewerkpaneel rechts (desktop) of als bottom sheet
// (mobiel). Alle gegevens komen via props/EditorBron-achtige data binnen en
// alle wijzigingen gaan via losse server actions, zodat dezelfde component
// later in de gast-flow (andere sessie, andere actions) hergebruikt kan worden.
let onthoudenFocusNaamId: string | null = null;

export function RekentoolEditor(props: EditorProps) {
  const { toolId, tier, email, website, anderen, isAangepast } = props;
  // Wat de hovenier in Uiterlijk intikt staat meteen in het voorbeeld, ook voordat het is opgeslagen.
  const [brandingPatch, setBrandingPatch] = useState<Partial<Branding>>({});
  const branding = useMemo(() => ({ ...props.branding, ...brandingPatch }), [props.branding, brandingPatch]);
  const wijzigBranding = useCallback((patch: Partial<Branding>) => setBrandingPatch((p) => ({ ...p, ...patch })), []);
  const router = useRouter();
  const { costSettings: tarieven } = useTarieven();
  const isMobiel = useIsMobiel();

  const [naam, setNaam] = useState(props.toolNaam);
  const [producten, setProducten] = useState(props.products);
  const bewerkt = useRef(new Set<string>());
  // Geen keuze in de URL (?sectie= of ?paneel=): het hoofdmenu.
  const [paneel, setPaneelState] = useState(props.startPaneel === "auto" ? MENU : props.startPaneel);
  const paneelRef = useRef(paneel);
  // Waar "Terug" heen gaat op de pagina van één onderdeel: de lijst als je daar vandaan kwam, anders het hoofdmenu.
  const [terugNaar, setTerugNaar] = useState<"start" | "menu">("menu");
  const gast = props.gast;
  // Een gast begint in Uitproberen: meteen een prijs zien.
  const [modus, setModusState] = useState<Modus>(gast ? "uitproberen" : props.startModus ?? "bewerken");
  // Tabelmodus: handle om op de laatste opslag te wachten, het onderdeel waarop de tabel is gefocust en of het voorbeeld ernaast open is.
  const tabelRef = useRef<TabelHandle>(null);
  const [tabelFocus, setTabelFocus] = useState<string | null>(null);
  const [tabelVoorbeeld, setTabelVoorbeeld] = useState(false);
  const [wisselt, setWisselt] = useState(false);
  // Eerste keer Uitproberen (echt account): onthouden voor de checklist "Probeer je rekentool uit".
  const uitgeprobeerdGemeld = useRef(false);
  // Rondleiding: start vanzelf alleen de eerste keer (nieuwe gebruiker), daarna alleen via "Rondleiding" in het menu.
  const [rondleidingOpen, setRondleidingOpen] = useState(Boolean(props.onboarding?.rondleiding) && !props.gast);
  const [hintsGesloten, setHintsGesloten] = useState<string[]>(props.onboarding?.hintsGesloten ?? []);
  const sluitRondleiding = useCallback((status: "afgerond" | "overgeslagen") => {
    setRondleidingOpen(false);
    void slaOnboardingOp({ soort: "rondleiding", status });
  }, []);
  const setModus = async (m: Modus) => {
    if (m === modus || wisselt || (m === "tabel" && gast)) return;
    if (modus === "tabel" || m === "tabel") {
      setWisselt(true);
      try {
        if (modus === "tabel") {
          // Eerst de tabel laten opslaan: het paneel (of het voorbeeld) begint daarna met de stand uit de database.
          const klaar = await tabelRef.current?.wacht();
          if (klaar === false) {
            setMelding("De tabel is nog niet opgeslagen. Controleer je verbinding of de rode cellen en probeer het opnieuw.");
            return;
          }
          if (m === "bewerken" && tabelFocus) setPaneel(`werkzaamheid:${tabelFocus}`);
        } else {
          // Naar de tabel: openstaande opslagen van het paneel afmaken en de actuele stand ophalen (zo hebben nieuwe rijen hun echte id).
          await wachtOpAutosaves();
          const r = await repo.laadAlleWerkzaamheden?.(toolId);
          if (r?.ok) {
            bewerkt.current = new Set(r.producten.map((x) => x.id));
            setProducten(r.producten);
          } else if (!repo.laadAlleWerkzaamheden) return;
          setTabelFocus(paneelRef.current.startsWith("werkzaamheid:") ? paneelRef.current.slice(13) : null);
        }
        setModusState(m);
      } finally {
        setWisselt(false);
      }
      return;
    }
    setModusState(m);
    if (m === "uitproberen" && !gast && !uitgeprobeerdGemeld.current) {
      uitgeprobeerdGemeld.current = true;
      void slaOnboardingOp({ soort: "uitgeprobeerd" });
    }
  };
  // Een paneel dat bij de editor hoort (bijvoorbeeld "Zet op mijn website") opent altijd in de visuele editor.
  const openPaneel = async (p: string) => {
    if (modus === "tabel") {
      await setModus("bewerken");
      if (modusRef.current === "tabel") return;
    }
    setPaneel(p);
  };
  useEffect(() => {
    if (props.startModus === "uitproberen" && !gast) void slaOnboardingOp({ soort: "uitgeprobeerd" });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const repo = useEditorRepository();
  const [apparaat, setApparaat] = useState<"desktop" | "mobiel">("desktop");
  // De voorvertoning toont de rekentool op de breedte van het vak. Is dat vak smal (tablet, kleine laptop, of een breed paneel ernaast),
  // dan tonen we hem als op een breder scherm en verkleinen we hem, zodat je alle onderdelen in één oogopslag ziet.
  const canvasRef = useRef<HTMLDivElement>(null);
  const [canvasMaat, setCanvasMaat] = useState({ b: 0, h: 0 });
  const voorbeeldSchaal = apparaat === "mobiel" || canvasMaat.b === 0 ? 1 : Math.max(VOORBEELD_MIN_SCHAAL, Math.min(1, canvasMaat.b / VOORBEELD_MIN_BREEDTE));
  useEffect(() => {
    const el = canvasRef.current;
    if (!el) return;
    const waarnemer = new ResizeObserver(([e]) => setCanvasMaat({ b: e.contentRect.width, h: e.contentRect.height }));
    waarnemer.observe(el);
    return () => waarnemer.disconnect();
  }, []);
  const [opslag, setOpslag] = useState<Opslag>(KLAAR);
  const [volgordeBezig, setVolgordeBezig] = useState(false);
  // Telt hoe vaak er een opslag is afgerond, zodat het publicatielabel weet
  // wanneer het de stand moet gaan ophalen.
  const [opgeslagenTeller, setOpgeslagenTeller] = useState(0);
  const vorigeOpslag = useRef(opslag.status);
  useEffect(() => {
    if (vorigeOpslag.current !== "klaar" && opslag.status === "klaar") setOpgeslagenTeller((n) => n + 1);
    vorigeOpslag.current = opslag.status;
  }, [opslag.status]);
  const [melding, setMelding] = useState<string | null>(null);
  const [hernoemOpen, setHernoemOpen] = useState(false);
  const [werkgebiedOpen, setWerkgebiedOpen] = useState(false);
  const [hernoemTekst, setHernoemTekst] = useState("");
  const [hernoemFout, setHernoemFout] = useState<string | null>(null);
  const [verwijderTool, setVerwijderTool] = useState(false);
  const [verwijderProduct, setVerwijderProduct] = useState<string | null>(null);
  const [weggaan, setWeggaan] = useState(false);
  const [bezig, setBezig] = useState(false);
  const [resultaat, setResultaat] = useState(props.resultaat);
  const [aanvraag, setAanvraag] = useState(props.aanvraag);
  const [weergave, setWeergave] = useState<WeergaveConfig>(props.weergave ?? STANDAARD_WEERGAVE_CONFIG);
  // Een net aangemaakt leeg onderdeel: de cursor staat direct in het naamveld. En de verwijzing waarmee de titel van de mobiele
  // sheet de naam in het paneel van het onderdeel wijzigt.
  // Buiten React-state onthouden: de editor kan na het verversen van de serverdata opnieuw gemonteerd worden.
  const [focusNaamId, setFocusNaamIdState] = useState<string | null>(() => onthoudenFocusNaamId);
  const setFocusNaamId = useCallback((id: string | null) => {
    onthoudenFocusNaamId = id;
    setFocusNaamIdState(id);
  }, []);
  const hernoemRef = useRef<((naam: string) => void) | null>(null);
  const naamGefocust = useCallback(() => setFocusNaamId(null), [setFocusNaamId]);
  const weergaveGewijzigd = useRef(false);
  const wijzigWeergave = useCallback((patch: Partial<WeergaveConfig>) => {
    weergaveGewijzigd.current = true;
    setWeergave((w) => ({ ...w, ...patch }));
  }, []);
  const wijzigOnderdeelWeergave = useCallback((id: string, patch: { tegelTekst?: string | null; voorbeeldmaat?: number | null }) => {
    weergaveGewijzigd.current = true;
    setWeergave((w) => {
      const huidig = w.onderdelen[id] ?? { tegelTekst: null, voorbeeldmaat: null };
      const nieuw = { ...huidig, ...patch };
      const rest = Object.fromEntries(Object.entries(w.onderdelen).filter(([k]) => k !== id));
      return { ...w, onderdelen: nieuw.tegelTekst === null && nieuw.voorbeeldmaat === null ? rest : { ...rest, [id]: nieuw } };
    });
  }, []);
  // Eén opslag voor alles wat bij weergave hoort (het blok in Uiterlijk en de tegel per onderdeel).
  const weergaveOpslag = useAutosave(weergave, async (w) => {
    const r = await repo.slaWeergaveOp(toolId, w);
    return r.ok ? { ok: true } : r;
  });
  useEffect(() => {
    if (weergaveGewijzigd.current) setOpslag({ status: weergaveOpslag.status, fout: weergaveOpslag.fout, ongeldig: false, opnieuw: weergaveOpslag.opnieuw });
  }, [weergaveOpslag.status, weergaveOpslag.fout, weergaveOpslag.opnieuw]);

  // Verse serverdata (na router.refresh of een nieuwe werkzaamheid) samenvoegen
  // met wat hier lokaal al is aangepast.
  useEffect(() => {
    setProducten((huidig) => {
      const lokaal = new Map(huidig.map((p) => [p.id, p]));
      const volgorde = huidig.map((p) => p.id);
      const nieuw = props.products.map((p) => (bewerkt.current.has(p.id) ? (lokaal.get(p.id) ?? p) : p));
      const bekend = new Set(props.products.map((p) => p.id));
      const behouden = volgorde.filter((id) => bekend.has(id));
      const toegevoegd = props.products.filter((p) => !volgorde.includes(p.id)).map((p) => p.id);
      return [...behouden, ...toegevoegd].map((id) => nieuw.find((p) => p.id === id)!);
    });
  }, [props.products]);

  // Een recent bezochte pagina kan uit de router-cache komen; haal bij het
  // openen eenmalig verse gegevens op.
  useEffect(() => {
    if (!repo.gast) router.refresh();
  }, [router, repo]);

  // Pagina's die bij een ander paneel dan een sectie horen kennen hun eigen ?paneel=…; de sectie staat als ?sectie=prijzen.
  const urlVan = (p: string) => {
    const url = new URL(window.location.href);
    const sectie = SECTIES.find((x) => x.paneel === p);
    url.searchParams.delete("paneel");
    url.searchParams.delete("sectie");
    if (sectie) url.searchParams.set("sectie", sectie.id);
    else if (p !== MENU) url.searchParams.set("paneel", p);
    return url;
  };
  const setPaneel = useCallback((p: string) => {
    const vorig = paneelRef.current;
    if (p === "account") {
      setModusState("bewerken");
    }
    if ((p.startsWith("werkzaamheid:") || p === "toevoegen") && !(vorig.startsWith("werkzaamheid:") || vorig === "toevoegen")) setTerugNaar(vorig === "start" ? "start" : "menu");
    paneelRef.current = p;
    setPaneelState(p);
    setOpslag(KLAAR);
    // Een andere pagina is een nieuwe stap in de geschiedenis (browser-terug gaat naar de vorige pagina); dezelfde pagina vervangt de stap.
    window.history[p === vorig ? "replaceState" : "pushState"](null, "", urlVan(p));
  }, []);

  // Browser-terug/vooruit: de pagina volgt de URL.
  useEffect(() => {
    function terug() {
      const u = new URL(window.location.href);
      const sectie = SECTIES.find((x) => x.id === u.searchParams.get("sectie"));
      const pn = u.searchParams.get("paneel");
      const p = sectie ? sectie.paneel : pn && (pn.startsWith("werkzaamheid:") || ["uiterlijk", "resultaat", "aanvraag", "website", "toevoegen", "aangepast", "account"].includes(pn)) ? pn : MENU;
      paneelRef.current = p;
      setPaneelState(p);
      setOpslag(KLAAR);
    }
    window.addEventListener("popstate", terug);
    return () => window.removeEventListener("popstate", terug);
  }, []);

  // --- Gegevens voor de rekentool in het midden
  const costSettings: CostSettings = useMemo(() => ({ ...tarieven, ...resultaat }), [tarieven, resultaat]);
  const waarschuwingen = useMemo(() => {
    const w: Record<string, Waarschuwing> = {};
    for (const p of producten) {
      const mats = p.materiaalCategorieen.flatMap((c) => c.materialen.filter((m) => m.actief));
      if (mats.length === 0) w[`werkzaamheid:${p.id}`] = { soort: "blokkade", tekst: `${p.naam} heeft nog geen materiaal. Voeg een materiaal toe of verberg het onderdeel.` };
      else if (mats.some((m) => m.isVoorbeeld)) w[`werkzaamheid:${p.id}`] = { soort: "voorbeeld", tekst: `${p.naam} heeft nog voorbeeldprijzen. Pas ze aan naar wat jij rekent.` };
    }
    return w;
  }, [producten]);

  // --- Berichten met de iframe
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [iframeKlaar, setIframeKlaar] = useState(false);

  const modusRef = useRef(modus);
  useEffect(() => {
    modusRef.current = modus;
  }, [modus]);
  const kiesDoel = useCallback(
    (doel: string) => {
      // In de tabel kiest een klik op een onderdeel in het voorbeeld dat onderdeel in de tabel.
      if (modusRef.current === "tabel") {
        if (doel.startsWith("werkzaamheid:")) setTabelFocus(doel.slice(13));
        return;
      }
      setPaneel(doel === "uiterlijk-tekst" ? "uiterlijk" : doel);
    },
    [setPaneel]
  );

  const verplaats = useCallback(
    (id: string, richting: -1 | 1) => {
      setProducten((lijst) => {
        const i = lijst.findIndex((p) => p.id === id);
        const j = i + richting;
        if (i < 0 || j < 0 || j >= lijst.length) return lijst;
        const kopie = [...lijst];
        [kopie[i], kopie[j]] = [kopie[j], kopie[i]];
        void bewaarVolgorde(kopie.map((p) => p.id));
        return kopie;
      });
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );
  const sleep = useCallback((van: string, naar: string) => {
    setProducten((lijst) => {
      const i = lijst.findIndex((p) => p.id === van);
      const j = lijst.findIndex((p) => p.id === naar);
      if (i < 0 || j < 0 || i === j) return lijst;
      const kopie = [...lijst];
      const [verplaatst] = kopie.splice(i, 1);
      kopie.splice(j, 0, verplaatst);
      void bewaarVolgorde(kopie.map((p) => p.id));
      return kopie;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function bewaarVolgorde(ids: string[]) {
    setVolgordeBezig(true);
    const r = await repo.zetVolgorde(toolId, ids);
    setVolgordeBezig(false);
    if (!r.ok) setMelding("De volgorde opslaan is niet gelukt.");
  }

  // Eén ingang voor "open dit veld": juiste sectie, soepel scrollen, focus en even oplichten (ook als het paneel op een andere sectie stond).
  const stopZoek = useRef<(() => void) | null>(null);
  const openFieldInPanel = useCallback(
    (fieldId: string) => {
      const doel = veldDoel(fieldId);
      if (!doel) return;
      stopZoek.current?.();
      setModusState("bewerken");
      setPaneel(doel.paneel);
      stopZoek.current = scrollFocusEnMarkeer(doel.veld);
    },
    [setPaneel]
  );
  useEffect(() => () => stopZoek.current?.(), []);

  useEffect(() => {
    function ontvang(e: MessageEvent) {
      if (e.origin !== window.location.origin || e.source !== iframeRef.current?.contentWindow) return;
      const m = e.data as VanVoorbeeld;
      if (m.type === "kp:ready") setIframeKlaar(true);
      else if (m.type === "kp:edit") {
        if (modusRef.current !== "tabel") openFieldInPanel(m.veld);
      } else if (m.type === "kp:select") kiesDoel(m.doel);
      else if (modusRef.current === "tabel") return;
      else if (m.type === "kp:verplaats") verplaats(m.doel.replace("werkzaamheid:", ""), m.richting);
      else if (m.type === "kp:sleep") sleep(m.van.replace("werkzaamheid:", ""), m.naar.replace("werkzaamheid:", ""));
      else if (m.type === "kp:toevoegen") setPaneel("toevoegen");
    }
    window.addEventListener("message", ontvang);
    return () => window.removeEventListener("message", ontvang);
  }, [kiesDoel, verplaats, sleep, setPaneel, openFieldInPanel]);

  useEffect(() => {
    if (!iframeKlaar) return;
    const bericht: NaarVoorbeeld = {
      type: "kp:state",
      products: producten,
      branding,
      costSettings,
      modus: modus === "uitproberen" ? "uitproberen" : "bewerken",
      geselecteerd: modus === "bewerken" ? paneel : modus === "tabel" && tabelFocus ? `werkzaamheid:${tabelFocus}` : null,
      waarschuwingen,
      toelichting: resultaat.toelichting.trim() || null,
      ctaTekst: resultaat.ctaTekst.trim() || null,
      vraagTelefoon: aanvraag.vraagTelefoon,
      weergave,
      bedrijfsnaam: gast?.bedrijfsnaam,
    };
    iframeRef.current?.contentWindow?.postMessage(bericht, window.location.origin);
  }, [iframeKlaar, producten, branding, costSettings, modus, paneel, tabelFocus, waarschuwingen, resultaat, aanvraag, weergave, gast?.bedrijfsnaam]);

  const updateProduct = useCallback((p: ProductMetRelaties) => {
    bewerkt.current.add(p.id);
    setProducten((lijst) => lijst.map((x) => (x.id === p.id ? p : x)));
  }, []);

  // --- Acties
  async function hernoem() {
    setBezig(true);
    const r = await repo.hernoemRekentool(toolId, hernoemTekst);
    setBezig(false);
    if (r.ok) {
      setNaam(hernoemTekst.trim());
      setHernoemOpen(false);
    } else setHernoemFout(r.error);
  }

  // Naam wijzigen vanuit de sectie Algemeen: geeft een foutmelding terug (of null als het gelukt is).
  async function hernoemNaar(nieuw: string): Promise<string | null> {
    const r = await repo.hernoemRekentool(toolId, nieuw);
    if (r.ok) {
      setNaam(nieuw.trim());
      return null;
    }
    return r.error;
  }

  async function verwijderRekentool() {
    setBezig(true);
    const r = await verwijderRekentoolAction(toolId);
    if (r.ok) router.push(`/dashboard/tools?verwijderd=${toolId}&naam=${encodeURIComponent(naam)}`);
    else setBezig(false);
  }

  async function verwijderWerkzaamheid() {
    if (!verwijderProduct) return;
    setBezig(true);
    const r = await repo.verwijderWerkzaamheid(verwijderProduct);
    setBezig(false);
    if (r.ok) {
      setProducten((l) => l.filter((p) => p.id !== verwijderProduct));
      setVerwijderProduct(null);
      setPaneel("start");
    } else setMelding("Verwijderen is niet gelukt.");
  }

  async function zetZichtbaar(id: string, aan: boolean) {
    setProducten((l) => l.map((p) => (p.id === id ? { ...p, actief: aan } : p)));
    bewerkt.current.add(id);
    const r = await repo.zetActief(id, aan);
    if (!r.ok) {
      setProducten((l) => l.map((p) => (p.id === id ? { ...p, actief: !aan } : p)));
      setMelding("Wijzigen is niet gelukt.");
    }
  }

  function nieuwToegevoegd(productId: string, opties?: { focusNaam?: boolean }) {
    if (opties?.focusNaam) setFocusNaamId(productId);
    const lokaal = repo.laadProducten?.();
    if (lokaal) setProducten((cur) => [...cur, ...lokaal.filter((p) => !cur.some((c) => c.id === p.id))]);
    // Eerst de URL bijwerken en het paneel laten openen, dan pas verversen: een refresh die samenvalt met de replaceState/pushState van het paneel of de sheet
    // laat Next soms terugvallen op een volledige paginalading (en dan is de cursor in het naamveld weg).
    setPaneel(`werkzaamheid:${productId}`);
    if (!lokaal) setTimeout(() => router.refresh(), 400);
  }

  const menu = gast ? [{ label: "Naam wijzigen", icon: Pencil, onSelect: () => { setHernoemTekst(naam); setHernoemFout(null); setHernoemOpen(true); } }] : [
    {
      label: "Dupliceren",
      icon: Copy,
      disabled: !props.magNieuweTool,
      onSelect: () => {
        const fd = new FormData();
        fd.set("toolId", toolId);
        void duplicateToolAction(fd);
      },
    },
    { label: "Rondleiding", icon: HelpCircle, onSelect: () => setRondleidingOpen(true) },
    { label: "Verwijderen", icon: Trash2, destructive: true, onSelect: () => setVerwijderTool(true) },
  ];
  const checklist = [
    { id: "wz", label: "Minstens één onderdeel", klaar: producten.some((p) => p.actief), paneel: producten.length ? "start" : "toevoegen" },
    { id: "prijzen", label: "Geen voorbeeldprijzen meer", klaar: producten.length > 0 && Object.values(waarschuwingen).every((w) => w.soort !== "voorbeeld"), paneel: "start" },
    { id: "web", label: "Staat op je website", klaar: props.toolStatus === "GEPUBLICEERD", paneel: gast ? "account" : "website" },
    { id: "logo", label: "Logo toevoegen (niet verplicht)", klaar: Boolean(branding.logoUrl), paneel: "uiterlijk", optioneel: true },
  ];

  const openPunten = checklist.filter((c) => !c.optioneel && !c.klaar).length;
  const verplichtKlaar = `${checklist.filter((c) => !c.optioneel && c.klaar).length} van ${checklist.filter((c) => !c.optioneel).length}`;
  const menuStatus: Record<string, string> = { checklist: verplichtKlaar, start: String(producten.length), weergave: WEERGAVE_LABEL[weergave.weergave] };

  // De tegel van een onderdeel (eigen tekst en maat voor de vanaf-prijs): alleen bij tegels en stappen en niet in de gast-flow.
  const tegelBlok = (p: ProductMetRelaties) =>
    gast || weergave.weergave === "lijst" ? null : (
      <TegelBlok
        key={`tegel-${p.id}`}
        naam={p.naam}
        eenheid={p.eenheid === "m1" ? "m" : p.eenheid === "m2" ? "m²" : p.eenheid === "m3" ? "m³" : p.eenheid}
        heeftVanaf={heeftVanafPrijs({ sjabloon: p.sjabloon })}
        waarde={weergave.onderdelen[p.id] ?? { tegelTekst: null, voorbeeldmaat: null }}
        onChange={(patch) => wijzigOnderdeelWeergave(p.id, patch)}
        standaardMaat={standaardVoorbeeldmaat(p.eenheid)}
      />
    );

  const openWeergave = () => {
    if (weergave.tip) wijzigWeergave({ tip: false });
    setModus("bewerken");
    setPaneel("weergave");
  };
  // Gratis: klanten zien de prijs, maar kunnen geen aanvraag versturen. Dat moet de hovenier hier lezen, niet pas bij Abonnement.
  const gratisNode =
    !gast && tier === "GRATIS" ? (
      <div role="note" className="rounded-xl border border-warning bg-warning/10 p-3 text-sm text-foreground">
        <p className="font-semibold">Aanvragen ontvangen kan vanaf Plus</p>
        <p className="mt-1">
          Met Gratis zien je klanten de prijs, maar ze kunnen geen aanvraag naar je sturen. Ze krijgen dan je telefoonnummer en e-mailadres te zien.{" "}
          <a href="/dashboard/abonnement" className="font-semibold underline">Kies een abonnement</a>
        </p>
      </div>
    ) : null;
  const tipNode = weergave.tip ? <WeergaveTip onKies={openWeergave} onSluit={() => wijzigWeergave({ tip: false })} /> : null;

  const geselecteerdProduct = paneel.startsWith("werkzaamheid:") ? producten.find((p) => p.id === paneel.slice(13)) : undefined;

  const eigenKop = paneel.startsWith("werkzaamheid:") || paneel === "toevoegen";
  const kopNode =
    paneel === MENU ? null : eigenKop ? (
      <button
        type="button"
        onClick={() => setPaneel(terugNaar === "start" ? "start" : MENU)}
        className="inline-flex min-h-11 w-fit cursor-pointer items-center gap-1 text-sm font-semibold text-foreground hover:underline"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" /> {terugNaar === "start" ? "Terug naar onderdelen" : "Terug"}
      </button>
    ) : (
      <PaneelKop titel={PANEEL_TITEL(paneel, producten)} onTerug={() => setPaneel(MENU)} />
    );

  const paneelInhoud = (
    <div key={paneel} className="flex flex-col gap-4" {...autosaveVangnet}>
      {paneel === MENU && (
        <>
          <p className="text-sm text-muted-foreground">Klik op een onderdeel van je rekentool of kies hieronder wat je wilt aanpassen.</p>
          {gratisNode}
          {tipNode}
          <SectieMenu onKies={setPaneel} status={menuStatus} open={openPunten} />
        </>
      )}
      {kopNode}
      {paneel === "start" && isAangepast && (
        <button
          type="button"
          onClick={() => setPaneel("aangepast")}
          className="flex min-h-11 w-full cursor-pointer items-center justify-between gap-2 rounded-lg border border-example bg-example/15 px-3 py-2 text-left text-sm font-semibold text-foreground"
        >
          Deze rekentool is op maat gebouwd (Aangepast)
          <span className="underline">Bekijken</span>
        </button>
      )}
      {paneel === "checklist" && gratisNode}
      {paneel === "checklist" && tipNode}
      {(paneel === "start" || paneel === "checklist") && (
        <PaneelStart
          toon={paneel === "checklist" ? "checklist" : "onderdelen"}
          werkzaamheden={producten.map((p) => ({ id: p.id, naam: p.naam, actief: p.actief, heeftVoorbeeld: waarschuwingen[`werkzaamheid:${p.id}`]?.soort === "voorbeeld" }))}
          checklist={checklist}
          onKies={(id) => setPaneel(`werkzaamheid:${id}`)}
          onVerplaats={verplaats}
          onZichtbaar={zetZichtbaar}
          onToevoegen={() => setPaneel("toevoegen")}
          onChecklistKlik={(p) => setPaneel(p)}
          hintGesloten={gast ? true : hintsGesloten.includes("eerste-onderdeel")}
          onSluitHint={() => {
            setHintsGesloten((l) => [...l, "eerste-onderdeel"]);
            void slaOnboardingOp({ soort: "hint", id: "eerste-onderdeel" });
          }}
        />
      )}
      {geselecteerdProduct && (
        <WerkzaamheidPaneel
          key={geselecteerdProduct.id}
          toolId={toolId}
          product={geselecteerdProduct}
          onPreview={updateProduct}
          onStatus={setOpslag}
          onVerwijder={() => setVerwijderProduct(geselecteerdProduct.id)}
          onGekopieerd={nieuwToegevoegd}
          extra={tegelBlok(geselecteerdProduct)}
          focusNaam={focusNaamId === geselecteerdProduct.id}
          onNaamGefocust={naamGefocust}
          hernoemRef={hernoemRef}
        />
      )}
      {paneel.startsWith("werkzaamheid:") && !geselecteerdProduct && <p role="status" className="text-sm text-muted-foreground">Dit onderdeel is niet gevonden. Mogelijk is het verwijderd; kies hierboven &ldquo;Terug&rdquo;.</p>}
      {paneel === "toevoegen" && (
        <PaneelToevoegen
          toolId={toolId}
          stapEenheid={tarieven.arbeidStapEenheid}
          anderen={anderen}
          bestaandeNamen={producten.map((p) => p.naam)}
          onToegevoegd={nieuwToegevoegd}
        />
      )}
      {paneel === "uiterlijk" && (gast ? gast.uiterlijkPaneel : <PaneelUiterlijk toolId={toolId} branding={branding} tier={tier} email={email} onStatus={setOpslag} onWijzig={wijzigBranding} introTitel={weergave.introTitel} onIntroTitel={(introTitel) => wijzigWeergave({ introTitel })} />)}
      {paneel === "weergave" && (
        <div className="flex flex-col gap-4">
          <div>
            <h2 className="text-lg font-bold text-foreground">Weergave voor je klant</h2>
            <p className="text-sm text-muted-foreground">Hoe je klant kiest wat hij nodig heeft{gast ? "" : " en waar de rekentool staat"}.</p>
          </div>
          <WeergaveBlok waarde={weergave} onChange={wijzigWeergave} metPlaatsing={!gast} deel="weergave" />
        </div>
      )}
      {paneel === "algemeen" && (
        <PaneelAlgemeen naam={naam} onHernoem={hernoemNaar} onStatus={setOpslag} heeftWerkgebied={!gast && Boolean(props.werkgebied)} onWerkgebied={() => setWerkgebiedOpen(true)} />
      )}
      {paneel === "prijzen" && <PaneelPrijzen toolId={toolId} waarde={weergave} onChange={wijzigWeergave} gast={Boolean(gast)} />}
      {paneel === "resultaat" && !gast && <PaneelResultaat toolId={toolId} start={resultaat} onStatus={setOpslag} onWijzig={setResultaat} />}
      {paneel === "aanvraag" && !gast && <PaneelAanvraag toolId={toolId} start={aanvraag} onStatus={setOpslag} onWijzig={setAanvraag} />}
      {gast && (paneel === "resultaat" || paneel === "aanvraag") && (
        <div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4">
          <h2 className="text-lg font-bold text-foreground">{paneel === "resultaat" ? "Resultaat" : "Aanvraagformulier"}</h2>
          <p className="text-sm text-muted-foreground">Maak een gratis account om dit te gebruiken.</p>
          <Button type="button" className="h-11 w-fit" onClick={() => setPaneel("account")}>
            Account maken
          </Button>
        </div>
      )}
      {paneel === "account" && gast && gast.accountPaneel}
      {paneel === "website" && !gast && (
        <PaneelWebsite
          onStatus={setOpslag}
          toolId={toolId}
          toolNaam={naam}
          status={props.toolStatus}
          toolUrl={website.toolUrl}
          embedCode={website.embedCode}
          iframeCode={website.iframeCode ?? null}
          embedOpties={website.embedOpties ?? null}
          weergave={weergave}
          producten={producten.filter((p) => p.actief).map((p) => ({ id: p.id, naam: p.naam }))}
          heeftContact={website.heeftContact ?? false}
          embedConfig={website.embedConfig}
          magEmbedden={website.magEmbedden}
          magPubliceren={website.magPubliceren}
          limiet={website.limiet}
        />
      )}
      {paneel === "aangepast" && <PaneelAangepast toolId={toolId} onOmgezet={() => window.location.assign(`/dashboard/tools/${toolId}`)} />}
    </div>
  );

  const zetTabelStatus = useCallback((s: TabelOpslagStatus) => setOpslag({ status: s.status, fout: s.fout, ongeldig: s.ongeldig, opnieuw: s.opnieuw }), [setOpslag]);
  const nietOpgeslagen = opslag.status === "fout" || opslag.ongeldig;

  // Terug (mobiel): eerst openstaande wijzigingen laten opslaan (het paneel
  // slaat bij sluiten nog niet-opgeslagen werk zelf op), dan de sheet sluiten
  // en teruggaan. Lukt opslaan niet, dan eerst de waarschuwing.
  async function gaTerug(href: string) {
    if (nietOpgeslagen) {
      setWeggaan(true);
      return;
    }
    if (paneel !== MENU) {
      setPaneel(MENU);
      await new Promise((r) => setTimeout(r, 350));
    }
    router.push(href);
  }

  const dialogen = (
    <>
      {props.werkgebied && (
        <Sheet key={werkgebiedOpen ? "open" : "dicht"} open={werkgebiedOpen} onClose={() => setWerkgebiedOpen(false)} title="Werkgebied en minimum" description={`Voor ${naam}. Neem de instelling van je bedrijf over of stel hier iets anders in.`} className="sm:max-w-3xl">
          <WerkgebiedFormulier
            bereik={{ soort: "tool", toolId, overnemen: props.werkgebied.tool === null }}
            start={props.werkgebied.tool ?? props.werkgebied.bedrijf}
            bedrijfInstellingen={props.werkgebied.bedrijf}
            eigen={props.werkgebied.tool !== null}
            onOpgeslagen={() => {
              setWerkgebiedOpen(false);
              // Het voorbeeld toont de rekentool met de nieuwe instelling.
              try {
                iframeRef.current?.contentWindow?.location.reload();
              } catch {
                /* voorbeeld nog niet geladen */
              }
              router.refresh();
            }}
          />
        </Sheet>
      )}
      <Overlay open={hernoemOpen} onClose={() => setHernoemOpen(false)} ariaLabelledBy="hernoem-titel" className="flex items-center justify-center p-4">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void hernoem();
          }}
          className="relative flex w-full max-w-sm flex-col gap-3 rounded-xl border border-border bg-card p-5 shadow-lg"
        >
          <h2 id="hernoem-titel" className="text-lg font-bold text-foreground">
            Naam wijzigen
          </h2>
          <label htmlFor="hernoem-naam" className="text-sm font-semibold text-foreground">
            Naam van je rekentool
          </label>
          <Input id="hernoem-naam" value={hernoemTekst} maxLength={80} onChange={(e) => setHernoemTekst(e.target.value)} aria-invalid={hernoemFout ? true : undefined} />
          {hernoemFout && (
            <p role="alert" className="text-sm font-medium text-destructive">
              {hernoemFout}
            </p>
          )}
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" className="h-11" onClick={() => setHernoemOpen(false)}>
              Annuleren
            </Button>
            <Button type="submit" className="h-11" disabled={bezig}>
              Opslaan
            </Button>
          </div>
        </form>
      </Overlay>
      <ConfirmDialog
        open={verwijderTool}
        onClose={() => setVerwijderTool(false)}
        onConfirm={() => void verwijderRekentool()}
        pending={bezig}
        title={`“${naam}” verwijderen?`}
        description="De link en de code op je website werken daarna niet meer. Je aanvragen blijven bewaard. Je kunt dit direct ongedaan maken."
      />
      <ConfirmDialog
        open={verwijderProduct !== null}
        onClose={() => setVerwijderProduct(null)}
        onConfirm={() => void verwijderWerkzaamheid()}
        pending={bezig}
        title="Onderdeel verwijderen?"
        description="Het onderdeel verdwijnt uit je rekentool. Dit kun je niet ongedaan maken."
      />
      <ConfirmDialog
        open={weggaan}
        onClose={() => setWeggaan(false)}
        onConfirm={() => router.push("/dashboard/tools")}
        title="Niet alles is opgeslagen"
        description={opslag.fout ? `Opslaan is niet gelukt: ${opslag.fout}` : "Een paar velden zijn nog niet goed ingevuld, daardoor zijn je laatste wijzigingen niet opgeslagen."}
        confirmLabel="Toch weggaan"
        cancelLabel="Blijven"
      />
    </>
  );

  const statusBlok = (
    <>
      <OpslaanStatus
        status={volgordeBezig && opslag.status === "klaar" ? "opslaan" : opslag.status}
        ongeldig={opslag.ongeldig}
        fout={opslag.fout}
        onOpnieuw={opslag.opnieuw}
      />
      {props.publicatie && <PublicatieStatusLabel toolId={toolId} begin={props.publicatie} opgeslagenTeller={opgeslagenTeller} />}
    </>
  );

  const tabelNode = modus === "tabel" ? (
          <TabelEditor
            toolId={toolId}
            producten={producten}
            setProducten={setProducten}
            markeerBewerkt={(ids) => ids.forEach((id) => bewerkt.current.add(id))}
            btw={tarieven.btwPercentage ?? 21}
            focusProductId={tabelFocus}
            onFocusProduct={setTabelFocus}
            onStatus={zetTabelStatus}
            onOpenInEditor={(id) => {
              setTabelFocus(id);
              void setModus("bewerken");
            }}
            onNieuwOnderdeel={() => {
              void setModus("bewerken").then(() => setPaneel("toevoegen"));
            }}
            onProductVerwijderd={(id) => setTabelFocus((f) => (f === id ? null : f))}
            previewOpen={tabelVoorbeeld}
            onTogglePreview={() => setTabelVoorbeeld((v) => !v)}
            handleRef={tabelRef}
          />
  ) : null;

  // Mobiel (< 768 px, echt account): eigen, rustige weergave. De desktop- en
  // gast-weergave hieronder blijven ongewijzigd.
  if (isMobiel) {
    const terugHref = gast ? "/" : "/dashboard/tools";
    const mobiel = (
      <>
        <MobieleEditor
          naam={naam}
          isAangepast={isAangepast}
          producten={producten}
          waarschuwingen={waarschuwingen}
          modus={modus}
          setModus={setModus}
          tabel={tabelNode}
          paneel={paneel}
          setPaneel={setPaneel}
          kopNode={kopNode}
          paneelInhoud={paneelInhoud}
          statusNode={statusBlok}
          zetZichtbaar={(id, aan) => void zetZichtbaar(id, aan)}
          verplaats={verplaats}
          menu={menu}
          gast={Boolean(gast)}
          onTerug={() => void gaTerug(terugHref)}
          onHernoem={(n) => hernoemRef.current?.(n)}
          focusNaamId={focusNaamId}
          onNaamGefocust={naamGefocust}
          meldingNode={
            <>
              {gast && (
                <p role="status" className="rounded-lg bg-accent px-3 py-2 text-sm text-foreground">
                  Je voorbeeld staat alleen in deze browser. Maak een gratis account om hem te bewaren.
                </p>
              )}
              {gast?.opslagMelding && (
                <p role="status" className="rounded-lg bg-example/15 px-3 py-2 text-sm text-foreground">
                  {gast.opslagMelding}
                </p>
              )}
              {gast?.logoMislukt && (
                <p className="rounded-lg bg-example/15 px-3 py-2 text-sm text-foreground">
                  We konden je logo niet ophalen.{" "}
                  <button type="button" onClick={() => setPaneel("uiterlijk")} className="min-h-11 font-semibold underline">
                    Logo toevoegen
                  </button>
                </p>
              )}
              {melding && (
                <p role="alert" className="flex items-center justify-between gap-2 rounded-lg bg-destructive/10 px-3 py-2 text-sm font-medium text-destructive">
                  {melding}
                  <button type="button" aria-label="Melding sluiten" onClick={() => setMelding(null)} className="flex h-11 w-11 cursor-pointer items-center justify-center">
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                </p>
              )}
            </>
          }
          voorbeeld={<iframe ref={iframeRef} title={`Voorbeeld van ${naam}`} src={props.voorbeeldUrl ?? `/voorbeeld/${toolId}`} className="h-full w-full border-0 bg-white" />}
          renderWerkzaamheid={(product, mob) => (
            <WerkzaamheidPaneel
              key={`${product.id}-${mob}`}
              toolId={toolId}
              product={product}
              onPreview={updateProduct}
              onStatus={setOpslag}
              onVerwijder={() => setVerwijderProduct(product.id)}
              onGekopieerd={nieuwToegevoegd}
              mobiel={mob}
              onKlaar={() => setPaneel(terugNaar === "start" ? "start" : MENU)}
              extra={tegelBlok(product)}
              hernoemRef={hernoemRef}
            />
          )}
        />
        {dialogen}
        <Rondleiding open={rondleidingOpen} onKlaar={sluitRondleiding} />
      </>
    );
    // Ingelogd levert het dashboard-layout de kop; de gast heeft er zelf één.
    return gast ? (
      <KopProvider>
        <MobieleKop />
        <div className="px-4 pb-24 pt-4">{mobiel}</div>
      </KopProvider>
    ) : (
      mobiel
    );
  }


  return (
    <div data-editor-root className={cn("flex min-h-0 flex-col", gast ? "h-dvh" : "min-h-0 flex-1")}>
      {gast && (
        <div role="status" className="flex shrink-0 flex-wrap items-center justify-between gap-x-4 gap-y-2 bg-accent px-4 py-2 text-sm text-foreground">
          <p className="min-w-0 flex-1">
            Je voorbeeld staat alleen in deze browser en verdwijnt als je je browsergegevens wist. Maak een gratis account om hem te bewaren.
          </p>
          <Button type="button" className="h-11 shrink-0" onClick={() => setPaneel("account")}>
            Account maken
          </Button>
        </div>
      )}
      {gast?.opslagMelding && (
        <p role="status" className="shrink-0 bg-example/15 px-4 py-2 text-sm text-foreground">
          {gast.opslagMelding}
        </p>
      )}
      {gast?.logoMislukt && (
        <p className="shrink-0 bg-example/15 px-4 py-2 text-sm text-foreground">
          We konden je logo niet ophalen. Je kunt het zelf toevoegen:{" "}
          <button type="button" onClick={() => setPaneel("uiterlijk")} className="font-semibold underline">
            Logo toevoegen
          </button>
        </p>
      )}
      {/* Bovenbalk */}
      <header
        className="flex h-14 shrink-0 items-center gap-2 border-b border-border bg-card px-2 sm:gap-3 sm:px-4"
      >
        <Link
          href={gast ? "/" : "/dashboard/tools"}
          onClick={(e) => {
            if (nietOpgeslagen) {
              e.preventDefault();
              setWeggaan(true);
            }
          }}
          className="flex h-11 shrink-0 items-center gap-1 rounded-md px-2 text-sm font-semibold text-foreground hover:bg-secondary"
          aria-label={gast ? "Naar de homepage van Kostenplan" : "Terug naar Rekentools"}
        >
          {gast ? <Logo className="h-7 w-7 rounded-md p-1" /> : <ArrowLeft className="h-4 w-4" aria-hidden="true" />}
          <span className="hidden sm:inline">{gast ? "Kostenplan" : "Rekentools"}</span>
        </Link>
        <h1 className="min-w-0 truncate text-base font-bold text-foreground sm:max-w-[16rem]">{naam}</h1>
        <Badge variant={props.toolStatus === "GEPUBLICEERD" ? "success" : "secondary"} className={cn("hidden shrink-0", !gast && "sm:inline-flex")}>
          {props.toolStatus === "GEPUBLICEERD" ? "Live" : props.toolStatus === "GEPAUZEERD" ? "Gepauzeerd" : "Concept"}
        </Badge>
        <div aria-live="polite" className="ml-auto min-w-0 shrink-0 text-xs sm:ml-0 sm:shrink sm:flex-1 sm:overflow-hidden sm:whitespace-nowrap sm:text-sm">
          <OpslaanStatus
            status={volgordeBezig && opslag.status === "klaar" ? "opslaan" : opslag.status}
            ongeldig={opslag.ongeldig}
            fout={opslag.fout}
            onOpnieuw={opslag.opnieuw}
          />
          {props.publicatie && (
            <PublicatieStatusLabel toolId={toolId} begin={props.publicatie} opgeslagenTeller={opgeslagenTeller} />
          )}
        </div>

        <div role="group" aria-label={gast ? "Bewerken of uitproberen" : "Bewerken, tabel of uitproberen"} data-tour="modus" className="hidden shrink-0 rounded-lg border border-border p-0.5 md:flex">
          {((gast ? ["bewerken", "uitproberen"] : ["bewerken", "tabel", "uitproberen"]) as Modus[]).map((m) => (
            <button
              key={m}
              type="button"
              aria-pressed={modus === m}
              disabled={wisselt}
              onClick={() => void setModus(m)}
              className={cn(
                "h-11 cursor-pointer rounded-md px-3 text-sm font-semibold",
                modus === m ? "bg-primary text-primary-foreground" : "text-foreground hover:bg-secondary"
              )}
            >
              {m === "bewerken" ? "Bewerken" : m === "tabel" ? "Tabel" : "Uitproberen"}
            </button>
          ))}
        </div>
        <div role="group" aria-label="Schermgrootte" className="hidden shrink-0 rounded-lg border border-border p-0.5 lg:flex">
          {([["desktop", Monitor, "Computer"], ["mobiel", Smartphone, "Telefoon"]] as const).map(([k, Icoon, label]) => (
            <button
              key={k}
              type="button"
              aria-pressed={apparaat === k}
              aria-label={label}
              onClick={() => setApparaat(k)}
              className={cn("flex h-11 w-11 cursor-pointer items-center justify-center rounded-md", apparaat === k ? "bg-secondary text-foreground" : "text-muted-foreground hover:bg-secondary")}
            >
              <Icoon className="h-4 w-4" aria-hidden="true" />
            </button>
          ))}
        </div>
        <DropdownMenu ariaLabel="Meer acties voor deze rekentool" items={menu} className="h-11 w-11" />
        <Button type="button" data-tour="website" className="hidden h-11 shrink-0 md:inline-flex" onClick={() => void openPaneel(gast ? "account" : "website")}>
          <Globe className="h-4 w-4" aria-hidden="true" /> Zet op mijn website
        </Button>
        {gast && (
          <Link href="/login" className="hidden h-11 shrink-0 items-center rounded-md px-3 text-sm font-semibold text-foreground hover:bg-secondary xl:inline-flex">
            Inloggen
          </Link>
        )}
      </header>

      {melding && (
        <p role="alert" className="flex items-center justify-between gap-2 bg-destructive/10 px-4 py-2 text-sm font-medium text-destructive">
          {melding}
          <button type="button" aria-label="Melding sluiten" onClick={() => setMelding(null)} className="flex h-9 w-9 cursor-pointer items-center justify-center">
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </p>
      )}

      <div className="relative flex min-h-0 flex-1">
        {tabelNode}
        {/* Canvas */}
        <div
          ref={canvasRef}
          data-tour="canvas"
          className={cn(
            "relative min-w-0 overflow-hidden bg-muted",
            modus === "tabel" ? (tabelVoorbeeld ? "absolute inset-y-0 right-0 z-30 w-[min(420px,90%)] border-l border-border shadow-2xl" : "hidden") : "flex-1",
            apparaat === "mobiel" && modus !== "tabel" && "flex justify-center p-4"
          )}
        >
          <iframe
            ref={iframeRef}
            title={`Voorbeeld van ${naam}`}
            src={props.voorbeeldUrl ?? `/voorbeeld/${toolId}`}
            style={
              voorbeeldSchaal < 1
                ? { width: canvasMaat.b / voorbeeldSchaal, height: canvasMaat.h / voorbeeldSchaal, transform: `scale(${voorbeeldSchaal})`, transformOrigin: "top left" }
                : undefined
            }
            className={cn(
              "border-0 bg-white",
              voorbeeldSchaal < 1 ? "max-w-none" : "h-full",
              apparaat === "mobiel" ? "w-[390px] max-w-full rounded-2xl border border-border shadow-lg" : voorbeeldSchaal < 1 ? "" : "w-full"
            )}
          />
        </div>

        {modus === "tabel" && tabelVoorbeeld && (
          <button
            type="button"
            aria-label="Voorbeeld sluiten"
            onClick={() => setTabelVoorbeeld(false)}
            className="absolute right-3 top-3 z-40 flex h-11 w-11 cursor-pointer items-center justify-center rounded-full bg-background text-foreground shadow-md hover:bg-secondary"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        )}

        {/* Paneel (desktop) */}
        {modus === "bewerken" && (
          <aside aria-label="Aanpassen" data-tour="paneel" className="relative w-[340px] shrink-0 overflow-y-auto overscroll-contain border-l border-border bg-background p-3 xl:w-[400px] xl:p-4">
            {paneelInhoud}
          </aside>
        )}
        {modus === "uitproberen" && (
          <aside aria-label="Testmodus" className="w-[240px] shrink-0 border-l border-border bg-background p-4 xl:w-[280px]">
            <h2 className="font-bold text-foreground">Je probeert je rekentool uit</h2>
            <p className="mt-1 text-sm text-muted-foreground">Zo ziet je klant het. Testmodus: er wordt geen aanvraag verstuurd.</p>
            <Button type="button" variant="outline" className="mt-3 h-11" onClick={() => setModus("bewerken")}>
              {gast ? "Prijzen aanpassen" : "Terug naar bewerken"}
            </Button>
          </aside>
        )}
      </div>

      {dialogen}
      <Rondleiding open={rondleidingOpen} onKlaar={sluitRondleiding} />
    </div>
  );
}
