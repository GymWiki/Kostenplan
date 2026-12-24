import Link from "next/link";
import { Logo } from "@/app/components/ui/logo";
import { V2Cta } from "@/app/components/landing-v2/cta";
import { V2Menu } from "@/app/components/landing-v2/menu";
import { V2Meer } from "@/app/components/landing-v2/meer";
import { HOOFD_LINKS } from "@/app/components/landing-v2/menu-items";
import { ThemaKnop, ThemaScript } from "@/app/components/landing-v2/thema";

// Eén balk voor alle publieke pagina's: dezelfde drie hoofdlinks als op de homepage, "Meer" voor alle overige pagina's,
// de themaknop, Inloggen en de hoofdknop. Onder md staat alles in het menu; tussen md en lg staat Inloggen onder "Meer".
export function V2Header() {
  return (
    <>
      <ThemaScript />
      <header className="v2-header sticky top-0 z-40 border-b v2-bd bg-(--v2-bg)/90 backdrop-blur-md motion-reduce:backdrop-blur-none">
        <div className="relative mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
          <Link href="/" className="flex shrink-0 items-center gap-2.5 text-lg font-semibold tracking-tight">
            <Logo className="rounded-xl" />
            Kostenplan
          </Link>
          <nav aria-label="Hoofdnavigatie" className="hidden items-center gap-1 md:flex">
            {HOOFD_LINKS.map((l) => (
              <Link key={l.href} href={l.href} className="whitespace-nowrap rounded-full min-h-11 inline-flex items-center px-3 py-2 text-sm font-medium v2-ink2 transition-colors hover:bg-(--v2-soft) hover:text-(--v2-ink) xl:px-4">
                {l.label}
              </Link>
            ))}
            <V2Meer />
          </nav>
          <div className="flex items-center gap-1 sm:gap-2">
            <ThemaKnop />
            <Link href="/login" className="hidden min-h-11 items-center rounded-full px-4 text-sm font-semibold hover:bg-(--v2-soft) lg:inline-flex">
              Inloggen
            </Link>
            <div className="hidden min-[420px]:block">
              <V2Cta href="/probeer" bron="nav" className="!min-h-11 !px-5 text-sm">
                Maak rekentool
              </V2Cta>
            </div>
            <V2Menu links={HOOFD_LINKS} className="md:hidden" />
          </div>
        </div>
      </header>
    </>
  );
}
