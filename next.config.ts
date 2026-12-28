import type { NextConfig } from "next";

// Basisregels voor elke pagina. Geen plug-ins (object-src), geen vreemde <base> en alleen de eigen site als doel van formulieren
// op de beheerpagina's. Wie een pagina mag insluiten (frame-ancestors) verschilt per route.
const csp = (frameAncestors: string) => `object-src 'none'; base-uri 'self'; frame-ancestors ${frameAncestors};`;
// Strengere regels die we eerst alleen meten (Report-Only) zodat er niets stukgaat; overtredingen komen in het logboek (/api/csp-report).
const CSP_METEN =
  "default-src 'self'; script-src 'self' 'unsafe-inline' https://va.vercel-scripts.com; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https:; font-src 'self' data:; " +
  "connect-src 'self' https://*.supabase.co https://api.pdok.nl https://vitals.vercel-insights.com; frame-src 'self'; worker-src 'self' blob:; report-uri /api/csp-report;";
const VEILIG = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Strict-Transport-Security", value: "max-age=63072000" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()" },
  { key: "Content-Security-Policy-Report-Only", value: CSP_METEN },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // Headless Chromium voor de offerte-PDF (app/lib/offerte/pdf.ts): niet bundelen,
  // wel de binaire bestanden meenemen in de serverless functie.
  serverExternalPackages: ["@sparticuz/chromium", "playwright-core"],
  outputFileTracingIncludes: {
    "/api/offertes/**": ["./node_modules/@sparticuz/chromium/bin/**"],
    "/o/**": ["./node_modules/@sparticuz/chromium/bin/**"],
    "/f/**": ["./node_modules/@sparticuz/chromium/bin/**"],
    "/api/facturen/**": ["./node_modules/@sparticuz/chromium/bin/**"],
    "/dashboard/**": ["./node_modules/@sparticuz/chromium/bin/**"],
  },
  images: {
    // Performance-audit (Fase 2, P2.10): branding-logo's en offerte-
    // huisstijlafbeeldingen komen uit Supabase Storage (zie app/lib/
    // storage.ts, publieke URL's op <project-ref>.supabase.co) — vereist
    // voor next/image om ze te mogen optimaliseren/serveren.
    remotePatterns: [
      {
        protocol: "https",
        hostname: "*.supabase.co",
        pathname: "/storage/v1/object/public/**",
      },
    ],
  },
  experimental: {
    serverActions: {
      // Material-/extra-optie foto's zijn max 5MB (zie app/lib/storage.ts);
      // laat ruimte voor multipart-overhead boven op de bestandsgrootte.
      bodySizeLimit: "6mb",
    },
    // Client Router Cache: hergebruik een net bezochte dynamische route tot
    // 120s zonder nieuwe server-round-trip (auth-check + queries) — merkbaar
    // bij heen-en-weer navigeren tussen dashboardpagina's. Een Server Action
    // die revalidatePath aanroept (bijv. een leadstatus wijzigen) forceert
    // zelf alsnog een verse fetch van die specifieke route.
    staleTimes: {
      dynamic: 120,
    },
  },
  // Kostenplan is er alleen voor hoveniers: de oude vakgebied-pagina's (en het
  // overzicht) sturen permanent door naar de hoveniers-pagina.
  async redirects() {
    const oud = [
      "aannemers",
      "badkamerbedrijven",
      "bouwbedrijven",
      "elektriciens",
      "keukenbedrijven",
      "klusbedrijven",
      "kozijnen",
      "loodgieters",
      "schilders",
      "schuttingbedrijven",
      "stratenmakers",
    ];
    return [
      // De verplichte onboarding-stappen bestaan niet meer; oude links en bladwijzers gaan naar het dashboard.
      { source: "/onboarding/:pad*", destination: "/dashboard", permanent: false },
      { source: "/voor", destination: "/voor/hoveniers", permanent: true },
      ...oud.map((slug) => ({ source: `/voor/${slug}`, destination: "/voor/hoveniers", permanent: true })),
    ];
  },
  async headers() {
    return [
      // Alles behalve de pagina's die op andermans website mogen worden ingesloten (/t, /embed, /portaal) en de
      // statische laadscripts: niet in een frame van een andere site (clickjacking op dashboard en akkoordpagina).
      {
        source: "/((?!t/|embed/|portaal/|kp/|sw\\.js|embed-sw\\.js).*)",
        headers: [...VEILIG, { key: "X-Frame-Options", value: "SAMEORIGIN" }, { key: "Content-Security-Policy", value: csp("'self'") }],
      },
      {
        source: "/portaal/:slug*",
        headers: [...VEILIG, { key: "Content-Security-Policy", value: csp("*") }],
      },
      // Canonieke publieke tool-URL (/t/[bedrijfsslug]/[toolslug]) en het
      // toegespitste embed-endpoint (/embed/[toolId]) — beide moeten net als
      // de legacy /portaal/:slug* insluitbaar zijn in een iframe op een
      // willekeurige website van de klant.
      {
        source: "/t/:path*",
        headers: [...VEILIG, { key: "Content-Security-Policy", value: csp("*") }],
      },
      // Laadscript-versies zijn onveranderlijk (nieuwe versie = nieuw bestand),
      // dus eeuwig te cachen; de iframe-pagina's mogen overal ingesloten worden.
      {
        source: "/sw.js",
        headers: [
          { key: "Cache-Control", value: "no-cache" },
          { key: "Service-Worker-Allowed", value: "/" },
        ],
      },
      {
        source: "/embed-sw.js",
        headers: [
          { key: "Cache-Control", value: "no-cache" },
          { key: "Service-Worker-Allowed", value: "/embed/" },
        ],
      },
      {
        source: "/kp/:path*",
        headers: [
          { key: "Cache-Control", value: "public, max-age=31536000, immutable" },
          { key: "Access-Control-Allow-Origin", value: "*" },
        ],
      },
      {
        source: "/embed/:path*",
        headers: [
          ...VEILIG,
          { key: "Content-Security-Policy", value: csp("*") },
          // De pagina is voor iedereen gelijk (komt uit de gepubliceerde kopie):
          // 30 s vers op de CDN, daarna nog 5 minuten direct serveren terwijl op
          // de achtergrond ververst wordt. Een nieuwe publicatie is dus binnen
          // een minuut zichtbaar, en een haperende server merkt de bezoeker niet.
          { key: "Cache-Control", value: "public, max-age=0, s-maxage=30, stale-while-revalidate=300" },
        ],
      },
    ];
  },
};

export default nextConfig;
