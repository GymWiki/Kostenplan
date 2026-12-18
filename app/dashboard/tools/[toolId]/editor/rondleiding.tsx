"use client";

import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { Button } from "@/app/components/shadcn/button";

type Stap = { anker?: string; titel: string; tekst: string };

// Korte, overslaanbare rondleiding in de editor: één tooltip tegelijk, niet modaal (er ligt niets overheen, alles blijft klikbaar).
// Stappen waarvan het anker niet zichtbaar is (bijv. de bovenbalk op mobiel) worden overgeslagen; op een telefoon staat de kaart
// bovenin, zodat hij nooit onder het toetsenbord of de tabbalk komt.
const STAPPEN: Stap[] = [
  { anker: "canvas", titel: "Je rekentool, zoals je klant hem ziet", tekst: "Wat je hier aanpast, zie je meteen terug." },
  { anker: "paneel", titel: "Klik op een onderdeel om het aan te passen", tekst: "Prijzen, naam en werktempo. Alles wordt automatisch opgeslagen." },
  { anker: "modus", titel: "Probeer het zelf uit", tekst: "Met Uitproberen test je je rekentool zoals een klant. Er wordt niets verstuurd." },
  { anker: "website", titel: "Klaar? Zet hem op je website", tekst: "Eén klik en je krijgt de code of de link." },
  // Alleen zichtbaar als bovenstaande ankers ontbreken (telefoon): dezelfde boodschap in gewone woorden.
  { titel: "Tik op een onderdeel om het aan te passen", tekst: "Via het menu (de drie puntjes) kun je uitproberen en je rekentool op je website zetten." },
];

type Rechthoek = { top: number; left: number; width: number; height: number };

function vindAnker(naam?: string): Rechthoek | null {
  if (!naam) return null;
  const el = document.querySelector<HTMLElement>(`[data-tour="${naam}"]`);
  if (!el) return null;
  const r = el.getBoundingClientRect();
  return r.width > 0 && r.height > 0 ? { top: r.top, left: r.left, width: r.width, height: r.height } : null;
}

const geenAbonnement = () => () => {};

// Pas na het koppelen aan de pagina (de ankers moeten bestaan); de binnenste kaart start bij elke keer openen opnieuw bij stap 1.
export function Rondleiding({ open, onKlaar }: { open: boolean; onKlaar: (status: "afgerond" | "overgeslagen") => void }) {
  const gemount = useSyncExternalStore(geenAbonnement, () => true, () => false);
  if (!open || !gemount) return null;
  return <RondleidingKaart onKlaar={onKlaar} />;
}

function bepaalStappen(): Stap[] {
  // Stappen met een zichtbaar anker (desktop); zonder (telefoon) de ene gewone stap erbij.
  const metAnker = STAPPEN.filter((s) => s.anker && vindAnker(s.anker));
  if (metAnker.length >= 2) return metAnker;
  return [{ titel: "Dit is je rekentool", tekst: "Zo ziet je klant hem. Wat je aanpast zie je meteen terug." }, STAPPEN[STAPPEN.length - 1]];
}

function RondleidingKaart({ onKlaar }: { onKlaar: (status: "afgerond" | "overgeslagen") => void }) {
  const [index, setIndex] = useState(0);
  const [, tik] = useState(0);
  // Elke render opnieuw bepaald (goedkoop): bij het koppelen bestaan de ankers nog niet, daarom volgt hieronder één herberekening.
  const lijst = bepaalStappen();

  useEffect(() => {
    const frame = requestAnimationFrame(() => tik((n) => n + 1));
    return () => cancelAnimationFrame(frame);
  }, []);

  useEffect(() => {
    const bijwerken = () => tik((n) => n + 1);
    const sluit = (e: KeyboardEvent) => e.key === "Escape" && onKlaar("overgeslagen");
    window.addEventListener("resize", bijwerken);
    window.addEventListener("scroll", bijwerken, true);
    window.addEventListener("keydown", sluit);
    return () => {
      window.removeEventListener("resize", bijwerken);
      window.removeEventListener("scroll", bijwerken, true);
      window.removeEventListener("keydown", sluit);
    };
  }, [onKlaar]);

  const volgende = useCallback(() => {
    setIndex((i) => {
      if (i + 1 >= lijst.length) {
        onKlaar("afgerond");
        return i;
      }
      return i + 1;
    });
  }, [lijst.length, onKlaar]);

  const stap = lijst[index] ?? lijst[0];
  const rect = vindAnker(stap.anker);
  const smal = typeof window !== "undefined" && window.innerWidth < 768;
  const laatste = index >= lijst.length - 1;

  // Kaart naast het anker (links van het paneel, onder de bovenbalk-knoppen), nooit buiten het scherm; smal: vast bovenin.
  let stijl: React.CSSProperties = { top: 72, left: 16, right: 16 };
  if (!smal && rect) {
    const breedte = 320;
    const links = stap.anker === "paneel" ? rect.left - breedte - 12 : stap.anker === "canvas" ? rect.left + rect.width / 2 - breedte / 2 : rect.left + rect.width - breedte;
    const top = stap.anker === "modus" || stap.anker === "website" ? rect.top + rect.height + 10 : Math.max(72, rect.top + 24);
    stijl = { top, left: Math.max(12, Math.min(links, window.innerWidth - breedte - 12)), width: breedte };
  } else if (!smal) {
    stijl = { top: 72, right: 16, width: 320 };
  }

  return (
    <>
      {rect && !smal && (
        <div aria-hidden="true" className="pointer-events-none fixed z-40 rounded-lg ring-2 ring-primary ring-offset-2" style={{ top: rect.top, left: rect.left, width: rect.width, height: rect.height }} />
      )}
      <div role="region" aria-label="Rondleiding" aria-live="polite" className="fixed z-50 rounded-xl border border-border bg-card p-4 shadow-lg" style={stijl}>
        <p className="text-xs font-medium text-muted-foreground">Stap {index + 1} van {lijst.length}</p>
        <h2 className="mt-1 text-base font-bold text-foreground">{stap.titel}</h2>
        <p className="mt-1 text-sm text-foreground">{stap.tekst}</p>
        <div className="mt-3 flex items-center justify-between gap-2">
          <Button type="button" variant="ghost" className="h-11" onClick={() => onKlaar("overgeslagen")}>Overslaan</Button>
          <Button type="button" className="h-11" onClick={volgende}>{laatste ? "Klaar" : "Volgende"}</Button>
        </div>
      </div>
    </>
  );
}
