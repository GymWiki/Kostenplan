import type { MetadataRoute } from "next";
import { prisma } from "@/app/lib/prisma";
import { ZICHTBARE_DOELGROEPEN } from "@/app/lib/doelgroepen";
import { alleContent, type ContentCollectie } from "@/app/lib/content";

// Hardcoded productie-domein — bewust niet NEXT_PUBLIC_APP_URL, want die
// staat in .env/lokale ontwikkeling op localhost en een sitemap moet altijd
// de echte, publieke URL bevatten ongeacht de omgeving waarin hij gebouwd
// wordt. Geëxporteerd zodat app/api/indexnow/route.ts hetzelfde domein
// gebruikt voor het "host"-veld — één bron van waarheid.
export const BASE_URL = "https://www.kostenplan.nl";

// Zonder revalidate zou Next.js dit bestand bij build time statisch
// genereren — nieuwe tenant-portalen zouden dan pas na de eerstvolgende
// deploy in de sitemap verschijnen. Elke 24 uur opnieuw genereren houdt
// hem actueel zonder dat elke crawl-hit de database raakt.
export const revalidate = 86400;

// Fase 11 van de contentarchitectuur-opdracht: elk .mdx-bestand in
// content/{collectie}/ komt automatisch in de sitemap terecht — een nieuw
// artikel toevoegen vereist geen wijziging aan dit bestand.
function contentPages(collectie: ContentCollectie, pad: string, priority: number): MetadataRoute.Sitemap {
  return alleContent(collectie).map((item) => ({
    url: `${BASE_URL}${pad}/${item.slug}`,
    lastModified: new Date(item.frontmatter.updatedAt ?? item.frontmatter.publishedAt),
    changeFrequency: "yearly" as const,
    priority,
  }));
}

// Bewust NIET opgenomen:
// - /dashboard, /api, /auth: geen publieke content (zie ook robots.ts).
// - /login, /registreren: publieke, crawlbare pagina's zonder unieke
//   marketingwaarde — geen reden om ze actief te promoten voor indexering.
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const lastModified = new Date();

  const staticPages: MetadataRoute.Sitemap = [
    { url: BASE_URL, lastModified, changeFrequency: "weekly", priority: 1 },
    { url: `${BASE_URL}/probeer`, lastModified, changeFrequency: "monthly", priority: 0.9 },
    { url: `${BASE_URL}/rekentool`, lastModified, changeFrequency: "monthly", priority: 0.9 },
    { url: `${BASE_URL}/voorbeelden-rekentools`, lastModified, changeFrequency: "monthly", priority: 0.8 },
    { url: `${BASE_URL}/rekentool-templates`, lastModified, changeFrequency: "monthly", priority: 0.8 },
    { url: `${BASE_URL}/features`, lastModified, changeFrequency: "monthly", priority: 0.9 },
    { url: `${BASE_URL}/prijzen`, lastModified, changeFrequency: "monthly", priority: 0.8 },
    { url: `${BASE_URL}/rekentool-op-eigen-website`, lastModified, changeFrequency: "monthly", priority: 0.7 },
    { url: `${BASE_URL}/offerte-calculator`, lastModified, changeFrequency: "monthly", priority: 0.7 },
    { url: `${BASE_URL}/prijs-calculator`, lastModified, changeFrequency: "monthly", priority: 0.7 },
    { url: `${BASE_URL}/online-offerte-maken`, lastModified, changeFrequency: "monthly", priority: 0.7 },
    ...ZICHTBARE_DOELGROEPEN.map((d) => ({
      url: `${BASE_URL}/voor/${d.slug}`,
      lastModified,
      changeFrequency: "monthly" as const,
      priority: 0.7,
    })),
    { url: `${BASE_URL}/kennisbank`, lastModified, changeFrequency: "monthly", priority: 0.6 },
    ...contentPages("kennisbank", "/kennisbank", 0.5),
    ...contentPages("features", "/features", 0.7),
    { url: `${BASE_URL}/blog`, lastModified, changeFrequency: "weekly", priority: 0.6 },
    ...contentPages("blog", "/blog", 0.5),
    {
      url: `${BASE_URL}/algemene-voorwaarden`,
      lastModified,
      changeFrequency: "yearly",
      priority: 0.3,
    },
    { url: `${BASE_URL}/privacybeleid`, lastModified, changeFrequency: "yearly", priority: 0.3 },
    { url: `${BASE_URL}/cookies`, lastModified, changeFrequency: "yearly", priority: 0.3 },
  ];

  // Publieke rekentools: alleen gepubliceerde tools met minstens één actief
  // product — een lege of niet-gepubliceerde tool is dunne/ontoegankelijke
  // content en voegt niets toe aan de sitemap. Canonieke URL sinds
  // Levering A (multi-tool) is /t/[bedrijfsslug]/[toolslug], niet meer de
  // legacy /portaal/[slug] (die blijft wél werken, maar wordt bewust niet
  // meer actief gepromoot voor indexering — voorkomt dubbele content).
  // Een onbereikbare database mag de sitemap (en dus de build) niet breken: dan
  // staan er tijdelijk alleen de vaste pagina's in.
  const tools = await prisma.tool
    .findMany({
      where: {
        status: "GEPUBLICEERD",
        deletedAt: null,
        company: { isTest: false },
        products: { some: { actief: true } },
      },
      select: { slug: true, updatedAt: true, company: { select: { slug: true } } },
    })
    .catch(() => []);

  const toolPages: MetadataRoute.Sitemap = tools.map((tool) => ({
    url: `${BASE_URL}/t/${tool.company.slug}/${tool.slug}`,
    lastModified: tool.updatedAt,
    changeFrequency: "monthly",
    priority: 0.5,
  }));

  return [...staticPages, ...toolPages];
}
