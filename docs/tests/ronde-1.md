# Testronde 1 — 28 december 2026

**Uitkomst: NO-GO** (1 bevestigde P1, en de agents 1 en 2 zijn niet volledig doorlopen).
Reden: het adres dat de klant in de rekentool invult komt niet in de offerte en factuur, waardoor de hovenier het opnieuw moet typen en de factuur niet definitief kan maken. Alle bedragen die ik naliep klopten, en er is geen data van bedrijf A zichtbaar voor bedrijf B.

## Hoe is dit getest (eerlijk)
- Lokale testomgeving (database, nep-Supabase, nep-PDOK, dummy Mollie-sleutel, geen mail). Geen productie, geen echte betaling of mail.
- De Playwright MCP draait hier niet (Linux-container, `.mcp.json` is voor Windows). Daarom heb ik de rollen zelf gespeeld met een echte Chromium via `scripts/test/agent-lib.js`; de vijf subagents zijn **niet** gestart. Er is dus geen onafhankelijke "hovenier zonder computerkennis"-beoordeling en geen marktonderzoek.
- Bereik: 134 paginaladingen (publiek + dashboard, mobiel en desktop), de klantflow, offerte-flow, factuur, gastflow, registratie, publiceren, en een datalek-check. Eerder deze sessie: tsc, 1112 unit-tests en de volledige e2e-suite (472 geslaagd; 1 bekende, al eerder falende test).
- Scripts en schermafbeeldingen staan niet in de repository, behalve drie bewijs-afbeeldingen in `docs/tests/ronde-1/screens/`.

## Bekende bugs uit de opdracht
| Bug | Status |
|---|---|
| Offerteregels op € 0, alles onder "Materiaal- en overige kosten" | **Niet meer te zien.** Offerte 2026-0001 toont per onderdeel materiaal en arbeid met bedragen; de controlelijst zegt "Alle regels hebben een bedrag". Getest met onderdelen met één materiaalkeuze. |
| Alleen de eerste materiaalcategorie telt mee | **Niet in de browser getest.** De testdata heeft geen onderdeel met twee categorieën, en de nieuwe editor kent één materiaallijst. De 149 prijs-unittests slagen. |
| "Vraag toevoegen" in de bouwer geeft op mobiel een leeg scherm | **Niet meer te reproduceren.** De bouwer bestaat niet meer; "Blok toevoegen → Extra vraag aan de klant" werkt op 390 px. |

## Bevindingen
### P1
**1. Klantadres gaat verloren tussen rekentool, offerte en factuur**
- Scherm: `/dashboard/leads/<id>/offerte` en `/dashboard/facturen/<id>`.
- Stappen: klant vult in de rekentool 8011 AB 5 in en verstuurt een aanvraag ("Test Klant"). Hovenier: Aanvragen → kaart → Aanvraag afhandelen → Offerte maken.
- Verwacht: adres Voorstraat 5, 8011 AB Zwolle onder de klantnaam.
- Gebeurd: er staat het grijze voorbeeld "Adres klant". De aanvraag bevat het adres wél (`locatie` in de opgeslagen aanvraag). Op de factuur meldt de controle "Het adres van de klant ontbreekt (straat, postcode en plaats)" en het definitief maken is geblokkeerd tot de hovenier het zelf typt.
- Ernst: P1 omdat dit de belofte "bespaart tijd" raakt en een factuur blokkeert. Gereproduceerd: ja. Bewijs: `screens/offerte-adres-klant.png`.

### P2
**2. Gast-wizard stap 3: het tarief staat al ingevuld**
- Scherm: `/probeer`, stap 3. Het veld bevat echt "180" (geen placeholder), in donkere tekst. Wie typt, krijgt "180180" en de fout "Vul een bedrag in". Wie niets doet, krijgt €180 als eigen tarief. Bewijs: `screens/gast-stap3-tarief.png`.

**3. Gratis-rekentool uit de testdata staat op "Live" terwijl hij niet bereikbaar is**
- Hovenier B (Gratis): dashboard zegt "Live op je website" en "Gepubliceerd: zichtbaar voor iedereen via de publieke link", maar `/t/bakker-b/mijn-rekentool-b` en de embed geven 404 (bedoeld gedrag sinds #130). Komt door oude testdata; echte Gratis-gebruikers zijn er niet, maar de status zou "Voorbeeld" moeten zeggen.

**4. Rode foutmeldingen staan er al voordat je iets typt**
- Editor → onderdeel → Blok toevoegen → Extra vraag: "Geef de vraag een naam." en "Vul een bedrag in (0 mag ook)." staan direct zichtbaar bij een lege nieuwe vraag.

**5. "uw" en "u" in de bevestiging aan de klant, "je" in de rest van de rekentool**
- Na versturen: "Bedankt voor uw aanvraag! Wij nemen binnen 24 uur contact met u op." terwijl de tool zelf "je" gebruikt. Offerte met "u" is passend. Bewijs: `screens/klant-bevestiging.png`.

**6. De gast-editor opent op het tabblad "Voorbeeld"**
- Na "Maak mijn rekentool" moet je eerst op "Bewerken" tikken om iets te kunnen wijzigen. Dit is een observatie, geen bewezen afhaker.

## Berekeningen (2 van de 10 gevraagde scenario's)
| Scenario | Met de hand | Rekentool | Aanvraag | Offerte (scherm) | Factuur |
|---|---|---|---|---|---|
| 20 m² klinkers (€ 55) + 12 m Douglas schutting (€ 85); arbeid € 45/uur, 5 m/uur…; voorrijkosten € 35 per onderdeel | 1100 + 1020 + arbeid 90 + 108 + voorrijkosten 70 = 2.388,00 excl.; btw 501,48; **2.889,48** | 2.889,48 | 2.889,48 | 2.889,48 | 2.889,48 |
| 12 m Douglas schutting alleen, minimumbedrag € 1.500 incl. btw | 1020 + 108 + 35 = 1.163,00; btw 244,23 = 1.407,23 < 1.500 → aanvulling 76,67 excl. | 1.500,00 (subtotaal 1.239,67; btw 260,33) | niet doorlopen | niet doorlopen | niet doorlopen |

Niet gedaan: KOR, btw 9%, graszoden per m², meerdere materiaalcategorieën, bandbreedte, PDF-teksten naast het scherm. Offerteregels staan incl. btw; het totaal klopt met "Totaal incl. btw".

## Datalek tussen bedrijven
Ingelogd als hovenier B en C (Gratis) geprobeerd te openen: tool, uiterlijk, lead/offerte en factuur van hovenier A via hun id. Resultaat: tool-URL's leiden terug naar het eigen overzicht, lead en factuur geven "Pagina niet gevonden". Geen data zichtbaar. Niet getest: wijzigen via directe aanroep (server actions), PDF-links, embed met rauwe ids.

## Flow die wel werkte
Klant: adres → onderdelen → prijs → foute invoer (leeg, ongeldig e-mailadres) → versturen → bevestiging. Hovenier: aanvraag verschijnt in Aanvragen (0,6 km) → offerte (checklist klopt, "Kostenplan verstuurt zelf niets") → "Ja, verstuurd" → klant opent `/o/<token>` op 390 px → akkoord met naam + vinkje → "Getekende PDF" → hovenier maakt "Eén factuur voor het totaal". Publieke offerte- en factuurlinks (alle statussen uit de testdata) geven 200; concept geeft 404 zoals bedoeld. Registratie met e-mail en wachtwoord brengt je in het dashboard met een startscherm. Gratis publiceren geeft de melding "Publiceren kan met Plus en Pro".

## Top 10 fixes (op impact)
1. Neem het klantadres uit de aanvraag over in offerte en factuur (P1).
2. Gast-wizard stap 3: laat het veld leeg met 180 als placeholder (P2).
3. Toon een Gratis-tool als "Voorbeeld" in plaats van "Live" (P2).
4. Toon foutmeldingen in "Extra vraag" pas na typen of opslaan (P2).
5. Maak de klantbevestiging "je" (P2).
6. Test de meerdere-materiaalcategorieën-bug in de browser met een testproduct (ontbreekt in de testdata).
7. Voeg testdata toe: een Plus-gebruiker, een onderdeel met twee materiaalcategorieën, KOR en 9%-btw.
8. Voer de vijf subagents uit op Windows met Playwright MCP, zodat er een onafhankelijke beoordeling komt (Henk, Sanne, Marcel, marktcriticus).
9. Test een echte Mollie-testbetaling en echte mail met een eigen `test_`-sleutel en testinbox.
10. Ronde 2: repareer 1–5 en herhaal.

## Scores (1–10, met bewijs)
Alleen op wat ik zelf zag; geen oordeel van een echte beginner of van de markt.
- **Begrijpelijk: 7.** De klantflow en de offerte-flow zijn in gewone taal ("Kostenplan verstuurt zelf niets: jij stuurt de offerte…") en de controlelijst voor het versturen helpt. Aftrek: het vooraf ingevulde tarief (bevinding 2), foutmeldingen vóór invoer (4), jargon "dagdeel" in de wizard.
- **Bruikbaar: 6.** De keten aanvraag → offerte → akkoord → factuur werkt met kloppende bedragen, maar het klantadres moet opnieuw worden getypt en blokkeert de factuur (1).
- **Onderscheidend: niet beoordeeld.** Er is geen marktonderzoek gedaan (marktcriticus niet gedraaid); een cijfer zou niet onderbouwd zijn.
- Verschil met vorige ronde: geen vorige ronde.

## Niet getest of niet gebouwd
- Echte Mollie-betaling en abonnementswissel (alleen dummy-sleutel); echte e-mailbezorging; echte PDOK (nep-antwoorden).
- Plus/Pro-limieten (5 rekentools, embed alleen Pro) via directe aanroep; alleen de Gratis-publiceerblokkade is gezien.
- Branding via website-URL (geen internet), "Laat ons het voor je doen" tot en met uitvoering, KOR, 9% btw, creditnota-flow, planning.
- Admin-omgeving en testomgeving op productie.
- De PDF-bestanden zelf (offerte en factuur).

## Testaccounts
`hovenier-a1` (Pro, De Vries), `b` en `c` (Gratis), `nieuw`, een eigen nieuw account (`henk+ronde@example.com`); wachtwoord `Testwachtwoord1!`. Alleen testdata.

## Opmerking over de omgeving
In deze nieuwe container ontbraken de Postgres-map en de Supabase-schema's `auth` en `storage`; ik heb die lokaal aangemaakt voordat de migraties draaiden. Dat hoort in `scripts/test/start-env.sh` te staan als je dit vaker wilt herhalen.
