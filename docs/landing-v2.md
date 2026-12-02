# Landingspagina v2 (`/nieuw`, branch `ui/landing-v2`)

Voorstel voor een nieuwe homepage. Nieuwe bestanden: `app/nieuw/`, `app/components/landing-v2/`, `public/nieuw/`. De huidige homepage en andere pagina's zijn niet aangepast. Hergebruikt (ongewijzigd): `LandingSchema`, `WebsiteInvoer`, `Logo`, feiten en prijzen uit `app/lib/landing/feiten.ts` en `app/lib/subscription.ts`.

## Ontwerpkeuzes
- Licht en donker via eigen tokens (`--v2-*` in `app/nieuw/v2.css`). Het product (mockups) blijft licht, zoals de echte rekentool.
- Eén accent (bosgroen), één radiussysteem, één label per actie ("Maak rekentool").
- Animaties alleen CSS (`transform`/`opacity`/`translate`), uit bij `prefers-reduced-motion`. Scroll-animaties werken in browsers met `animation-timeline`; elders staat alles direct zichtbaar.
- Hero-beeld en editor-sectie zijn statische beelden: hero is HTML/CSS (bedragen uit de echte rekenmotor), editor zijn screenshots van de echte gast-editor (`public/nieuw/`).

## Controle (december 2026)
- axe (WCAG 2.2 AA + best practices), licht/donker, desktop/mobiel, met FAQ open en prijzen op jaar: 0 schendingen.
- Lighthouse mobiel (productiebuild): toegankelijkheid 100, best practices 100, performance 86-94, CLS 0, LCP 3,0-3,9 s (huidige homepage 2,6-2,9 s). SEO 61 alleen door `noindex` (zie hieronder).
- Toetsenbord: logische volgorde, overal zichtbare focus, FAQ en Per jaar bedienbaar met Enter.
- Geen horizontale overflow op 320 tot 1920 px. Alle 17 interne links geven 200.

## Te doen bij livegang
1. In `app/nieuw/page.tsx`: `robots: { index: false }` verwijderen en de pagina naar `app/page.tsx` verplaatsen (canonical staat al op `/`).
2. De e2e-test `e2e/landing-secties.spec.ts` bijwerken naar de nieuwe secties (kopvolgorde, ankers `zo-werkt-het`, `prijzen`, `vragen`, `editor`).
3. Ankers uit de oude pagina behouden of doorverwijzen: `#aanvragen`, `#huisstijl`, `#werkzaamheden`.
4. Overweeg `display: "optional"` voor het lettertype (`app/nieuw/fonts.ts`) als de LCP onder 2,5 s moet.
5. Metadata/zoekbeschrijving noemt nog "Gratis proberen."; pas aan als dat niet meer past bij de knoptekst.
6. Op mobiel staat "Inloggen" alleen in de footer (de header heeft geen menu).
