"use client";

import { useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { ChevronDown } from "lucide-react";
import { MEER_GROEPEN } from "@/app/components/landing-v2/menu-items";

// "Meer": een uitklapmenu naar alle overige pagina's. Een knop met aria-expanded en een paneel met gewone links
// (geen menu-rollen: het zijn links naar pagina's). Sluit met Escape (focus terug naar de knop), bij een klik
// buiten het menu, bij het kiezen van een link en zodra de focus het menu verlaat. Het paneel hangt aan de breedte van de balk
// (niet aan de knop), zodat het op elke breedte binnen het scherm blijft.
export function V2Meer() {
  const [open, setOpen] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);
  const knop = useRef<HTMLButtonElement>(null);
  const id = useId();

  useEffect(() => {
    if (!open) return;
    const sluitBuiten = (e: PointerEvent) => {
      if (!wrap.current?.contains(e.target as Node)) setOpen(false);
    };
    const sluitEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        knop.current?.focus();
      }
    };
    document.addEventListener("pointerdown", sluitBuiten);
    document.addEventListener("keydown", sluitEscape);
    return () => {
      document.removeEventListener("pointerdown", sluitBuiten);
      document.removeEventListener("keydown", sluitEscape);
    };
  }, [open]);

  return (
    <div
      ref={wrap}
      className="static"
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setOpen(false);
      }}
    >
      <button
        ref={knop}
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((o) => !o)}
        className="flex cursor-pointer items-center gap-1 whitespace-nowrap rounded-full min-h-11 px-3 py-2 text-sm font-medium v2-ink2 transition-colors hover:bg-(--v2-soft) hover:text-(--v2-ink) aria-expanded:bg-(--v2-soft) aria-expanded:text-(--v2-ink) xl:px-4"
      >
        Meer
        <ChevronDown aria-hidden="true" className={`h-4 w-4 transition-transform duration-200 motion-reduce:transition-none ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <div id={id} className="v2-card v2-meer absolute left-1/2 top-full z-50 mt-2 w-[min(32rem,calc(100vw-2rem))] -translate-x-1/2 p-3 shadow-xl">
          <div className="grid gap-x-4 gap-y-3 sm:grid-cols-2">
            {MEER_GROEPEN.map((g) => (
              <div key={g.titel}>
                <p className="px-3 pb-1 pt-2 text-xs font-semibold v2-ink2">{g.titel}</p>
                <ul>
                  {g.links.map((l) => (
                    <li key={l.href}>
                      <Link href={l.href} onClick={() => setOpen(false)} className="flex min-h-11 items-center rounded-xl px-3 text-sm font-medium hover:bg-(--v2-soft)">
                        {l.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
          {/* Op middelgrote schermen is er geen plek voor Inloggen in de balk. */}
          <div className="mt-2 border-t v2-bd pt-2 lg:hidden">
            <Link href="/login" onClick={() => setOpen(false)} className="flex min-h-11 items-center rounded-xl px-3 text-sm font-medium hover:bg-(--v2-soft)">
              Inloggen
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
