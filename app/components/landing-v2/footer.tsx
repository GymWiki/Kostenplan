import Link from "next/link";
import { BEDRIJF, DEFINITIE } from "@/app/lib/landing/feiten";

const LINKS = [
  { href: "/probeer", label: "Maak rekentool" },
  { href: "/voorbeelden-rekentools", label: "Voorbeelden" },
  { href: "/features", label: "Functionaliteiten" },
  { href: "/prijzen", label: "Prijzen" },
  { href: "/kennisbank", label: "Kennisbank" },
  { href: "/blog", label: "Blog" },
  { href: "/login", label: "Inloggen" },
  { href: "/privacybeleid", label: "Privacyverklaring" },
  { href: "/cookies", label: "Cookieverklaring" },
  { href: "/algemene-voorwaarden", label: "Algemene voorwaarden" },
  { href: `mailto:${BEDRIJF.email}`, label: "Contact" },
];

export function V2Footer() {
  return (
    <footer className="border-t v2-bd">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-14 sm:px-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
        <div>
          <p className="text-xl font-semibold tracking-tight">Kostenplan</p>
          <p className="mt-3 max-w-md text-sm v2-ink2">{DEFINITIE}</p>
          <p className="mt-5 text-sm v2-ink2">
            Kostenplan is onderdeel van {BEDRIJF.naam} · KVK {BEDRIJF.kvk} · BTW {BEDRIJF.btw} · {BEDRIJF.plaats}
          </p>
        </div>
        <nav aria-label="Voettekst">
          <ul className="grid grid-cols-2 gap-x-6 sm:grid-cols-3">
            {LINKS.map((l) => (
              <li key={l.href}>
                <Link href={l.href} className="inline-flex min-h-10 items-center text-sm hover:underline">
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
      <p className="mx-auto max-w-6xl px-4 pb-10 text-sm v2-ink2 sm:px-6">© {new Date().getFullYear()} Kostenplan</p>
    </footer>
  );
}
