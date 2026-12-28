# Beveiligingsronde 28 december 2026

Branch `security/hardening`. Alles hieronder is in de code of in de lokale testomgeving gecontroleerd; op productie is niets uitgevoerd.

## Opgelost
| Onderwerp | Wat | Bewijs (test) |
|---|---|---|
| Publieke database-API | RLS aan op alle tabellen in `public` en geen rechten voor `anon`/`authenticated` (zes tabellen, o.a. `Factuur`, stonden open voor de publieke sleutel). Vaste `search_path` op onze functies. Migratie `20261228100000_beveiliging_rls`. | `app/lib/database-beveiliging.test.ts` |
| Mollie-webhook | Idempotent (advisory lock + controle op bestaand abonnement), bedrag en valuta tegen `PRIJZEN`, klant-id tegen het bedrijf, mislukte betalingen gelogd. | `app/lib/mollie-activeren.test.ts`, `app/api/mollie/webhook/route.test.ts` (nep-webhook activeert niets) |
| Misbruik | Snelheidslimiet in de database (inloggen per IP en per adres, registreren, wachtwoord vergeten, offerte-akkoord/vraag/afwijzen, aanvragen, AI-inrichting), honeypot-veld `website` op de aanvraag-API, mislukte logins gelogd (zonder gegevens). | `app/lib/rate-limit-db.test.ts` |
| Uploads | Type uit de inhoud (magic bytes), SVG met scripts/externe verwijzingen geweigerd, bucket beperkt tot afbeeldingen en pdf tot 10 MB. | `app/lib/afbeelding-controle.test.ts` |
| Links | Intrekken en herstellen van offerte- en factuurlinks (knop in beheer), verlooptermijn (offerte 12 maanden na geldigheid, factuur 24 maanden na factuurdatum). Migratie `20261228130000_link_intrekken`. | `e2e/security.spec.ts`, `app/lib/link-verloop.test.ts` |
| Headers | HSTS, Permissions-Policy, CSP-basis (`object-src 'none'`, `base-uri 'self'`, `frame-ancestors`), strengere CSP in Report-Only met meldingen naar `/api/csp-report`. Alleen `/t`, `/embed`, `/portaal` blijven insluitbaar. | `e2e/security.spec.ts` |
| Afhankelijkheden | Next.js 16.2.10 → 16.5.3 (kritiek advies), patch-updates van transitieve pakketten (kritiek: 0). | build, tsc, alle tests |
| Bedrijf A/B | Bestaande tests uitgebreid: B kan een link van A niet intrekken. | `e2e/security.spec.ts` |
| Prijs | Aangepast bedrag in de aanvraag wordt genegeerd: de server bewaart zijn eigen uitkomst. | `e2e/security.spec.ts` |

## Blijft open
- **Dependencies (hoog):** `@vercel/blob` (fix = major 3.x), `cheerio` (adviezen over transitieve pakketten, fix wijst naar een oudere versie) en `prisma`-CLI (build-tijd). Besluit nodig voor majors.
- **CSP voor scripts:** de strenge variant staat alleen in Report-Only. Pas afdwingen nadat `/api/csp-report` een tijd geen overtredingen meldt (inline scripts nodig nonce).
- **Captcha:** honeypot en limieten zijn actief; een echte captcha (bijv. Cloudflare Turnstile) vraagt sleutels die jij moet aanmaken.
- **Herstel van verwijderde producten en leads:** alleen rekentools hebben een soft delete (`deletedAt`). Leads en producten verwijderen blijft definitief.
- **AVG:** er is geen knop om een aanvraag (lead) te verwijderen of te anonimiseren en er is geen automatische bewaartermijn. Productbeslissing nodig (wat gebeurt met leads met offerte/factuur: fiscale bewaarplicht).
- **Zod:** niet elke server action gebruikt Zod; veel gebruiken domein-validatie (`valideer…`, `parse…`). Niet uitgebreid doorgelicht.
- **DNS-rebinding bij branding-URL:** controle gebeurt op de hostnaam vlak voor het ophalen; een pinning van het IP-adres is niet gedaan.
- **Twee tabbladen:** offerte en factuur gebruiken optimistic locking (`revisie`); andere schermen niet nagelopen.

## Back-ups en herstel
Ik kan de back-upinstelling van Supabase niet zien. Controleer in het dashboard onder Database → Backups of dagelijkse back-ups (en bij voorkeur Point-in-Time Recovery) aan staan. Herstellen: kies daar een tijdstip of back-up en start het herstel; het project is daarna tijdelijk niet bereikbaar. Test dit eens op een tijdelijk project.
