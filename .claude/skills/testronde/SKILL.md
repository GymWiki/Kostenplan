---
name: testronde
description: Draait een volledige testronde met de vijf browser-agents (hovenier-starter, hovenier-ondernemer, particulier, qa-rekenaar, marktcriticus) op de lokale testomgeving en schrijft docs/tests/ronde-[n].md met GO/NO-GO. Met een agentnaam erachter draait alleen die agent. Wijzigt nooit app-code.
---

# /testronde [agentnaam]

Argument: leeg = alle vijf agents na elkaar; of één van `hovenier-starter`, `hovenier-ondernemer`, `particulier`, `qa-rekenaar`, `marktcriticus`.

Regels: wijzig **geen app-code**. Nooit productie (kostenplan.nl) of productiedata. Er is **één gedeelde browser**: start agents na elkaar, nooit tegelijk. Lees ook `docs/test-agents-regels.md`.

## 1. Omgeving starten en veiligheidscheck
Stop meteen (met uitleg aan de gebruiker) als een van deze niet klopt.

```bash
cd <repo>
# Alles op test? De lokale testomgeving zet dit zelf; controleer het in scripts/test/start-env.sh.
grep -E 'DATABASE_URL|DIRECT_URL|MOLLIE_API_KEY|BREVO' scripts/test/start-env.sh
env | grep -E '^(DATABASE_URL|DIRECT_URL|MOLLIE_API_KEY|BREVO_API_KEY|NEXT_PUBLIC_SUPABASE_URL)=' | sed -E 's/(=.{12}).*/\1…/'
```
- `DATABASE_URL` moet naar `127.0.0.1`/`localhost` wijzen (poort 5433), nooit naar supabase.co of een andere host.
- `MOLLIE_API_KEY` moet met `test_` beginnen (of de dummy uit `start-env.sh`); `live_` = stop.
- `BREVO_API_KEY` mag niet gezet zijn (mails worden dan niet verstuurd) of moet een sandbox zijn; anders stop.
- `NEXT_PUBLIC_SUPABASE_URL` moet `http://127.0.0.1:54321` zijn (de nep-Supabase).
Start/reset daarna: `bash scripts/test/start-env.sh` (bouwt ~4 minuten; wacht in de achtergrond tot `http://localhost:3200/login` antwoordt) of, als hij al draait, `bash scripts/test/reset-db.sh`. Testdata: `test-results/seed.json`. Testgebruikers: `hovenier-a1..a3@test.kostenplan.nl` (Pro), `b` (Gratis), `nieuw`, wachtwoord `Testwachtwoord1!`.
Controleer dat de Playwright MCP-server beschikbaar is (tools `mcp__playwright__browser_*`). Zo niet: meld dat `.mcp.json` (Windows, `cmd /c`) hier niet draait en stop; de bestaande Node-agents (`npm run test:agents`) zijn het alternatief.

## 2. Agents draaien (na elkaar)
Per agent het Agent-tool met `subagent_type` = agentnaam en deze prompt (vul in):
> Base-URL http://localhost:3200. Ronde <n>. Testaccount: <adres> / Testwachtwoord1!. <Specifiek per agent: zie hieronder>. Houd je aan je rol en je regels; lever een tekstrapport.

Volgorde en wat je meegeeft:
1. `hovenier-starter`: geen account (hij maakt zelf een nieuw testadres aan). Viewport 390.
2. `hovenier-ondernemer`: `hovenier-a2@test.kostenplan.nl` (Pro). Publieke tool-URL staat in `test-results/seed.json`.
3. `particulier`: de publieke tool-URL van a2 uit `seed.json` en een testadres (8011AB 5). Voor stap 5 (offerte accepteren): haal de offertelink na de ondernemer-ronde uit de testdatabase (`psql -h 127.0.0.1 -p 5433 -U postgres kp`, tabel van de offerte-tokens) en geef die mee.
4. `qa-rekenaar`: gebruikers `a1` en `b`. Geef de lijst van de drie bekende bugs mee (ronde 1) en `docs/tests/` van de vorige ronde als vergelijking.
5. `marktcriticus`: geen account; alleen de lokale site en het web.

Sla elk rapport letterlijk op in `docs/tests/ronde-<n>/<agent>.md` (de agents schrijven zelf geen bestanden). Screenshots staan in de MCP-uitvoermap; kopieer de genoemde bestanden naar `docs/tests/ronde-<n>/screens/`.

## 3. Samenvoegen en reproduceren
- Voeg dubbele bevindingen samen (zelfde scherm + zelfde oorzaak); noem alle agents die het zagen.
- **Reproduceer elke P0 en P1 zelf** (browser of testdatabase). Niet te reproduceren = degradeer naar "onbevestigd" en tel niet mee voor GO.
- Check de drie bekende bugs (ronde 1): offerteregels op EUR 0 / alles in "Materiaal- en overige kosten"; alleen de eerste materiaalcategorie telt mee; "Vraag toevoegen" op mobiel een leeg scherm. Status per bug: bestaat nog / opgelost / niet meer te testen (bijv. niet meer gebouwd).
- Niets verzinnen: wat niet getest is of nog niet gebouwd is, zo opnemen.

## 4. Rapport `docs/tests/ronde-<n>.md`
`n` = hoogste bestaande nummer in `docs/tests/` + 1 (begin bij 1). Opbouw:
1. **GO / NO-GO** bovenaan, met de reden in twee regels. **GO alleen als**: 0 bevestigde P0/P1; alle berekeningen kloppen (qa-rekenaar, tot op de cent); agents 1, 2 en 3 hun opdracht zonder hulp afronden; geen datalek tussen bedrijven.
2. **Top 10 fixes** op impact (aantal klanten dat het raakt x ernst), elk met ernst, scherm en bron-agent(s).
3. **Scores 1-10** voor *begrijpelijk*, *bruikbaar*, *onderscheidend*: elk met een cijfer en bewijs (verwijs naar bevindingen/citaten; geen cijfer zonder bewijs). Onderscheidend komt uit de marktcriticus.
4. **Verschil met de vorige ronde**: scores, opgeloste en nieuwe bevindingen (bij ronde 1: "geen vorige ronde").
5. **Alle bevindingen** (P0, P1, P2) in het formaat scherm / stappen / verwacht / gebeurd / screenshot / ernst / agents / gereproduceerd (ja/nee).
6. **Status bekende bugs**, **niet getest** (met reden) en **gebruikte testaccounts**.

Sluit af met een korte samenvatting aan de gebruiker: GO/NO-GO, aantal P0/P1/P2, top 3 fixes en het pad van het rapport.
