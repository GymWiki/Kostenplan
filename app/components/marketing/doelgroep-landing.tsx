import { HomepagePagina } from "@/app/components/landing-v2/pagina";
import type { Doelgroep } from "@/app/lib/doelgroepen";

// Doelgroep-pagina's onder /voor/[slug]: tonen precies de inhoud van de homepage, met de eigen kop van de doelgroep
// (zie app/lib/doelgroepen.ts). Eigen URL, title en h1 blijven bestaan.
export function DoelgroepLanding({ doelgroep }: { doelgroep: Doelgroep }) {
  return <HomepagePagina h1={doelgroep.h1} />;
}
