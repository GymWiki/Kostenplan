import type { JuridischDocument } from "./types";

// Bron: de aangeleverde pdf "Algemene voorwaarden Kostenplan" (versie 1.0.2, geldig vanaf 1 december 2026). De tekst staat hier als data; de pagina
// toont hem via JuridischDocumentWeergave. Wijzig de tekst alleen hier, en werk VERSIE en GELDIG_VANAF bij.
export const ALGEMENE_VOORWAARDEN: JuridischDocument = {
  titel: "Algemene voorwaarden Kostenplan",
  versie: "1.0.2",
  geldigVanaf: { iso: "2026-12-01", tekst: "1 december 2026" },
  secties: [
  {
    "id": "artikel-1",
    "titel": "Artikel 1 – Gegevens van Kostenplan",
    "niveau": 2,
    "blokken": [
      {
        "k": "p",
        "t": "Kostenplan is een handelsnaam van GymWiki, een eenmanszaak van P. Kluvers."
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
            "Btw-identificatienummer",
            "NL005266843B58"
          ],
          [
            "E-mail",
            "info@kostenplan.nl (support) en legal@kostenplan.nl (juridische en privacyzaken)"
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
    "id": "artikel-2",
    "titel": "Artikel 2 – Definities",
    "niveau": 2,
    "blokken": [
      {
        "k": "p",
        "t": "In deze voorwaarden betekenen de volgende begrippen:"
      },
      {
        "k": "def",
        "items": [
          [
            "Kostenplan",
            "GymWiki, handelend onder de naam Kostenplan."
          ],
          [
            "Klant",
            "de natuurlijke persoon of rechtspersoon die handelt in de uitoefening van een beroep of bedrijf en een Account aanmaakt."
          ],
          [
            "Dienst",
            "de online software van Kostenplan waarmee de Klant Rekentools maakt, publiceert en Aanvragen ontvangt, inclusief alle bijbehorende functies."
          ],
          [
            "Account",
            "de persoonlijke omgeving van de Klant in de Dienst."
          ],
          [
            "Abonnement",
            "het Gratis-, Plus- of Pro-abonnement, per maand of per jaar."
          ],
          [
            "Rekentool",
            "een prijscalculator die de Klant met de Dienst maakt en via een link of insluitcode deelt."
          ],
          [
            "Eindklant",
            "een klant of potentiële klant van de Klant die een Rekentool gebruikt."
          ],
          [
            "Aanvraag of Lead",
            "de gegevens die een Eindklant via een Rekentool verstuurt."
          ],
          [
            "Klantgegevens",
            "alle gegevens die de Klant of zijn Eindklanten in de Dienst invoeren, waaronder prijzen, teksten, logo's en Leads."
          ],
          [
            "Werkdag",
            "maandag tot en met vrijdag, behalve Nederlandse officiële feestdagen."
          ]
        ]
      }
    ]
  },
  {
    "id": "artikel-3",
    "titel": "Artikel 3 – Toepasselijkheid en akkoord",
    "niveau": 2,
    "blokken": [
      {
        "k": "clause",
        "nr": "3.1",
        "t": "Deze voorwaarden gelden voor elk aanbod van Kostenplan, elke overeenkomst met Kostenplan en elk gebruik van de Dienst."
      },
      {
        "k": "clause",
        "nr": "3.2",
        "t": "De Klant gaat akkoord met deze voorwaarden door bij het aanmaken van een Account het vakje voor akkoord aan te vinken. De voorwaarden zijn vóór het akkoord in te zien en als pdf te downloaden en op te slaan."
      },
      {
        "k": "clause",
        "nr": "3.3",
        "t": "De verwerkersovereenkomst (bijlage 1) is een bijlage bij en onderdeel van deze voorwaarden. Bij strijd tussen beide gaat de verwerkersovereenkomst voor, voor zover het de verwerking van persoonsgegevens betreft."
      },
      {
        "k": "clause",
        "nr": "3.4",
        "t": "Algemene voorwaarden of inkoopvoorwaarden van de Klant gelden niet."
      },
      {
        "k": "clause",
        "nr": "3.5",
        "t": "Is een bepaling nietig of wordt die vernietigd, dan blijven de overige bepalingen gelden. De betreffende bepaling wordt dan vervangen door een geldige bepaling die zo dicht mogelijk bij de bedoeling ervan ligt."
      }
    ]
  },
  {
    "id": "artikel-4",
    "titel": "Artikel 4 – Alleen voor zakelijke gebruikers",
    "niveau": 2,
    "blokken": [
      {
        "k": "clause",
        "nr": "4.1",
        "t": "De Dienst is uitsluitend bedoeld voor zakelijke gebruikers. Door een Account aan te maken verklaart de Klant dat hij handelt in de uitoefening van een beroep of bedrijf."
      },
      {
        "k": "clause",
        "nr": "4.2",
        "t": "Blijkt dat een Klant een consument is, dan mag Kostenplan het Account direct beëindigen. Al betaalde bedragen voor de resterende periode worden dan terugbetaald."
      }
    ]
  },
  {
    "id": "artikel-5",
    "titel": "Artikel 5 – Account",
    "niveau": 2,
    "blokken": [
      {
        "k": "clause",
        "nr": "5.1",
        "t": "De Klant registreert zich met een e-mailadres en wachtwoord, of via inloggen met Google. De Klant zorgt dat zijn gegevens juist en actueel zijn."
      },
      {
        "k": "clause",
        "nr": "5.2",
        "t": "De Klant houdt zijn inloggegevens geheim en is verantwoordelijk voor al het gebruik dat via zijn Account plaatsvindt. Vermoedt de Klant misbruik, dan meldt hij dat direct aan Kostenplan."
      },
      {
        "k": "clause",
        "nr": "5.3",
        "t": "Zodra Kostenplan tweestapsverificatie aanbiedt, kan Kostenplan het gebruik daarvan verplicht stellen."
      }
    ]
  },
  {
    "id": "artikel-6",
    "titel": "Artikel 6 – De Dienst",
    "niveau": 2,
    "blokken": [
      {
        "k": "clause",
        "nr": "6.1",
        "t": "Met de Dienst maakt de Klant online Rekentools waarmee Eindklanten een prijsindicatie berekenen en een Aanvraag versturen. Afhankelijk van het Abonnement kan de Klant de Rekentool in zijn eigen huisstijl tonen, op zijn eigen website insluiten en conceptoffertes opstellen."
      },
      {
        "k": "clause",
        "nr": "6.2",
        "t": "Kostenplan spant zich in om de Dienst 24 uur per dag, 7 dagen per week beschikbaar te houden, maar garandeert geen ononderbroken beschikbaarheid. Onderhoud en updates kunnen de Dienst tijdelijk onbereikbaar maken. Gepland onderhoud kondigt Kostenplan waar mogelijk vooraf aan."
      },
      {
        "k": "clause",
        "nr": "6.3",
        "t": "Kostenplan mag de Dienst verder ontwikkelen en functies wijzigen. Tijdens een lopende betaalde periode haalt Kostenplan geen kernfuncties van het afgenomen Abonnement weg zonder de Klant de kans te geven kosteloos op te zeggen met terugbetaling van het resterende deel."
      }
    ]
  },
  {
    "id": "artikel-7",
    "titel": "Artikel 7 – Abonnementen, looptijd en opzegging",
    "niveau": 2,
    "blokken": [
      {
        "k": "clause",
        "nr": "7.1",
        "t": "Kostenplan biedt een Gratis-, Plus- en Pro-abonnement aan. De inhoud en prijs staan op de prijzenpagina van de website op het moment dat de Klant het Abonnement afsluit."
      },
      {
        "k": "clause",
        "nr": "7.2",
        "t": "Het Gratis-abonnement is kosteloos. Kostenplan mag de inhoud ervan wijzigen of het beëindigen, met een aankondiging van minimaal 30 dagen."
      },
      {
        "k": "clause",
        "nr": "7.3",
        "t": "Voor de betaalde Abonnementen is er geen proefperiode. De Klant kan de Dienst eerst uitproberen met het Gratis-abonnement."
      },
      {
        "k": "clause",
        "nr": "7.4",
        "t": "Maandabonnement. Een maandabonnement loopt per kalendermaand (van de eerste tot en met de laatste dag van de maand) en wordt telkens automatisch met één kalendermaand verlengd. De Klant kan opzeggen met een opzegtermijn van één maand, tegen het einde van een kalendermaand."
      },
      {
        "k": "clause",
        "nr": "7.5",
        "t": "Jaarabonnement. Een jaarabonnement heeft een looptijd van 12 maanden en wordt daarna telkens automatisch met 12 maanden verlengd. De Klant kan opzeggen tot uiterlijk één maand vóór het einde van de lopende looptijd."
      },
      {
        "k": "clause",
        "nr": "7.6",
        "t": "De Klant zegt op via het dashboard in zijn Account of per e-mail aan info@kostenplan.nl. Kostenplan bevestigt de opzegging per e-mail."
      },
      {
        "k": "clause",
        "nr": "7.7",
        "t": "Bij tussentijdse opzegging of beëindiging door de Klant wordt al betaald abonnementsgeld niet terugbetaald, ook niet gedeeltelijk. De Klant houdt toegang tot het einde van de betaalde periode."
      },
      {
        "k": "clause",
        "nr": "7.8",
        "t": "Overstappen. Een overstap naar een hoger Abonnement gaat direct in. Het al betaalde bedrag voor de lopende periode wordt verrekend met de prijs van het nieuwe Abonnement. Een overstap naar een lager Abonnement gaat in bij de volgende abonnementsperiode."
      },
      {
        "k": "clause",
        "nr": "7.9",
        "t": "Heeft de Klant na een overstap naar een lager Abonnement meer Rekentools of onderdelen dan dat Abonnement toestaat, dan worden de overtollige Rekentools of onderdelen verborgen en niet meer gepubliceerd. Ze worden niet verwijderd. Bij een nieuwe overstap naar een hoger Abonnement zijn ze weer beschikbaar, met inachtneming van de bewaartermijnen in artikel 14."
      }
    ]
  },
  {
    "id": "artikel-8",
    "titel": "Artikel 8 – Prijzen en betaling",
    "niveau": 2,
    "blokken": [
      {
        "k": "clause",
        "nr": "8.1",
        "t": "Alle prijzen staan op de prijzenpagina van de website. Kostenplan maakt gebruik van de kleineondernemersregeling (KOR) en brengt daarom geen btw in rekening. Vervalt de KOR, dan brengt Kostenplan vanaf dat moment btw in rekening bovenop de prijzen en kondigt dit minimaal één maand vooraf aan."
      },
      {
        "k": "clause",
        "nr": "8.2",
        "t": "Betaalde Abonnementen worden per periode vooraf betaald. Betalen kan met iDEAL, creditcard of SEPA-incasso, via de betaalomgeving van Moneybird. Betalen op factuur is niet mogelijk. De Klant ontvangt een digitaal betaalbewijs of een digitale factuur."
      },
      {
        "k": "clause",
        "nr": "8.3",
        "t": "Mislukt een betaling of wordt een incasso gestorneerd, dan mag Kostenplan het Account direct blokkeren. Tijdens de blokkade zijn de betaalde functies niet beschikbaar en kunnen de Rekentools offline zijn. Na volledige betaling heft Kostenplan de blokkade zo snel mogelijk op. Kostenplan mag de wettelijke handelsrente en buitengerechtelijke incassokosten in rekening brengen."
      },
      {
        "k": "clause",
        "nr": "8.4",
        "t": "Kostenplan mag prijzen wijzigen en kondigt dat minimaal één maand vooraf aan per e-mail. Een prijswijziging geldt voor een maandabonnement vanaf de ingangsdatum, en voor een jaarabonnement vanaf de eerstvolgende verlenging. Gaat de Klant niet akkoord met een prijsverhoging, dan mag hij opzeggen tegen de datum waarop die ingaat."
      }
    ]
  },
  {
    "id": "artikel-9",
    "titel": "Artikel 9 – Regels voor gebruik",
    "niveau": 2,
    "blokken": [
      {
        "k": "clause",
        "nr": "9.1",
        "t": "De Klant gebruikt de Dienst niet op een manier die in strijd is met de wet, deze voorwaarden of de rechten van anderen. De Klant mag in elk geval niet:"
      },
      {
        "k": "list",
        "items": [
          "misleidende of onrechtmatige inhoud publiceren via een Rekentool;",
          "inbreuk maken op intellectuele-eigendomsrechten van anderen;",
          "de Dienst gebruiken om ongevraagde berichten (spam) te versturen;",
          "virussen of schadelijke code verspreiden, of proberen beveiliging te omzeilen;",
          "de Dienst geautomatiseerd uitlezen (scrapen), overbelasten, kopiëren of terugvertalen naar broncode (reverse engineering);",
          "de Dienst doorverkopen of aan derden ter beschikking stellen buiten de normale functies om."
        ]
      },
      {
        "k": "clause",
        "nr": "9.2",
        "t": "Handelt de Klant in strijd met dit artikel, dan mag Kostenplan inhoud verwijderen, het Account blokkeren of de overeenkomst direct beëindigen, zonder terugbetaling en zonder aansprakelijk te zijn voor schade."
      }
    ]
  },
  {
    "id": "artikel-10",
    "titel": "Artikel 10 – Verantwoordelijkheid voor prijzen, offertes en Eindklanten",
    "niveau": 2,
    "blokken": [
      {
        "k": "clause",
        "nr": "10.1",
        "t": "De Klant bepaalt zelf de prijzen, tarieven, werktijden en teksten in zijn Rekentools en is verantwoordelijk voor de juistheid daarvan. Voorbeeldprijzen van Kostenplan zijn alleen een startpunt; de Klant controleert en past ze aan."
      },
      {
        "k": "clause",
        "nr": "10.2",
        "t": "De uitkomst van een Rekentool is een indicatie en geen bindend aanbod. De Rekentool toont standaard een melding waarin dat staat. De Klant verwijdert die melding niet en maakt haar niet onduidelijk."
      },
      {
        "k": "clause",
        "nr": "10.3",
        "t": "De Klant is verantwoordelijk voor de naleving van de regels die gelden tegenover zijn Eindklanten, zoals het tonen van prijzen inclusief btw aan consumenten en de wettelijke informatieplichten."
      },
      {
        "k": "clause",
        "nr": "10.4",
        "t": "Conceptoffertes, ook die met behulp van AI zijn opgesteld, controleert de Klant voordat hij ze verstuurt. Een offerte die de Klant verstuurt, is een offerte van de Klant."
      },
      {
        "k": "clause",
        "nr": "10.5",
        "t": "Een overeenkomst tussen de Klant en een Eindklant komt alleen tussen hen tot stand. Kostenplan is daarbij geen partij."
      },
      {
        "k": "clause",
        "nr": "10.6",
        "t": "De Klant informeert Eindklanten over het gebruik van hun persoonsgegevens, onder meer via zijn eigen privacyverklaring. Kostenplan stelt daarvoor een standaardtekst beschikbaar (bijlage 2)."
      },
      {
        "k": "clause",
        "nr": "10.7",
        "t": "De Klant vrijwaart Kostenplan voor alle aanspraken van Eindklanten en andere derden die verband houden met de prijzen, offertes, teksten en afspraken van de Klant, of met zijn gebruik van de Dienst in strijd met deze voorwaarden of de wet."
      }
    ]
  },
  {
    "id": "artikel-11",
    "titel": "Artikel 11 – Gebruik van AI",
    "niveau": 2,
    "blokken": [
      {
        "k": "clause",
        "nr": "11.1",
        "t": "Sommige functies van de Dienst gebruiken kunstmatige intelligentie (AI), waaronder Claude van Anthropic, bijvoorbeeld bij het opstellen van conceptoffertes."
      },
      {
        "k": "clause",
        "nr": "11.2",
        "t": "Uitkomsten van AI kunnen fouten of onvolledigheden bevatten. Kostenplan geeft geen garantie op de juistheid ervan. De Klant controleert de uitkomsten altijd voordat hij ze gebruikt."
      },
      {
        "k": "clause",
        "nr": "11.3",
        "t": "Kostenplan gebruikt AI-diensten op zakelijke voorwaarden waarbij ingevoerde gegevens volgens de aanbieder niet worden gebruikt om AI-modellen te trainen. Kostenplan stuurt geen persoonsgegevens van Eindklanten, zoals namen en contactgegevens, naar AI-diensten."
      }
    ]
  },
  {
    "id": "artikel-12",
    "titel": "Artikel 12 – Intellectueel eigendom",
    "niveau": 2,
    "blokken": [
      {
        "k": "clause",
        "nr": "12.1",
        "t": "Alle intellectuele-eigendomsrechten op de Dienst, waaronder de software, het ontwerp, de functies, de sjablonen en de voorbeeldprijzen, berusten bij Kostenplan of haar licentiegevers."
      },
      {
        "k": "clause",
        "nr": "12.2",
        "t": "De Klant krijgt voor de duur van zijn Abonnement een niet-exclusief en niet-overdraagbaar recht om de Dienst te gebruiken binnen deze voorwaarden."
      },
      {
        "k": "clause",
        "nr": "12.3",
        "t": "Klantgegevens, waaronder de Leads, blijven eigendom van de Klant. De Klant geeft Kostenplan toestemming om Klantgegevens te gebruiken voor zover nodig om de Dienst te leveren. Dit omvat het automatisch ophalen van het logo en de huisstijlkleur van de website die de Klant opgeeft."
      },
      {
        "k": "clause",
        "nr": "12.4",
        "t": "De Klant garandeert dat hij de rechten heeft op de logo's, afbeeldingen en teksten die hij in de Dienst gebruikt, en vrijwaart Kostenplan voor aanspraken van derden daarover."
      },
      {
        "k": "clause",
        "nr": "12.5",
        "t": "Bij het Gratis-abonnement toont de Rekentool de vermelding \"Powered by Kostenplan\". De Klant verwijdert of verbergt die niet."
      },
      {
        "k": "clause",
        "nr": "12.6",
        "t": "Kostenplan mag suggesties en feedback van de Klant vrij gebruiken om de Dienst te verbeteren."
      }
    ]
  },
  {
    "id": "artikel-13",
    "titel": "Artikel 13 – Vermelding als referentie",
    "niveau": 2,
    "blokken": [
      {
        "k": "clause",
        "nr": "13.1",
        "t": "Kostenplan mag de bedrijfsnaam en het logo van de Klant als referentie op haar website tonen."
      },
      {
        "k": "clause",
        "nr": "13.2",
        "t": "Wil de Klant dat niet, dan meldt hij dat per e-mail aan legal@kostenplan.nl. Kostenplan verwijdert de vermelding dan binnen 14 dagen."
      }
    ]
  },
  {
    "id": "artikel-14",
    "titel": "Artikel 14 – Gegevens, bewaartermijnen, back-ups en export",
    "niveau": 2,
    "blokken": [
      {
        "k": "clause",
        "nr": "14.1",
        "t": "Voor Leads en andere persoonsgegevens die Kostenplan namens de Klant verwerkt, geldt de verwerkersovereenkomst (bijlage 1)."
      },
      {
        "k": "clause",
        "nr": "14.2",
        "t": "Leads worden 12 maanden na ontvangst automatisch verwijderd."
      },
      {
        "k": "clause",
        "nr": "14.3",
        "t": "Een Account en alle bijbehorende Klantgegevens worden verwijderd zodra het Account 12 maanden niet is gebruikt. Na beëindiging van een betaald Abonnement worden de gegevens 12 maanden na het einde ervan verwijderd, tenzij het Account in die periode weer wordt gebruikt."
      },
      {
        "k": "clause",
        "nr": "14.4",
        "t": "De Klant kan zijn Leads op elk moment via het dashboard exporteren naar Excel. De Klant is zelf verantwoordelijk om gegevens die hij langer wil bewaren tijdig te exporteren."
      },
      {
        "k": "clause",
        "nr": "14.5",
        "t": "Kostenplan maakt dagelijks back-ups. Daarnaast maakt Kostenplan wekelijkse en vierwekelijkse back-ups, waarna de kleinere back-ups uit die periode worden verwijderd. Verwijderde gegevens verdwijnen daardoor uiterlijk 6 maanden na verwijdering ook uit de back-ups. Back-ups zijn bedoeld voor herstel bij storingen en niet als archief voor de Klant."
      },
      {
        "k": "clause",
        "nr": "14.6",
        "t": "Factuur- en betaalgegevens bewaart Kostenplan 7 jaar, omdat de wet dat verplicht."
      }
    ]
  },
  {
    "id": "artikel-15",
    "titel": "Artikel 15 – Aansprakelijkheid",
    "niveau": 2,
    "blokken": [
      {
        "k": "clause",
        "nr": "15.1",
        "t": "Kostenplan is alleen aansprakelijk voor directe schade die het gevolg is van een toerekenbare tekortkoming in de nakoming van de overeenkomst."
      },
      {
        "k": "clause",
        "nr": "15.2",
        "t": "De aansprakelijkheid is per gebeurtenis beperkt tot het bedrag dat de Klant in de drie maanden vóór de schadeveroorzakende gebeurtenis aan Kostenplan heeft betaald. Een reeks samenhangende gebeurtenissen geldt als één gebeurtenis."
      },
      {
        "k": "clause",
        "nr": "15.3",
        "t": "Kostenplan is nooit aansprakelijk voor:"
      },
      {
        "k": "list",
        "items": [
          "indirecte schade en gevolgschade, waaronder gederfde winst, gemiste omzet of opdrachten en schade door bedrijfsstagnatie;",
          "schade door onjuiste prijzen, prijsindicaties, berekeningen of offertes;",
          "schade door uitkomsten van AI die de Klant niet heeft gecontroleerd;",
          "aanspraken van Eindklanten of andere derden;",
          "verlies van gegevens die de Klant had kunnen exporteren."
        ]
      },
      {
        "k": "clause",
        "nr": "15.4",
        "t": "De beperkingen in dit artikel gelden niet bij opzet of bewuste roekeloosheid van Kostenplan."
      },
      {
        "k": "clause",
        "nr": "15.5",
        "t": "Aansprakelijkheid ontstaat alleen als de Klant Kostenplan direct en schriftelijk in gebreke stelt, met een redelijke termijn om de tekortkoming te herstellen. De Klant meldt schade schriftelijk binnen 20 Werkdagen nadat hij die heeft ontdekt of redelijkerwijs had kunnen ontdekken. Na die termijn vervalt het recht op schadevergoeding."
      }
    ]
  },
  {
    "id": "artikel-16",
    "titel": "Artikel 16 – Overmacht",
    "niveau": 2,
    "blokken": [
      {
        "k": "clause",
        "nr": "16.1",
        "t": "Kostenplan is niet aansprakelijk als zij haar verplichtingen niet kan nakomen door overmacht. Onder overmacht valt ook een storing bij hosting-, AI- of betaalpartijen, internet- of stroomstoringen, cyberaanvallen en ziekte van de eigenaar."
      },
      {
        "k": "clause",
        "nr": "16.2",
        "t": "Duurt de overmacht langer dan 30 dagen, dan mogen beide partijen de overeenkomst beëindigen. De Klant krijgt dan het al betaalde bedrag voor de resterende periode terug."
      }
    ]
  },
  {
    "id": "artikel-17",
    "titel": "Artikel 17 – Blokkeren en beëindigen door Kostenplan",
    "niveau": 2,
    "blokken": [
      {
        "k": "clause",
        "nr": "17.1",
        "t": "Kostenplan mag het Account blokkeren of de overeenkomst direct beëindigen als de Klant niet betaalt, deze voorwaarden overtreedt, failliet gaat of zijn bedrijf beëindigt."
      },
      {
        "k": "clause",
        "nr": "17.2",
        "t": "Kostenplan mag de overeenkomst ook zonder reden opzeggen, met een opzegtermijn van één maand. De Klant krijgt dan het al betaalde bedrag voor de resterende periode terug."
      },
      {
        "k": "clause",
        "nr": "17.3",
        "t": "Na het einde van de overeenkomst stopt de toegang tot het Account en werken de Rekentools niet meer. Voor de gegevens gelden de termijnen in artikel 14."
      }
    ]
  },
  {
    "id": "artikel-18",
    "titel": "Artikel 18 – Support en klachten",
    "niveau": 2,
    "blokken": [
      {
        "k": "clause",
        "nr": "18.1",
        "t": "De Klant kan vragen en klachten sturen naar info@kostenplan.nl."
      },
      {
        "k": "clause",
        "nr": "18.2",
        "t": "Kostenplan reageert binnen 14 dagen. Klanten met een Pro-abonnement krijgen voorrang en een reactie binnen 3 Werkdagen."
      }
    ]
  },
  {
    "id": "artikel-19",
    "titel": "Artikel 19 – Vertrouwelijkheid",
    "niveau": 2,
    "blokken": [
      {
        "k": "p",
        "t": "Kostenplan en de Klant houden vertrouwelijke informatie van de ander geheim. Dit geldt ook na het einde van de overeenkomst. Informatie is vertrouwelijk als dat is aangegeven of als dat uit de aard ervan volgt."
      }
    ]
  },
  {
    "id": "artikel-20",
    "titel": "Artikel 20 – Wijziging van de voorwaarden",
    "niveau": 2,
    "blokken": [
      {
        "k": "clause",
        "nr": "20.1",
        "t": "Kostenplan mag deze voorwaarden wijzigen. Wijzigingen worden minimaal 30 dagen voor de ingangsdatum per e-mail of in het dashboard aangekondigd."
      },
      {
        "k": "clause",
        "nr": "20.2",
        "t": "Gaat de Klant niet akkoord met een wijziging die in zijn nadeel is, dan mag hij opzeggen tegen de ingangsdatum, met terugbetaling van het al betaalde bedrag voor de resterende periode. Gebruikt de Klant de Dienst na de ingangsdatum, dan geldt dat als akkoord."
      }
    ]
  },
  {
    "id": "artikel-21",
    "titel": "Artikel 21 – Overdracht",
    "niveau": 2,
    "blokken": [
      {
        "k": "p",
        "t": "Kostenplan mag de overeenkomst overdragen aan een rechtsopvolger, bijvoorbeeld bij omzetting van de eenmanszaak in een besloten vennootschap of bij verkoop van de onderneming. De Klant geeft daarvoor nu al toestemming. Kostenplan informeert de Klant over een overdracht."
      }
    ]
  },
  {
    "id": "artikel-22",
    "titel": "Artikel 22 – Toepasselijk recht en geschillen",
    "niveau": 2,
    "blokken": [
      {
        "k": "clause",
        "nr": "22.1",
        "t": "Op deze voorwaarden en alle overeenkomsten met Kostenplan is uitsluitend Nederlands recht van toepassing."
      },
      {
        "k": "clause",
        "nr": "22.2",
        "t": "Geschillen worden voorgelegd aan de bevoegde rechter van de rechtbank Overijssel, tenzij de wet dwingend een andere rechter aanwijst."
      }
    ]
  },
  {
    "id": "bijlage-1",
    "titel": "Bijlage 1 – Verwerkersovereenkomst",
    "niveau": 2,
    "blokken": [
      {
        "k": "p",
        "t": "Bijlage bij de algemene voorwaarden van Kostenplan – versie 1.0.2, geldig vanaf 1 december 2026"
      }
    ]
  },
  {
    "id": "bijlage-1-artikel-1",
    "titel": "Artikel 1 – Partijen en rollen",
    "niveau": 3,
    "blokken": [
      {
        "k": "clause",
        "nr": "1.1",
        "t": "Deze verwerkersovereenkomst is gesloten tussen de Klant als verwerkingsverantwoordelijke en Kostenplan (GymWiki, KvK 97351911) als verwerker, in de zin van de Algemene verordening gegevensbescherming (AVG)."
      },
      {
        "k": "clause",
        "nr": "1.2",
        "t": "Deze overeenkomst hoort bij de algemene voorwaarden van Kostenplan en wordt samen daarmee aanvaard. Begrippen met een hoofdletter hebben de betekenis uit de algemene voorwaarden of de AVG."
      },
      {
        "k": "clause",
        "nr": "1.3",
        "t": "Deze overeenkomst loopt zolang Kostenplan persoonsgegevens namens de Klant verwerkt."
      }
    ]
  },
  {
    "id": "bijlage-1-artikel-2",
    "titel": "Artikel 2 – Onderwerp",
    "niveau": 3,
    "blokken": [
      {
        "k": "p",
        "t": "Kostenplan verwerkt persoonsgegevens van Eindklanten namens de Klant om de Dienst te leveren. Welke gegevens, van wie, waarvoor en hoe lang staat in bijlage A."
      }
    ]
  },
  {
    "id": "bijlage-1-artikel-3",
    "titel": "Artikel 3 – Instructies",
    "niveau": 3,
    "blokken": [
      {
        "k": "clause",
        "nr": "3.1",
        "t": "Kostenplan verwerkt de persoonsgegevens alleen op instructie van de Klant. De algemene voorwaarden, deze overeenkomst en het gebruik van de functies van de Dienst door de Klant gelden als instructie."
      },
      {
        "k": "clause",
        "nr": "3.2",
        "t": "Kostenplan gebruikt de persoonsgegevens niet voor eigen doeleinden. Kostenplan verkoopt ze niet en benadert Eindklanten niet voor eigen commerciële doeleinden."
      },
      {
        "k": "clause",
        "nr": "3.3",
        "t": "Vindt Kostenplan dat een instructie in strijd is met de AVG, dan meldt zij dat direct aan de Klant."
      },
      {
        "k": "clause",
        "nr": "3.4",
        "t": "Moet Kostenplan gegevens verstrekken op grond van een wettelijke plicht, dan informeert zij de Klant daarover vooraf, tenzij de wet dat verbiedt."
      }
    ]
  },
  {
    "id": "bijlage-1-artikel-4",
    "titel": "Artikel 4 – Geheimhouding",
    "niveau": 3,
    "blokken": [
      {
        "k": "p",
        "t": "Kostenplan houdt de persoonsgegevens geheim. Iedereen die namens Kostenplan toegang heeft tot de gegevens, is tot geheimhouding verplicht."
      }
    ]
  },
  {
    "id": "bijlage-1-artikel-5",
    "titel": "Artikel 5 – Beveiliging",
    "niveau": 3,
    "blokken": [
      {
        "k": "p",
        "t": "Kostenplan neemt passende technische en organisatorische maatregelen om de persoonsgegevens te beveiligen tegen verlies en onrechtmatige verwerking. De maatregelen staan in bijlage B. Kostenplan mag ze aanpassen, zolang het beveiligingsniveau niet lager wordt."
      }
    ]
  },
  {
    "id": "bijlage-1-artikel-6",
    "titel": "Artikel 6 – Subverwerkers",
    "niveau": 3,
    "blokken": [
      {
        "k": "clause",
        "nr": "6.1",
        "t": "De Klant geeft Kostenplan algemene toestemming om subverwerkers in te schakelen. De huidige subverwerkers staan in bijlage C."
      },
      {
        "k": "clause",
        "nr": "6.2",
        "t": "Kostenplan informeert de Klant minimaal 30 dagen vooraf over een nieuwe of vervangende subverwerker. Heeft de Klant daar gegronde bezwaren tegen, dan mag hij de overeenkomst opzeggen tegen de datum waarop de wijziging ingaat, met terugbetaling van het al betaalde bedrag voor de resterende periode."
      },
      {
        "k": "clause",
        "nr": "6.3",
        "t": "Kostenplan legt subverwerkers minimaal dezelfde verplichtingen op als in deze overeenkomst staan."
      }
    ]
  },
  {
    "id": "bijlage-1-artikel-7",
    "titel": "Artikel 7 – Doorgifte buiten de EER",
    "niveau": 3,
    "blokken": [
      {
        "k": "p",
        "t": "Kostenplan geeft persoonsgegevens alleen door naar een land buiten de Europese Economische Ruimte als daarvoor passende waarborgen gelden. Dat zijn het EU-VS Data Privacy Framework of de standaardcontractbepalingen van de Europese Commissie."
      }
    ]
  },
  {
    "id": "bijlage-1-artikel-8",
    "titel": "Artikel 8 – Rechten van betrokkenen",
    "niveau": 3,
    "blokken": [
      {
        "k": "clause",
        "nr": "8.1",
        "t": "Kostenplan helpt de Klant om verzoeken van Eindklanten te beantwoorden, zoals verzoeken om inzage, correctie of verwijdering."
      },
      {
        "k": "clause",
        "nr": "8.2",
        "t": "Ontvangt Kostenplan zo'n verzoek rechtstreeks, dan stuurt zij het door naar de Klant en beantwoordt het niet zelf, tenzij de Klant daar opdracht voor geeft."
      }
    ]
  },
  {
    "id": "bijlage-1-artikel-9",
    "titel": "Artikel 9 – Datalekken",
    "niveau": 3,
    "blokken": [
      {
        "k": "clause",
        "nr": "9.1",
        "t": "Kostenplan meldt een inbreuk in verband met persoonsgegevens (datalek) zonder onredelijke vertraging aan de Klant, en uiterlijk binnen 48 uur nadat zij het lek heeft ontdekt."
      },
      {
        "k": "clause",
        "nr": "9.2",
        "t": "De melding bevat, voor zover bekend: wat er is gebeurd, welke gegevens en hoeveel betrokkenen het betreft, de mogelijke gevolgen en de maatregelen die Kostenplan heeft genomen of voorstelt."
      },
      {
        "k": "clause",
        "nr": "9.3",
        "t": "De Klant beslist of het lek moet worden gemeld aan de Autoriteit Persoonsgegevens of aan betrokkenen. Kostenplan verleent daarbij medewerking."
      }
    ]
  },
  {
    "id": "bijlage-1-artikel-10",
    "titel": "Artikel 10 – Medewerking en controle",
    "niveau": 3,
    "blokken": [
      {
        "k": "clause",
        "nr": "10.1",
        "t": "Kostenplan helpt de Klant, voor zover redelijk, bij een gegevensbeschermingseffectbeoordeling (DPIA) of een vraag van de toezichthouder."
      },
      {
        "k": "clause",
        "nr": "10.2",
        "t": "Kostenplan geeft de Klant op verzoek de informatie die nodig is om aan te tonen dat zij deze overeenkomst naleeft."
      },
      {
        "k": "clause",
        "nr": "10.3",
        "t": "De Klant mag maximaal één keer per jaar een audit laten uitvoeren door een onafhankelijke deskundige met geheimhoudingsplicht. De Klant kondigt de audit minimaal 30 dagen vooraf aan en draagt de kosten."
      }
    ]
  },
  {
    "id": "bijlage-1-artikel-11",
    "titel": "Artikel 11 – Bewaren en verwijderen",
    "niveau": 3,
    "blokken": [
      {
        "k": "clause",
        "nr": "11.1",
        "t": "Op instructie van de Klant verwijdert Kostenplan Leads automatisch 12 maanden na ontvangst. De Klant kan Leads eerder verwijderen, of via het dashboard exporteren naar Excel."
      },
      {
        "k": "clause",
        "nr": "11.2",
        "t": "Na het einde van de overeenkomst verwijdert Kostenplan de persoonsgegevens volgens artikel 14 van de algemene voorwaarden. Tot die tijd kan de Klant zijn gegevens exporteren."
      },
      {
        "k": "clause",
        "nr": "11.3",
        "t": "Uit back-ups verdwijnen verwijderde gegevens uiterlijk 6 maanden na verwijdering, door de vaste vervanging van back-ups."
      }
    ]
  },
  {
    "id": "bijlage-1-artikel-12",
    "titel": "Artikel 12 – Aansprakelijkheid",
    "niveau": 3,
    "blokken": [
      {
        "k": "p",
        "t": "Voor de aansprakelijkheid onder deze overeenkomst geldt artikel 15 van de algemene voorwaarden."
      }
    ]
  },
  {
    "id": "bijlage-a",
    "titel": "Bijlage A – Beschrijving van de verwerking",
    "niveau": 3,
    "blokken": [
      {
        "k": "tabel",
        "kop": [
          "Onderdeel",
          "Beschrijving"
        ],
        "rijen": [
          [
            "Betrokkenen",
            "Eindklanten van de Klant die een Rekentool gebruiken en een Aanvraag versturen"
          ],
          [
            "Persoonsgegevens",
            "Naam, e-mailadres, telefoonnummer, projectgegevens (gekozen diensten, afmetingen, materialen, prijsindicatie), eventuele toelichting van de Eindklant [en adres, als de Rekentool daarom vraagt]"
          ],
          [
            "Bijzondere persoonsgegevens",
            "Geen"
          ],
          [
            "Doel",
            "Aanvragen ontvangen en opslaan, tonen in het dashboard van de Klant, conceptoffertes opstellen en de Klant op de hoogte brengen van nieuwe Aanvragen"
          ],
          [
            "Bewaartermijn",
            "12 maanden na ontvangst, of korter als de Klant de gegevens eerder verwijdert"
          ],
          [
            "Locatie",
            "Europese Unie, met uitzondering van de subverwerkers in bijlage C met een waarborg"
          ]
        ]
      }
    ]
  },
  {
    "id": "bijlage-b",
    "titel": "Bijlage B – Beveiligingsmaatregelen",
    "niveau": 3,
    "blokken": [
      {
        "k": "list",
        "items": [
          "Alle verbindingen met de Dienst zijn versleuteld (https/TLS).",
          "De database wordt versleuteld opgeslagen bij de hostingpartij in de EU.",
          "Elke Klant ziet alleen de gegevens uit zijn eigen Account.",
          "Toegang tot de productieomgeving is beperkt tot de eigenaar van Kostenplan.",
          "Accounts zijn beveiligd met een wachtwoord of inloggen via Google.",
          "Tweestapsverificatie wordt toegevoegd zodra die beschikbaar is.",
          "Dagelijkse, wekelijkse en vierwekelijkse back-ups, zodat gegevens na een storing kunnen worden hersteld.",
          "Leads worden na 12 maanden automatisch verwijderd (dataminimalisatie).",
          "Software en onderdelen worden regelmatig bijgewerkt."
        ]
      }
    ]
  },
  {
    "id": "bijlage-c",
    "titel": "Bijlage C – Subverwerkers",
    "niveau": 3,
    "blokken": [
      {
        "k": "p",
        "t": "Persoonsgegevens van Eindklanten worden niet naar AI-diensten gestuurd."
      },
      {
        "k": "tabel",
        "kop": [
          "Subverwerker",
          "Taak",
          "Locatie",
          "Waarborg bij doorgifte"
        ],
        "rijen": [
          [
            "Supabase Inc.",
            "Database, opslag, inloggen en e-mailmeldingen over nieuwe Aanvragen",
            "EU",
            "Gegevens staan in de EU; voor eventuele toegang vanuit de VS: standaardcontractbepalingen"
          ],
          [
            "Vercel Inc.",
            "Hosting van website en applicatie",
            "EU (Duitsland)",
            "Gegevens staan in de EU; voor eventuele toegang vanuit de VS: Data Privacy Framework en/of standaardcontractbepalingen"
          ]
        ]
      }
    ]
  },
  {
    "id": "bijlage-2",
    "titel": "Bijlage 2 – Standaard privacyteksten voor hoveniers",
    "niveau": 2,
    "blokken": [
      {
        "k": "p",
        "t": "Deze teksten stelt Kostenplan beschikbaar aan hoveniers. Zet tekst 1 als vaste regel onder de verzendknop van de rekentool; de hovenier vult zijn eigen naam en link in. Tekst 2 neemt de hovenier op in zijn eigen privacyverklaring. Een vinkje voor toestemming is niet nodig, omdat de gegevens worden gebruikt om op de aanvraag te reageren."
      }
    ]
  },
  {
    "id": "tekst-1",
    "titel": "Tekst 1 – In de rekentool, onder de verzendknop",
    "niveau": 3,
    "blokken": [
      {
        "k": "citaat",
        "t": "Met je aanvraag geef je je gegevens aan [bedrijfsnaam hovenier]. Die gebruikt ze om je aanvraag te behandelen en contact met je op te nemen. De rekentool wordt geleverd door Kostenplan, dat je gegevens alleen in opdracht van [bedrijfsnaam hovenier] verwerkt. Lees meer in de [privacyverklaring van bedrijfsnaam hovenier]."
      }
    ]
  },
  {
    "id": "tekst-2",
    "titel": "Tekst 2 – Voor de privacyverklaring van de hovenier",
    "niveau": 3,
    "blokken": [
      {
        "k": "citaat",
        "t": "Prijscalculator en offerteaanvragen. Op onze website kun je met een rekentool een prijsindicatie berekenen en een offerte aanvragen. Daarbij vragen wij je naam, e-mailadres en telefoonnummer, en de gegevens van je project, zoals afmetingen en materialen. Wij gebruiken deze gegevens om je aanvraag te behandelen, je een offerte te sturen en contact met je op te nemen. De grondslag daarvoor is het nemen van stappen op jouw verzoek voordat een overeenkomst wordt gesloten. De rekentool wordt geleverd door Kostenplan (Zwolle), dat de gegevens als onze verwerker opslaat in de Europese Unie. Voor het opstellen van conceptoffertes kan kunstmatige intelligentie worden gebruikt, zonder dat je naam of contactgegevens daarnaartoe gaan; wij controleren elke offerte voordat wij die versturen. Aanvragen worden na 12 maanden automatisch verwijderd, tenzij er een opdracht uit voortkomt. In dat geval bewaren wij de gegevens zo lang als nodig is voor de uitvoering van de opdracht en onze wettelijke bewaarplicht."
      }
    ]
  }
],
};
