import Link from "next/link";
import { Logo } from "@/app/components/ui/logo";
import { V2Cta } from "@/app/components/landing-v2/cta";
import { V2Menu, type MenuLink } from "@/app/components/landing-v2/menu";
import { SearchDialog } from "@/app/components/marketing/search-dialog";
import { ThemaKnop, ThemaScript } from "@/app/components/landing-v2/thema";

// Op de homepage: links naar onderdelen van de pagina. Op alle andere publieke pagina's: de hoofdnavigatie van de site, met zoeken.
const PAGINA_LINKS: MenuLink[] = [
  { href: "#zo-werkt-het", label: "Zo werkt het" },
  { href: "#prijzen", label: "Prijzen" },
  { href: "#vragen", label: "Vragen" },
];
const SITE_LINKS: MenuLink[] = [
  { href: "/features", label: "Functionaliteiten" },
  { href: "/voor/hoveniers", label: "Voor hoveniers" },
  { href: "/kennisbank", label: "Kennisbank" },
  { href: "/blog", label: "Blog" },
  { href: "/prijzen", label: "Prijzen" },
];

export function V2Header({ variant = "pagina" }: { variant?: "pagina" | "site" }) {
  const site = variant === "site";
  const links = site ? SITE_LINKS : PAGINA_LINKS;
  // Op de homepage (3 korte links) past de navigatie vanaf md, op de site (5 links, zoeken en themaknop) vanaf xl.
  const navZichtbaar = site ? "hidden items-center gap-1 xl:flex" : "hidden items-center gap-1 md:flex";
  const menuVerborgen = site ? "xl:hidden" : "md:hidden";
  return (
    <>
    <ThemaScript />
    <header className="v2-header sticky top-0 z-40 border-b v2-bd bg-(--v2-bg)/90 backdrop-blur-md motion-reduce:backdrop-blur-none">
      <div className="relative mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
        <Link href="/" className="flex shrink-0 items-center gap-2.5 text-lg font-semibold tracking-tight">
          <Logo className="rounded-xl" />
          Kostenplan
        </Link>
        <nav aria-label={site ? "Hoofdnavigatie" : "Op deze pagina"} className={navZichtbaar}>
          {links.map((l) =>
            site ? (
              <Link key={l.href} href={l.href} className="whitespace-nowrap rounded-full px-3 py-2 text-sm font-medium v2-ink2 transition-colors hover:bg-(--v2-soft) hover:text-(--v2-ink) xl:px-4">
                {l.label}
              </Link>
            ) : (
              <a key={l.href} href={l.href} className="whitespace-nowrap rounded-full px-3 py-2 text-sm font-medium v2-ink2 transition-colors hover:bg-(--v2-soft) hover:text-(--v2-ink) xl:px-4">
                {l.label}
              </a>
            )
          )}
        </nav>
        <div className="flex items-center gap-1 sm:gap-2">
          {site && (
            <div className="hidden sm:block">
              <SearchDialog />
            </div>
          )}
          <ThemaKnop />
          <Link href="/login" className="hidden min-h-11 items-center rounded-full px-4 text-sm font-semibold hover:bg-(--v2-soft) sm:inline-flex">
            Inloggen
          </Link>
          <div className="hidden min-[420px]:block">
            <V2Cta href="/probeer" bron="nav" className="!min-h-11 !px-5 text-sm">
              Maak rekentool
            </V2Cta>
          </div>
          <V2Menu links={links} className={menuVerborgen} />
        </div>
      </div>
    </header>
    </>
  );
}
