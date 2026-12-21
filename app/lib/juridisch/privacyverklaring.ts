import type { JuridischDocument } from "./types";

// Bron: de aangeleverde pdf "Privacyverklaring Kostenplan" (versie 1.0.2, geldig vanaf 1 december 2026). De tekst staat hier als data; de pagina
// toont hem via JuridischDocumentWeergave. Wijzig de tekst alleen hier, en werk VERSIE en GELDIG_VANAF bij.
export const PRIVACYVERKLARING: JuridischDocument = {
  titel: "Privacyverklaring Kostenplan",
  versie: "1.0.2",
  geldigVanaf: { iso: "2026-12-01", tekst: "1 december 2026" },
  secties: [
  {
    "id": "wie-zijn-wij",
    "titel": "1. Wie zijn wij?",
    "niveau": 2,
    "blokken": [
      {
        "k": "p",
        "t": "Kostenplan is een handelsnaam van GymWiki, een eenmanszaak van P. Kluvers. Wij zijn verantwoordelijk voor de verwerking van de persoonsgegevens die in deze verklaring staan."
      },
      {
        "k": "def",
        "items": [
          [
            "Adres",
            "Celebesstraat 24, 8022 RA Zwolle"
          ],
          [
            "KvK-nummer",
            "97351911"
          ],
          [
            "E-mail voor privacyvragen",
            "legal@kostenplan.nl"
          ],
          [
            "Telefoon",
            "+31 6 49214508"
          ]
        ]
      }
    ]
  },
  {
    "id": "voor-wie",
    "titel": "2. Voor wie geldt deze verklaring?",
    "niveau": 2,
    "blokken": [
      {
        "k": "p",
        "t": "Deze verklaring geldt voor onze klanten (hoveniers en andere bedrijven met een account), bezoekers van onze website en mensen die contact met ons opnemen."
      },
      {
        "k": "p",
        "t": "Gebruik je als klant van een hovenier een rekentool die met Kostenplan is gemaakt? Dan is die hovenier verantwoordelijk voor jouw gegevens en verwerken wij ze alleen in zijn opdracht. Lees daarvoor de privacyverklaring van de hovenier. Wij gebruiken jouw gegevens niet voor onszelf, verkopen ze niet en benaderen je niet."
      }
    ]
  },
  {
    "id": "gegevens",
    "titel": "3. Welke gegevens gebruiken wij, waarvoor en hoe lang?",
    "niveau": 2,
    "blokken": [
      {
        "k": "tabel",
        "kop": [
          "Waarvoor",
          "Welke gegevens",
          "Grondslag (AVG)",
          "Bewaartermijn"
        ],
        "rijen": [
          [
            "Account aanmaken en de dienst leveren",
            "Naam, bedrijfsnaam, e-mailadres, wachtwoord (versleuteld), KvK- en btw-nummer, websiteadres, logo en huisstijlkleur, instellingen en rekentools",
            "Uitvoering van de overeenkomst",
            "12 maanden na het laatste gebruik van het account, of 12 maanden na het einde van een betaald abonnement"
          ],
          [
            "Inloggen met Google",
            "Naam, e-mailadres en profielfoto van je Google-account",
            "Uitvoering van de overeenkomst",
            "Zoals hierboven"
          ],
          [
            "Betalingen en administratie",
            "Naam, bedrijfsgegevens, abonnement, bedragen, betaalstatus",
            "Wettelijke verplichting (fiscale bewaarplicht)",
            "7 jaar"
          ],
          [
            "Support en contact",
            "Naam, e-mailadres, telefoonnummer en de inhoud van je bericht",
            "Uitvoering van de overeenkomst of gerechtvaardigd belang (vragen beantwoorden)",
            "12 maanden na afhandeling"
          ],
          [
            "Servicemeldingen",
            "E-mailadres",
            "Uitvoering van de overeenkomst",
            "Zolang je account bestaat"
          ],
          [
            "Nieuwsbrieven en aanbiedingen (nu nog niet, mogelijk in de toekomst)",
            "Naam en e-mailadres van klanten",
            "Gerechtvaardigd belang: klanten informeren over vergelijkbare diensten. Afmelden kan in elke e-mail",
            "Tot je je afmeldt"
          ],
          [
            "Vermelding als referentie",
            "Bedrijfsnaam en logo",
            "Gerechtvaardigd belang; bezwaar maken kan via legal@kostenplan.nl",
            "Tot je bezwaar maakt of tot het einde van de overeenkomst"
          ],
          [
            "Beveiliging en het oplossen van storingen",
            "IP-adres, browsergegevens, tijdstippen en foutmeldingen",
            "Gerechtvaardigd belang: een veilige, werkende dienst",
            "12 maanden"
          ]
        ]
      },
      {
        "k": "p",
        "t": "Gebruik je de proeftool zonder account, dan slaan wij niets op van wat je invult. Om je werk op te slaan maak je een account aan."
      }
    ]
  },
  {
    "id": "delen",
    "titel": "4. Met wie delen wij gegevens?",
    "niveau": 2,
    "blokken": [
      {
        "k": "p",
        "t": "Wij verkopen je gegevens niet. Wij delen ze alleen met partijen die nodig zijn om onze dienst te leveren, of als de wet ons daartoe verplicht. Met partijen die gegevens voor ons verwerken, hebben wij een verwerkersovereenkomst."
      },
      {
        "k": "tabel",
        "kop": [
          "Partij",
          "Waarvoor",
          "Waar staan de gegevens"
        ],
        "rijen": [
          [
            "Supabase Inc.",
            "Database, opslag, inloggen en e-mailmeldingen",
            "EU"
          ],
          [
            "Vercel Inc.",
            "Hosting van website en applicatie",
            "EU (Duitsland)"
          ],
          [
            "Moneybird B.V. en de betaaldienstverlener die Moneybird inschakelt",
            "Betalingen en facturen",
            "Nederland / EU"
          ],
          [
            "Anthropic PBC",
            "AI-functies (Claude), zoals het opstellen van conceptoffertes. Namen en contactgegevens van eindklanten gaan hier niet naartoe",
            "VS"
          ],
          [
            "Google",
            "Inloggen met Google. Google verwerkt die gegevens onder zijn eigen privacyverklaring",
            "VS / wereldwijd"
          ]
        ]
      }
    ]
  },
  {
    "id": "buiten-de-eu",
    "titel": "5. Gegevens buiten de Europese Unie",
    "niveau": 2,
    "blokken": [
      {
        "k": "p",
        "t": "Onze database en hosting staan in de EU. Supabase, Vercel en Anthropic zijn wel Amerikaanse bedrijven. Voor zover gegevens toch buiten de EU terechtkomen, gebeurt dat alleen met passende waarborgen: het EU-VS Data Privacy Framework of de standaardcontractbepalingen van de Europese Commissie. Een kopie van de waarborgen kun je opvragen via legal@kostenplan.nl."
      }
    ]
  },
  {
    "id": "kunstmatige-intelligentie",
    "titel": "6. Kunstmatige intelligentie",
    "niveau": 2,
    "blokken": [
      {
        "k": "p",
        "t": "Wij gebruiken Claude van Anthropic voor een aantal functies, zoals het opstellen van conceptoffertes. Daarbij sturen wij geen namen of contactgegevens van eindklanten naar Anthropic. Wij gebruiken een zakelijke versie waarbij ingevoerde gegevens volgens Anthropic niet worden gebruikt om AI-modellen te trainen. Een conceptofferte wordt altijd door de hovenier gecontroleerd voordat die wordt verstuurd. Er vindt geen geautomatiseerde besluitvorming plaats die rechtsgevolgen heeft voor jou of jou anderszins in aanmerkelijke mate treft."
      }
    ]
  },
  {
    "id": "beveiliging",
    "titel": "7. Beveiliging",
    "niveau": 2,
    "blokken": [
      {
        "k": "p",
        "t": "Wij beveiligen je gegevens met passende maatregelen. Alle verbindingen zijn versleuteld, de database wordt versleuteld opgeslagen in de EU, alleen de eigenaar van Kostenplan heeft beheerderstoegang en wij maken dagelijks back-ups. Tweestapsverificatie voor accounts voegen wij toe zodra die beschikbaar is. Verwijderde gegevens verdwijnen uiterlijk 6 maanden na verwijdering ook uit de back-ups."
      }
    ]
  },
  {
    "id": "jouw-rechten",
    "titel": "8. Jouw rechten",
    "niveau": 2,
    "blokken": [
      {
        "k": "p",
        "t": "Je hebt het recht om:"
      },
      {
        "k": "list",
        "items": [
          "je gegevens in te zien;",
          "onjuiste gegevens te laten corrigeren;",
          "je gegevens te laten verwijderen;",
          "de verwerking te laten beperken;",
          "bezwaar te maken tegen verwerking op basis van gerechtvaardigd belang, en altijd tegen direct marketing;",
          "je gegevens in een gangbaar bestandsformaat te ontvangen of te laten doorsturen (dataportabiliteit);",
          "gegeven toestemming in te trekken."
        ]
      },
      {
        "k": "p",
        "t": "Stuur je verzoek naar legal@kostenplan.nl. Wij reageren binnen één maand. Bij een ingewikkeld verzoek kan dat met maximaal twee maanden worden verlengd; dat laten wij je dan binnen de eerste maand weten. Om misbruik te voorkomen kunnen wij je vragen je identiteit aan te tonen. Wij vragen nooit om een kopie van je identiteitsbewijs met zichtbare foto of BSN."
      }
    ]
  },
  {
    "id": "klacht",
    "titel": "9. Klacht indienen",
    "niveau": 2,
    "blokken": [
      {
        "k": "p",
        "t": "Ben je niet tevreden over hoe wij met je gegevens omgaan? Laat het ons weten via legal@kostenplan.nl. Je hebt ook altijd het recht om een klacht in te dienen bij de Autoriteit Persoonsgegevens, via autoriteitpersoonsgegevens.nl."
      }
    ]
  },
  {
    "id": "cookies",
    "titel": "10. Cookies",
    "niveau": 2,
    "blokken": [
      {
        "k": "p",
        "t": "Welke cookies wij gebruiken, staat in onze cookieverklaring op kostenplan.nl/cookies."
      }
    ]
  },
  {
    "id": "wijzigingen",
    "titel": "11. Wijzigingen",
    "niveau": 2,
    "blokken": [
      {
        "k": "p",
        "t": "Wij kunnen deze privacyverklaring aanpassen. De datum en het versienummer bovenaan laten zien welke versie geldt. Bij belangrijke wijzigingen informeren wij klanten per e-mail."
      }
    ]
  }
],
};
