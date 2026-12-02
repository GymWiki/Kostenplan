import Link from "next/link";
import { Logo } from "@/app/components/ui/logo";
import { V2Cta } from "@/app/components/landing-v2/cta";

const LINKS = [
  { href: "#zo-werkt-het", label: "Zo werkt het" },
  { href: "#prijzen", label: "Prijzen" },
  { href: "#vragen", label: "Vragen" },
];

export function V2Header() {
  return (
    <header className="v2-header sticky top-0 z-40 border-b v2-bd bg-(--v2-bg)/90 backdrop-blur-md motion-reduce:backdrop-blur-none">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
        <Link href="/" className="flex items-center gap-2.5 text-lg font-semibold tracking-tight">
          <Logo className="rounded-xl" />
          Kostenplan
        </Link>
        <nav aria-label="Op deze pagina" className="hidden items-center gap-1 md:flex">
          {LINKS.map((l) => (
            <a key={l.href} href={l.href} className="rounded-full px-4 py-2 text-sm font-medium v2-ink2 transition-colors hover:bg-(--v2-soft) hover:text-(--v2-ink)">
              {l.label}
            </a>
          ))}
        </nav>
        <div className="flex items-center gap-1 sm:gap-2">
          <Link href="/login" className="hidden min-h-11 items-center rounded-full px-4 text-sm font-semibold hover:bg-(--v2-soft) sm:inline-flex">
            Inloggen
          </Link>
          <V2Cta href="/probeer" bron="nav" className="!min-h-11 !px-5 text-sm">
            Maak rekentool
          </V2Cta>
        </div>
      </div>
    </header>
  );
}
