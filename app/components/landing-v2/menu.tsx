"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Menu, X } from "lucide-react";
import { V2Cta } from "@/app/components/landing-v2/cta";
import { MEER_GROEPEN, type MenuLink } from "@/app/components/landing-v2/menu-items";

export type { MenuLink };

// Menu voor kleine schermen: een paneel onder de header (geen portal, dus het blijft binnen de stijl).
// Sluit met Escape en bij het kiezen van een link. De hoofdknop staat er altijd in, ook als de balk te smal is.
export function V2Menu({ links, className = "" }: { links: MenuLink[]; className?: string }) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const sluit = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", sluit);
    return () => document.removeEventListener("keydown", sluit);
  }, [open]);

  return (
    <div className={className}>
      <button
        type="button"
        aria-expanded={open}
        aria-controls="v2-menu-paneel"
        aria-label={open ? "Menu sluiten" : "Menu openen"}
        onClick={() => setOpen((o) => !o)}
        className="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full transition-colors hover:bg-(--v2-soft)"
      >
        {open ? <X className="h-5 w-5" aria-hidden="true" strokeWidth={1.75} /> : <Menu className="h-5 w-5" aria-hidden="true" strokeWidth={1.75} />}
      </button>
      {open && (
        <nav id="v2-menu-paneel" aria-label="Menu" className="v2-card absolute left-3 right-3 top-full mt-2 flex max-h-[calc(100dvh-5rem)] flex-col gap-1 overflow-y-auto p-3 shadow-xl sm:left-6 sm:right-6">
          {links.map((l) => (
            <Link key={l.href} href={l.href} onClick={() => setOpen(false)} className="flex min-h-11 items-center rounded-2xl px-4 text-base font-medium hover:bg-(--v2-soft)">
              {l.label}
            </Link>
          ))}
          {MEER_GROEPEN.map((g) => (
            <div key={g.titel} className="mt-2">
              <p className="px-4 pb-1 pt-2 text-xs font-semibold v2-ink2">{g.titel}</p>
              {g.links.map((l) => (
                <Link key={l.href} href={l.href} onClick={() => setOpen(false)} className="flex min-h-11 items-center rounded-2xl px-4 text-base font-medium hover:bg-(--v2-soft)">
                  {l.label}
                </Link>
              ))}
            </div>
          ))}
          <Link href="/login" onClick={() => setOpen(false)} className="flex min-h-11 items-center rounded-2xl px-4 text-base font-medium v2-ink2 hover:bg-(--v2-soft)">
            Inloggen
          </Link>
          <V2Cta href="/probeer" bron="nav" className="mt-2 w-full">
            Maak rekentool
          </V2Cta>
        </nav>
      )}
    </div>
  );
}
