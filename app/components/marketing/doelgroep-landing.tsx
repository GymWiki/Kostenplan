import { Pagina } from "@/app/components/landing-v2/pagina-sjabloon";
import { VOOR_HOVENIERS } from "@/app/components/landing-v2/paginas";
import type { Doelgroep } from "@/app/lib/doelgroepen";

// Doelgroep-pagina's onder /voor/[slug]. De h1 komt uit app/lib/doelgroepen.ts, de rest uit de paginainhoud.
export function DoelgroepLanding({ doelgroep }: { doelgroep: Doelgroep }) {
  return <Pagina inhoud={{ ...VOOR_HOVENIERS, h1: doelgroep.h1 }} />;
}
