"use client";

import Link from "next/link";
import { useId, useState } from "react";
import { useRouter } from "next/navigation";
import { normaliseerSite } from "@/app/lib/site";
import { trackKlik } from "@/app/lib/landing/track";

// "Jouw website" naar /probeer?site=... (haalt logo en kleuren op). Werkt ook zonder JavaScript: het is een gewoon
// GET-formulier en /probeer normaliseert zelf. Met JavaScript valideren we eerst. Onder de knop staat een tekstlink
// voor wie zonder website verder wil. Bedoeld voor het donkere vlak van de afsluiter.
export function V2WebsiteInvoer({ bron }: { bron: "afsluiter" | "hero" }) {
  const router = useRouter();
  const id = useId();
  const [waarde, setWaarde] = useState("");
  const [fout, setFout] = useState<string | null>(null);

  function verstuur(e: React.FormEvent) {
    e.preventDefault();
    const ruw = waarde.trim();
    const site = normaliseerSite(ruw);
    if (ruw && !site) return setFout("Dat lijkt geen website. Probeer bijvoorbeeld jouwbedrijf.nl.");
    setFout(null);
    trackKlik(bron, "website-invoer", { metSite: Boolean(site) });
    router.push(site ? `/probeer?site=${encodeURIComponent(site)}` : "/probeer");
  }

  return (
    <form action="/probeer" method="get" onSubmit={verstuur} noValidate className="flex flex-col">
      <label htmlFor={id} className="text-base font-semibold text-white">
        Jouw website
      </label>
      <input
        id={id}
        name="site"
        type="text"
        inputMode="url"
        autoComplete="url"
        autoCapitalize="none"
        spellCheck={false}
        value={waarde}
        onChange={(e) => setWaarde(e.target.value)}
        placeholder="jouwbedrijf.nl"
        aria-invalid={fout ? true : undefined}
        aria-describedby={`${id}-hulp`}
        className="mt-2 h-14 w-full min-w-0 rounded-full border border-transparent bg-white px-6 text-lg text-(--v2-deep) placeholder:text-[#5d6e64]"
      />
      <p id={`${id}-hulp`} role={fout ? "alert" : undefined} className={`mt-3 text-sm ${fout ? "font-semibold text-[#ffc2b8]" : "text-[#cfe7d8]"}`}>
        {fout ?? "Je logo en kleuren komen er dan al in te staan. Geen account nodig."}
      </p>
      <button type="submit" className="v2-btn v2-btn-light mt-5 w-full">
        Haal mijn logo en kleuren op
      </button>
      <Link
        href="/probeer"
        onClick={() => trackKlik(bron, "cta")}
        className="mt-5 self-center text-balance text-center text-base font-semibold text-white underline decoration-[#8fe3b4] decoration-2 underline-offset-4 hover:decoration-white"
      >
        Maak rekentool zonder website in te vullen
      </Link>
    </form>
  );
}
