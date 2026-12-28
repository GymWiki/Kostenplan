# Landingspagina: ontwerpkaders

De lezer is de hovenier als ondernemer: weinig tijd, geen techneut. De pagina is rustig, zelfverzekerd en laat het product zien in plaats van erover te vertellen. Bron: `app/page.tsx`. Componenten en stijl: `app/components/landing-v2/`. Screenshots van de editor: `public/landing/`.

## Kopregel en definitie
- Kop: "Laat klanten zelf hun prijs berekenen". Subtitel in drie alinea's, de laatste vet: "Minder rekenwerk, meer concrete aanvragen".
- De definitiezin voor metadata, Organization-schema en footer staat in `app/lib/landing/feiten.ts` (`DEFINITIE`).
- Eén label voor aanmelden: **"Maak rekentool"** (header, hero, afsluiter, footer). Pakketknoppen heten "Begin" en "Kies".

## Secties
1. Hero: tekst links, rechts een beeld van de website van een fictieve hovenier met de rekentool, op een computerscherm en een telefoon (HTML/CSS, bedragen uit de echte rekenmotor met voorbeeldprijzen).
2. "Meer tijd voor je vak": drie kaarten (tijdsbesparing).
3. "In vier stappen staat je rekentool online": verticale tijdlijn (de volgorde is echt).
4. "Zo gemaakt, helemaal van jou": screenshots van de echte editor in een pc-scherm en een telefoon, plus wat de hovenier zelf instelt.
5. "Hij rekent op jouw site. Ook als jij niet werkt.": flow klant, aanvraag, offerte.
6. Prijzen (maand/jaar; prijzen uit `app/lib/subscription.ts`), vragen (`<details>`, ook in het JSON-LD), afsluiter met website-invulveld, uitleg over Google-gegevens (vereist voor de Google OAuth-verificatie), footer.

Ankers: `#zo-werkt-het`, `#editor`, `#aanvragen`, `#prijzen`, `#vragen`, plus per stap `#onderdelen`, `#prijzen-instellen`, `#huisstijl`, `#website-plaatsen`.

## Stijl
- Eigen tokens `--v2-*` in `landing-v2/v2.css`; licht en donker volgen de systeeminstelling. Het product (mockups) blijft licht, zoals de echte rekentool.
- Lettertypen: Schibsted Grotesk (tekst en koppen), Geist Mono (bedragen). Eén accent (bosgroen), één radiussysteem.
- Geen foto's en geen getekende illustraties; geen gedachtestreepjes in teksten.

## Beweging
Alleen CSS (`transform`, `translate`, `opacity`), uit bij `prefers-reduced-motion`. Hero-intro (kop direct, rest in volgorde), scroll-onthulling die alleen beweegt en niet vervaagt (zodat tekst altijd leesbaar blijft), lijnen die zich meetrekken, header-schaduw, hover, vloeiend openklappende vragen. Scroll-animaties werken waar de browser `animation-timeline` kent; elders staat alles direct zichtbaar.

## Controle (december 2026, productiebuild)
axe (WCAG 2.2 AA): 0 schendingen in licht, donker, desktop en mobiel. Lighthouse mobiel: toegankelijkheid 100, best practices 100, SEO 100, performance 88 tot 94, CLS 0, LCP 2,9 tot 3,8 s. Tests: `e2e/landing-secties.spec.ts`, `e2e/openbaar.spec.ts`, `app/lib/copy-regels.test.ts`.

## Open punten
- LCP onder 2,5 s: eventueel `display: "optional"` voor het lettertype in `landing-v2/fonts.ts`.
- Op mobiel staat "Inloggen" alleen in de footer (de header heeft geen menu).
- `TODO(Pieter)`: `sameAs` in `app/components/landing/landing-schema.tsx`, en de voorbeeldprijzen en werktempo's in `app/lib/presets/hovenier.ts`.
