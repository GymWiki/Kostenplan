import type { JuridischDocument } from "./types";

// Cookies en vergelijkbare technieken die de code van Kostenplan echt gebruikt. Pas deze tekst aan als er een cookie of
// opslag in de browser bijkomt of verdwijnt, en werk daarna VERSIE en GELDIG_VANAF bij.
export const COOKIEVERKLARING: JuridischDocument = {
  titel: "Cookieverklaring Kostenplan",
  versie: "1.0.0",
  geldigVanaf: { iso: "2026-12-21", tekst: "21 december 2026" },
  secties: [
    {
      id: "kort",
      titel: "1. In het kort",
      niveau: 2,
      blokken: [
        { k: "p", t: "Kostenplan gebruikt alleen cookies en opslag in je browser die nodig zijn om de website en je account te laten werken. We gebruiken geen cookies om je te volgen en geen cookies voor reclame. Daarom vragen we geen toestemming met een cookiebanner." },
        { k: "p", t: "Meer over hoe we met persoonsgegevens omgaan, lees je in onze privacyverklaring." },
      ],
    },
    {
      id: "wat",
      titel: "2. Wat zijn cookies?",
      niveau: 2,
      blokken: [
        { k: "p", t: "Een cookie is een klein bestand dat je browser bewaart als je een website bezoekt. Een website kan ook gegevens bewaren in de opslag van je browser (localStorage en sessionStorage). Dat werkt op dezelfde manier en noemen we in deze verklaring vergelijkbare technieken." },
      ],
    },
    {
      id: "nodig",
      titel: "3. Cookies die we gebruiken",
      niveau: 2,
      blokken: [
        { k: "p", t: "Deze cookies zijn nodig om in te loggen en om te onthouden welk bedrijf je beheert. Ze worden alleen geplaatst als je een account hebt en inlogt." },
        {
          k: "tabel",
          kop: ["Naam", "Waarvoor", "Bewaartermijn"],
          rijen: [
            ["sb-…-auth-token", "Houdt je ingelogd in je account (van onze inlogdienst Supabase).", "Zolang je ingelogd blijft"],
            ["kostenplan_actief_bedrijf", "Onthoudt welk van je bedrijven je beheert.", "1 jaar"],
            ["kostenplan_admin_sessie", "Alleen voor medewerkers van Kostenplan die namens een klant meekijken voor support.", "4 uur"],
          ],
        },
      ],
    },
    {
      id: "opslag",
      titel: "4. Opslag in je browser",
      niveau: 2,
      blokken: [
        { k: "p", t: "Daarnaast bewaren we een paar instellingen in je browser. Deze gegevens blijven op je eigen apparaat en gaan niet naar ons toe." },
        {
          k: "tabel",
          kop: ["Naam", "Waarvoor", "Bewaartermijn"],
          rijen: [
            ["kp-thema", "Je keuze voor een lichte of donkere weergave van de website.", "Tot je het wist"],
            ["kostenplan:draft:v1", "Het concept van je rekentool als je die zonder account probeert, zodat je niets kwijtraakt.", "Tot je het wist"],
            ["kp:leads:v1", "Een aanvraag die je klant verstuurt terwijl de verbinding even wegvalt, zodat die later alsnog aankomt.", "Tot de aanvraag is verstuurd"],
            ["kp:sessies en kp:installatietip-weg", "Onthouden of we je de tip tonen om Kostenplan als app op je telefoon te zetten.", "Tot je het wist"],
            ["kp-tabel-… en andere instellingen van de editor", "Je voorkeuren in de rekentool-editor, zoals welke kolommen je ziet.", "Tot je het wist"],
            ["Tijdelijke opslag (sessionStorage)", "Een formulier of offerte die je bewerkt, zodat je niets kwijtraakt als je de pagina ververst.", "Tot je het tabblad sluit"],
          ],
        },
      ],
    },
    {
      id: "meten",
      titel: "5. Bezoeken meten",
      niveau: 2,
      blokken: [
        { k: "p", t: "We tellen bezoeken aan de website en aan rekentools zonder cookies, zonder je IP-adres en zonder je te herkennen. Daarom heb je hiervoor geen toestemming hoeven geven." },
      ],
    },
    {
      id: "derden",
      titel: "6. Cookies van andere partijen",
      niveau: 2,
      blokken: [
        { k: "p", t: "Als je betaalt voor een abonnement of inlogt met Google, ga je naar de website van Mollie of Google. Zij kunnen zelf cookies plaatsen. Daar hebben wij geen invloed op. Lees hun cookie- en privacyverklaring op hun eigen website." },
      ],
    },
    {
      id: "wissen",
      titel: "7. Cookies verwijderen of weigeren",
      niveau: 2,
      blokken: [
        { k: "p", t: "Je kunt cookies en opgeslagen gegevens altijd zelf verwijderen in de instellingen van je browser. Zonder de cookies uit onderdeel 3 kun je niet inloggen." },
      ],
    },
    {
      id: "vragen",
      titel: "8. Vragen?",
      niveau: 2,
      blokken: [
        { k: "p", t: "Heb je een vraag over deze verklaring? Mail naar legal@kostenplan.nl." },
      ],
    },
  ],
};
