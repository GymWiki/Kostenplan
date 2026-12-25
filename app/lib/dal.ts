import "server-only";

import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/app/lib/supabase/server";
import { prisma } from "@/app/lib/prisma";
import { maakStartBedrijf } from "@/app/lib/start-bedrijf";
import { resolveActiveMembership } from "@/app/lib/active-company";
import { effectiveTier, PLAN_LIMITS } from "@/app/lib/subscription";
import { zijnBasisTarievenNogDefault } from "@/app/lib/presets/basis-tarieven";
import { resolveCostSettings, type AccountDefaults } from "@/app/lib/tools";
import { legeModulaireCalculatorConfig } from "@/app/lib/calculator-engine";
import type { Prisma } from "@/app/generated/prisma/client";
import { isAdminClaim } from "@/app/lib/admin-rechten";
import { leesAdminSessie, type AdminModus } from "@/app/lib/admin-modus";

// Onthoudt welk bedrijf de gebruiker laatst actief had gekozen (zie de
// bedrijfsswitcher en switchActiveCompanyAction). Alleen relevant zodra
// iemand lid is van 2+ bedrijven — requireActiveCompany() hieronder valt
// terug op het oudste bedrijf als deze cookie ontbreekt, geen match heeft
// met een echt lidmaatschap, of nog nooit gezet is.
export const ACTIEF_BEDRIJF_COOKIE = "kostenplan_actief_bedrijf";

export const verifySupabaseUser = cache(async () => {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }
  return user;
});

// Cached per request: the dashboard layout and every nested dashboard page
// each call requireUser() independently, so without this every single
// dashboard page load would re-query the User row from Postgres twice (once
// for the layout, once for the page) instead of once. Relies on
// verifySupabaseUser() above also being cached and returning the same
// object reference within a request, which is what cache() dedupes on.
//
// Bewust GEEN Company hier aanmaken: de auth-actie (registerAction /
// signInWithGoogleAction) maakt alleen het Supabase Auth-account aan.
// requireActiveCompany() hieronder maakt voor een gebruiker zonder bedrijf een
// bedrijf met een neutrale naam aan (zie start-bedrijf.ts).
const ensureProfile = cache(async (authUser: { id: string; email?: string }) => {
  return prisma.user.upsert({
    where: { id: authUser.id },
    create: { id: authUser.id, email: authUser.email ?? "" },
    update: {},
  });
});

export async function requireUser() {
  const authUser = await verifySupabaseUser();
  return ensureProfile(authUser);
}

// Het bedrijf waarvan de ingelogde gebruiker momenteel de data ziet, plus de
// volledige lijst van bedrijven waar diegene lid van is (voor de
// bedrijfsswitcher — zo hoeft die geen aparte query te doen). Kiest het
// bedrijf uit de ACTIEF_BEDRIJF_COOKIE als die overeenkomt met een echt
// lidmaatschap; anders het oudste (eerste) lidmaatschap. Voor bestaande,
// gemigreerde gebruikers met precies één bedrijf levert dat altijd exact
// hetzelfde bedrijf op, ongeacht de cookie.
export const requireActiveCompany = cache(async () => {
  // Admin-modus ("Open in editor namens klant"): alleen met de admin-claim én een geldige server-side sessie. Het bedrijf is dan
  // dat van de klant, en `user` is de eigenaar van dat bedrijf, zodat schermen niets van de beheerder tonen. Elke schrijfactie komt
  // in het auditlog (zie app/lib/prisma.ts).
  const authUser = await verifySupabaseUser();
  if (isAdminClaim(authUser)) {
    const sessieVanAdmin = await leesAdminSessie();
    if (sessieVanAdmin && sessieVanAdmin.adminUserId === authUser.id) {
      const klant = await prisma.company.findUnique({ where: { id: sessieVanAdmin.companyId }, include: { creator: true } });
      if (klant) {
        const { creator, ...company } = klant;
        return { user: creator, company, alleBedrijven: [company], adminModus: sessieVanAdmin as AdminModus | null };
      }
    }
  }

  // Een beheerder ziet nooit de gewone klant-UI van een eigen bedrijf: zonder geldige beheersessie (namens een klant) hoort die
  // in het support-dashboard, ook als het account zelf ooit een bedrijf heeft gekregen.
  if (isAdminClaim(authUser)) redirect("/admin");

  const user = await requireUser();
  let memberships = await prisma.companyMember.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "asc" },
    include: { company: true },
  });

  // Een nieuwe gebruiker (e-mail of Google) heeft nog geen Company: maak er een met een neutrale naam, zonder iets uit het
  // e-mailadres af te leiden. De naam wordt later in Profiel ingevuld.
  if (memberships.length === 0) {
    // Een beheerder zonder eigen bedrijf hoort in het support-dashboard, niet bij het aanmaken van een bedrijf.
    if (isAdminClaim(authUser)) redirect("/admin");
    // Geen verplichte stap: een nieuwe gebruiker krijgt meteen een bedrijf met een neutrale naam en komt direct in het dashboard.
    memberships = [await maakStartBedrijf(user.id)];
  }

  const cookieStore = await cookies();
  const gekozenId = cookieStore.get(ACTIEF_BEDRIJF_COOKIE)?.value;
  const actief = resolveActiveMembership(memberships, gekozenId);

  // Lazy einde-van-pauze-check (zie Company.gepauzeerdTot): een gepauzeerd
  // abonnement heeft geen cronjob die op tijd afloopt, dus dit is het moment
  // waarop we dat inhalen — bij de eerstvolgende keer dat iemand van dit
  // bedrijf iets in het dashboard opent nadat de pauze is verstreken.
  let company = actief.company;
  if (company.gepauzeerdTot && company.gepauzeerdTot < new Date()) {
    company = await prisma.company.update({
      where: { id: company.id },
      data: { subscriptionTier: "GRATIS", gepauzeerdTot: null },
    });
  }

  return {
    user,
    company,
    alleBedrijven: memberships.map((m) => (m.company.id === company.id ? company : m.company)),
    adminModus: null as AdminModus | null,
  };
});

// De tool-tegenhanger van requireActiveCompany() hierboven — spiegelt exact
// hetzelfde principe: de URL bepaalt welke tool wordt gevraagd
// (/dashboard/tools/[toolId]/...), maar autorisatie gebeurt altijd hier,
// server-side. Een toolId die niet bij het actieve bedrijf hoort (van een
// ander bedrijf, vervalst, of gewoon een typo) of die (soft-)verwijderd is,
// stuurt terug naar het toolsoverzicht in plaats van een 404 of — erger —
// gewoon de data van dat bedrijf te tonen.
export const requireActiveTool = cache(async (toolId: string) => {
  const { user, company } = await requireActiveCompany();
  const tool = await prisma.tool.findFirst({
    where: { id: toolId, companyId: company.id, deletedAt: null },
  });
  if (!tool) redirect("/dashboard/tools");
  return { user, company, tool };
});

// Levering B v2 — Onderdelenbibliotheek ("Mijn onderdelen", Deel 12 van de
// opdracht): spiegelt exact hetzelfde IDOR-veilige patroon als
// requireActiveTool hierboven — `findFirst` met `companyId` uit de
// server-afgeleide sessie (nooit een client-supplied companyId) in
// dezelfde `where`, dus een bibliotheekrij van een ander bedrijf matcht
// simpelweg niet en levert nooit een leak of onderscheidbare 403 op.
export const requireOwnedOnderdeelBibliotheek = cache(async (id: string) => {
  const { user, company } = await requireActiveCompany();
  const item = await prisma.onderdeelBibliotheek.findFirst({ where: { id, companyId: company.id } });
  if (!item) redirect("/dashboard/tools");
  return { user, company, item };
});

export const getOnderdeelBibliotheekVoorCompany = cache(async (companyId: string) => {
  return prisma.onderdeelBibliotheek.findMany({ where: { companyId }, orderBy: { createdAt: "desc" } });
});

// Levering B: het DRAFT-exemplaar van de CalculatorConfig van een tool —
// waar de builder altijd op bewerkt (nooit rechtstreeks op een PUBLISHED-
// of ARCHIVED-rij, zie CalculatorConfig in schema.prisma). Bestaat er nog
// geen, dan wordt er één aangemaakt: leeg voor een tool die de engine nog
// nooit heeft gebruikt, of een kopie van de huidige live (PUBLISHED)
// configuratie als die er al is — zo begint "verder bouwen aan een live
// tool" altijd bij wat de klant nu al ziet, nooit bij een lege configuratie.
// Geeft ook de company terug (net als requireActiveTool) zodat callers geen
// tweede round-trip nodig hebben.
export const requireDraftCalculatorConfig = cache(async (toolId: string) => {
  const { user, company, tool } = await requireActiveTool(toolId);

  const bestaandeDraft = await prisma.calculatorConfig.findFirst({
    where: { toolId, status: "DRAFT" },
    orderBy: { version: "desc" },
  });
  if (bestaandeDraft) return { user, company, tool, draft: bestaandeDraft };

  const gepubliceerd = tool.activeCalculatorConfigId
    ? await prisma.calculatorConfig.findUnique({ where: { id: tool.activeCalculatorConfigId } })
    : null;

  const hoogsteVersie = await prisma.calculatorConfig.aggregate({
    where: { toolId },
    _max: { version: true },
  });
  const volgendeVersie = (hoogsteVersie._max.version ?? 0) + 1;

  const draft = await prisma.calculatorConfig.create({
    data: {
      toolId,
      version: volgendeVersie,
      status: "DRAFT",
      // Deel 5 (Levering B v2): een gloednieuwe tool zonder gepubliceerde
      // versie start voortaan in de modulaire Onderdelen-ervaring — een
      // tool die al een gepubliceerde (mogelijk versie-1) configuratie
      // heeft, blijft gewoon op die versie verder bouwen (byte-voor-byte
      // ongewijzigd gedrag voor bestaande tools).
      config: (gepubliceerd ? gepubliceerd.config : legeModulaireCalculatorConfig()) as Prisma.InputJsonValue,
    },
  });
  return { user, company, tool, draft };
});

// Server-side afdwinging van maxActiveTools (zie PLAN_LIMITS in
// app/lib/subscription.ts) — nooit alleen in de UI verstoppen. Telt elke
// niet-verwijderde tool mee, ongeacht status (CONCEPT/GEPUBLICEERD/
// GEPAUZEERD tellen allemaal mee; alleen deletedAt telt niet mee).
export async function canCreateTool(companyId: string, tier: ReturnType<typeof effectiveTier>) {
  const limiet = PLAN_LIMITS[tier].maxActiveTools;
  if (limiet === null) return true;
  // Een voorbeeld van ons team telt niet mee voor de limiet.
  const aantal = await prisma.tool.count({ where: { companyId, deletedAt: null, previewVerlooptOp: null } });
  return aantal < limiet;
}

// Publiceren verandert het aantal actieve tools niet (een CONCEPT-tool telt
// al mee, zie canCreateTool hierboven) — dus bewust GEEN alias voor
// canCreateTool(): die telt "is er nog ruimte voor een extra tool" (aantal <
// limiet), terwijl de tool die hier gepubliceerd wordt zelf al meetelt in
// aantal. Met de strikte "<" van canCreateTool zou een Gratis-gebruiker met
// precies hun ene toegestane tool die tool nooit kunnen publiceren — hier dus
// "aantal <= limiet" (mag niet over de limiet heen, mag er wel gelijk aan
// zijn).
export async function canPublishTool(companyId: string, tier: ReturnType<typeof effectiveTier>) {
  // Gratis is alleen een voorbeeldweergave: publiceren kan met Plus en Pro.
  if (!PLAN_LIMITS[tier].publiceren) return false;
  const limiet = PLAN_LIMITS[tier].maxActiveTools;
  if (limiet === null) return true;
  // Een voorbeeld van ons team telt niet mee voor de limiet.
  const aantal = await prisma.tool.count({ where: { companyId, deletedAt: null, previewVerlooptOp: null } });
  return aantal <= limiet;
}

// Gedeelde include-vorm voor beide publieke routes hieronder — precies wat
// de calculator-renderer nodig heeft, niets meer (publieke, hoogfrequente
// route). Dekt zowel het bestaande, sjabloon-gedreven pad (Calculator in
// app/portaal/[slug]/calculator.tsx: branding/costSettings/products) als,
// sinds Levering B, het generieke-engine-pad (EngineCalculator in
// app/portaal/[slug]/engine-calculator.tsx: activeCalculatorConfig) — een
// Tool gebruikt precies één van de twee, zie welkeCalculatorVoorTool()
// hieronder.
const PUBLIEKE_TOOL_INCLUDE = {
  // Performance-audit (Fase 2, P1.4): deze route is publiek/hoogfrequent en
  // haalde voorheen élke Company-kolom op (Mollie-ids, abonnementsstatus,
  // onboarding-vlaggen, enz.) terwijl downstream (deze pagina's,
  // resolveCostSettings, effectiveTier) maar deze velden echt lezen.
  company: {
    select: {
      naam: true,
      slug: true,
      subscriptionTier: true,
      overrideTier: true,
      standaardArbeidTariefUur: true,
      standaardVoorrijTarief: true,
      standaardBtwPercentage: true,
      urenPerDagdeel: true,
      urenPerDag: true,
      werkgebied: true,
      isTest: true,
      offerteGegevens: { select: { korActief: true } },
      creator: { select: { email: true } },
    },
  },
  branding: true,
  costSettings: true,
  products: {
    where: { actief: true },
    orderBy: { order: "asc" as const },
    include: {
      materiaalCategorieen: {
        orderBy: { order: "asc" as const },
        include: { materialen: { where: { actief: true }, orderBy: { order: "asc" as const } } },
      },
      extraOpties: { where: { actief: true }, orderBy: { order: "asc" as const } },
    },
  },
  activeCalculatorConfig: true,
};

// Publieke routes tonen niets van een Gratis-bedrijf (alleen een voorbeeldweergave in de editor); een voorbeeld van ons team blijft zichtbaar.
function alleenMetPublicatie<T extends { previewVerlooptOp: Date | null; company: Parameters<typeof effectiveTier>[0] }>(tool: T | null): T | null {
  if (!tool) return null;
  return PLAN_LIMITS[effectiveTier(tool.company)].publiceren || tool.previewVerlooptOp ? tool : null;
}

// Resolvet een Tool voor de canonieke publieke route
// (/t/[bedrijfsslug]/[toolslug]) — geen auth. Geeft bewust ook een
// niet-gepubliceerde tool terug (i.p.v. meteen null): de aanroepende pagina
// moet zelf onderscheid kunnen maken tussen "bestaat niet" (notFound) en
// "bestaat wel, maar is CONCEPT/GEPAUZEERD" (een nette statusmelding i.p.v.
// een kale 404 — zie ToolStatus in schema.prisma). Alleen (soft-)verwijderde
// tools zijn hier nooit bereikbaar.
export async function getToolForPublicRoute(bedrijfsSlug: string, toolSlug: string) {
  return alleenMetPublicatie(await prisma.tool.findFirst({
    where: {
      slug: toolSlug,
      deletedAt: null,
      company: { slug: bedrijfsSlug },
    },
    include: PUBLIEKE_TOOL_INCLUDE,
  }));
}

// Legacy-compatibiliteit voor /portaal/[slug]: bestaande klanten kunnen deze
// URL al op hun eigen website of in een iframe hebben staan van vóór
// Levering A (multi-tool), toen een company nog maar één calculator had. In
// plaats van te redirecten (kan bestaande iframes breken) rendert deze route
// gewoon rechtstreeks de eerste gepubliceerde tool van dat bedrijf — zie
// app/portaal/[slug]/page.tsx.
export async function getLegacyToolForCompanySlug(companySlug: string) {
  const tool = await prisma.tool.findFirst({
    where: {
      status: "GEPUBLICEERD",
      deletedAt: null,
      company: { slug: companySlug },
    },
    orderBy: { order: "asc" },
    include: PUBLIEKE_TOOL_INCLUDE,
  });
  return alleenMetPublicatie(tool);
}

// Voor het publiceren van de snapshot: zoals getToolForEmbed, maar óók een
// soft-deleted tool — de snapshot moet dan "niet beschikbaar" worden, anders
// blijft de embed van een verwijderde tool gewoon werken.
export async function getToolForSnapshot(toolId: string) {
  return prisma.tool.findFirst({ where: { id: toolId }, include: PUBLIEKE_TOOL_INCLUDE });
}

// Voor /embed/[toolId] (zie Deel 26 van de opdracht) — laadt uitsluitend via
// het onraadbare cuid, nooit via company/bedrijfsslug, zodat een embedcode
// nooit per ongeluk een andere tool van hetzelfde bedrijf kan tonen. Geeft
// (net als getToolForPublicRoute) ook een niet-gepubliceerde tool terug, zo
// kan de embedpagina zelf de nette "niet beschikbaar"-status tonen i.p.v.
// een kale 404.
export async function getToolForEmbed(toolId: string) {
  return alleenMetPublicatie(await prisma.tool.findFirst({
    where: { id: toolId, deletedAt: null },
    include: PUBLIEKE_TOOL_INCLUDE,
  }));
}

// Levering B: haalt de MaterialCategory/MaterialOption-opties op waar de
// PRODUCT_KEUZE-velden van een gepubliceerde CalculatorConfig naar
// verwijzen (Deel 11: hergebruikt bewust de bestaande materiaalstructuur
// i.p.v. een tweede productcatalogus). Scoped op `toolId` — een
// materialCategoryId die niet bij DEZE tool hoort (via zijn Product) komt
// nooit terug, ook niet als een (nooit via de builder-UI opgeslagen, maar
// theoretisch verzonnen) config ernaar zou verwijzen.
export async function getMateriaalOptiesVoorEngineVelden(toolId: string, materialCategoryIds: string[]) {
  if (materialCategoryIds.length === 0) return {};

  const categorieen = await prisma.materialCategory.findMany({
    where: { id: { in: materialCategoryIds }, product: { toolId } },
    include: { materialen: { where: { actief: true }, orderBy: { order: "asc" } } },
  });

  const resultaat: Record<string, { id: string; naam: string; prijs: number }[]> = {};
  for (const categorie of categorieen) {
    resultaat[categorie.id] = categorie.materialen.map((m) => ({ id: m.id, naam: m.naam, prijs: m.prijs }));
  }
  return resultaat;
}

export async function getArbeidStapEenheid(toolId: string) {
  const costSettings = await prisma.costSettings.findUnique({
    where: { toolId },
    select: { arbeidStapEenheid: true },
  });
  return costSettings?.arbeidStapEenheid ?? "UUR";
}

// Cost-settings fields de "Kosten"-sectie van het productformulier nodig
// heeft: wat de tool-standaardtarieven zijn (om te tonen als het product
// niet afwijkt) en waar de link naar Kosteninstellingen naartoe wijst. Geeft
// de EFFECTIEVE waarden terug (via resolveCostSettings — accounthoudt
// rekening met "Gebruik accountinstelling" per veld), nooit de kolomwaarden
// rechtstreeks.
export async function getProductPricingSettings(toolId: string, company: AccountDefaults) {
  const costSettings = await prisma.costSettings.findUnique({
    where: { toolId },
    select: {
      arbeidEnabled: true,
      arbeidStapEenheid: true,
      gebruiktAccountArbeidTarief: true,
      arbeidTariefUur: true,
      arbeidTariefDagdeel: true,
      arbeidTariefDag: true,
      arbeidAfronden: true,
      transportEnabled: true,
      transportTarief: true,
      voorrijEnabled: true,
      gebruiktAccountVoorrijTarief: true,
      voorrijTarief: true,
      materiaalEnabled: true,
      gebruiktAccountBtw: true,
      btwPercentage: true,
    },
  });
  const effectief = costSettings
    ? resolveCostSettings(costSettings, company)
    : {
        arbeidEnabled: true,
        arbeidStapEenheid: "UUR" as const,
        arbeidTariefUur: company.standaardArbeidTariefUur,
        arbeidTariefDagdeel: 180,
        arbeidTariefDag: 360,
        arbeidAfronden: false,
        transportEnabled: true,
        transportTarief: 0,
        voorrijEnabled: true,
        voorrijTarief: company.standaardVoorrijTarief,
        materiaalEnabled: true,
        btwPercentage: company.standaardBtwPercentage,
      };
  return effectief;
}

// Performance-audit (Fase 2, P2.9): onderstaande vier functies stonden
// voorheen als losse prisma.*-aanroepen rechtstreeks in de betreffende
// page.tsx's — verplaatst hierheen voor consistentie met de rest van de DAL
// (alle andere dashboardpagina's lezen al via dal.ts).

// /dashboard — company-brede statistieken + laatste 5 aanvragen.
export async function getDashboardStats(companyId: string) {
  const [toolsCount, publishedTool, productsCount, leadsCount, nieuweLeadsCount, recenteLeads] = await Promise.all([
    prisma.tool.count({ where: { companyId, deletedAt: null } }),
    prisma.tool.findFirst({
      where: { companyId, deletedAt: null },
      orderBy: { createdAt: "asc" },
      select: { id: true, status: true },
    }),
    prisma.product.count({ where: { tool: { companyId } } }),
    prisma.lead.count({ where: { companyId } }),
    prisma.lead.count({ where: { companyId, status: "NIEUW" } }),
    prisma.lead.findMany({
      where: { companyId },
      orderBy: { createdAt: "desc" },
      take: 5,
      select: { id: true, naam: true, toolNaamSnapshot: true, status: true, totaalIndicatie: true, createdAt: true },
    }),
  ]);
  const heeftGepubliceerdeTool =
    publishedTool?.status === "GEPUBLICEERD" ||
    (await prisma.tool.count({ where: { companyId, deletedAt: null, status: "GEPUBLICEERD" } })) > 0;

  return { toolsCount, publishedTool, productsCount, leadsCount, nieuweLeadsCount, recenteLeads, heeftGepubliceerdeTool };
}

// /dashboard/tools — overzichtslijst van alle rekentools van een company.
export async function listToolsVoorCompany(companyId: string) {
  return prisma.tool.findMany({
    where: { companyId, deletedAt: null },
    orderBy: { order: "asc" },
    take: 200,
    include: { _count: { select: { products: true, leads: true } } },
  });
}

// /dashboard/tools/[toolId] — statistieken + laatste 5 aanvragen voor één tool.
export async function getToolOverzichtStats(toolId: string) {
  const [productenCount, leadsCount, recenteLeads] = await Promise.all([
    prisma.product.count({ where: { toolId } }),
    prisma.lead.count({ where: { toolId } }),
    prisma.lead.findMany({
      where: { toolId },
      orderBy: { createdAt: "desc" },
      take: 5,
      select: { id: true, naam: true, toolNaamSnapshot: true, status: true, totaalIndicatie: true, createdAt: true },
    }),
  ]);
  return { productenCount, leadsCount, recenteLeads };
}

// /dashboard/leads — de (Plus/Pro-only) aanvragenlijst plus de toolfilter.
export async function getLeadsPageData(companyId: string) {
  const [rawLeads, tools] = await Promise.all([
    // Audit-bevinding T-04 (kritiek): deze query had geen enkele grens en
    // laadt bij groei naar duizenden aanvragen steeds meer data op elk
    // bezoek. `take: 500` is een veilige, direct werkzame ondergrens (ruim
    // boven wat één company vandaag heeft) zonder de client-architectuur
    // (optimistische statuswijziging, Kanban-bord, KPI-afleiding — die
    // allemaal op de volledige, al-geladen lijst leunen) te moeten
    // herbouwen. Echte cursor-paginering met server-side KPI-aggregatie is
    // vervolgwerk zodra een company dit plafond daadwerkelijk nadert.
    prisma.lead.findMany({
      where: { companyId },
      include: {
        notities: { orderBy: { createdAt: "asc" } },
        offerte: true,
        offertesV2: {
          orderBy: { createdAt: "desc" },
          take: 1,
          select: { id: true, status: true, huidigeVersie: true, geldigTot: true, reactieGezien: true, nummer: true, akkoorden: { orderBy: { tijdstip: "desc" }, take: 1, select: { totaalInclCenten: true } }, gebeurtenissen: { orderBy: { createdAt: "asc" }, select: { soort: true, tekst: true, createdAt: true } } },
        },
        gebeurtenissen: { orderBy: { createdAt: "asc" }, select: { soort: true, tekst: true, createdAt: true } },
        facturen: {
          orderBy: { createdAt: "asc" },
          select: {
            id: true,
            nummer: true,
            type: true,
            status: true,
            totaalInclCenten: true,
            vervaldatum: true,
            inhoud: true,
            betalingen: { select: { bedragCenten: true } },
            creditnotas: { select: { status: true, totaalInclCenten: true } },
            gebeurtenissen: { orderBy: { createdAt: "asc" }, select: { soort: true, tekst: true, bedragCenten: true, createdAt: true } },
          },
        },
      },
      orderBy: { createdAt: "desc" },
      take: 500,
    }),
    // Voor het toolfilter hierboven de <LeadsView> — alleen niet-verwijderde
    // tools zijn te kiezen, een aanvraag van een inmiddels verwijderde tool blijft
    // gewoon zichtbaar in "Alle rekentools" via toolNaamSnapshot.
    prisma.tool.findMany({
      where: { companyId, deletedAt: null },
      orderBy: { order: "asc" },
      select: { id: true, naam: true, werkgebied: true },
    }),
  ]);
  return { rawLeads, tools };
}

// Wizard (stap 3): moet de hovenier zijn basistarieven nog eenmalig invullen,
// en mag hij de arbeidseenheid nog wisselen? Wisselen herinterpreteert de
// productiviteit van bestaande werkzaamheden (5 m² per uur != 5 m² per dag),
// dus zodra er al een werkzaamheid met productiviteit bestaat blijft de
// eenheid vastgezet.
export async function getBasisTarievenStatus(
  toolId: string,
  company: { standaardArbeidTariefUur: number; standaardVoorrijTarief: number }
) {
  const [cs, metProductiviteit] = await Promise.all([
    prisma.costSettings.findUnique({
      where: { toolId },
      select: {
        arbeidStapEenheid: true,
        arbeidTariefUur: true,
        arbeidTariefDagdeel: true,
        arbeidTariefDag: true,
        voorrijTarief: true,
        transportTarief: true,
      },
    }),
    prisma.product.count({ where: { toolId, productiviteit: { not: null } } }),
  ]);
  return {
    nogInstellen: zijnBasisTarievenNogDefault(cs, company),
    eenheidVergrendeld: metProductiviteit > 0,
  };
}

// De effectieve tarieven van een tool (kolomwaarden, opgelost met de
// bedrijfsstandaarden) voor "Mijn tarieven", het overzicht, de wizard en het
// bewerkscherm. CostSettings wordt bij het aanmaken van een tool al gemaakt;
// ontbreekt de rij toch, dan maken we 'm hier met de defaults.
export async function getToolCostSettings(
  toolId: string,
  company: { standaardArbeidTariefUur: number; standaardVoorrijTarief: number; standaardBtwPercentage: number; urenPerDagdeel: number; urenPerDag: number }
) {
  const cs =
    (await prisma.costSettings.findUnique({ where: { toolId } })) ??
    (await prisma.costSettings.create({ data: { toolId } }));
  return resolveCostSettings(cs, company);
}
