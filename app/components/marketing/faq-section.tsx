import { Plus } from "lucide-react";

export type Faq = { vraag: string; antwoord: string };

const HOMEPAGE_FAQS: Faq[] = [
  {
    vraag: "Wat is een rekentool voor een website?",
    antwoord:
      "Een rekentool is een interactief onderdeel op je website waarmee een bezoeker zelf, op basis van eigen invoer zoals oppervlakte, materiaalkeuze of aantal, direct een prijsindicatie te zien krijgt — in plaats van dat hij hiervoor moet bellen of mailen.",
  },
  {
    vraag: "Kan ik zelf een rekentool maken zonder programmeerkennis?",
    antwoord:
      "Ja. Je vinkt aan welke onderdelen je doet, zoals schutting of bestrating, of begint helemaal vanaf 0, en stelt daarna via een visuele bouwer je eigen vragen, prijzen en voorwaarden in — zonder code of technische kennis.",
  },
  {
    vraag: "Kan ik de rekentool op mijn eigen website plaatsen?",
    antwoord:
      "Ja. Je plaatst de rekentool met een korte insluitcode op je eigen pagina, of je deelt de directe link — bijvoorbeeld in je e-mailhandtekening of op social media. Er is geen hosting of ontwikkelaar voor nodig.",
  },
  {
    vraag: "Hoe voeg ik mijn eigen prijzen en tarieven toe?",
    antwoord:
      "Na het aanmaken van je account stel je eenmalig je kosteninstellingen in (uurtarief, voorrijkosten, materiaalmarge en btw). Daarna loop je de voorbeeldprijzen van je onderdelen na en pas je ze aan. De rekentool berekent automatisch een prijsindicatie op basis van jouw tarieven — nooit die van iemand anders.",
  },
  {
    vraag: "Wat gebeurt er nadat een klant een offerte aanvraagt via mijn rekentool?",
    antwoord:
      "De aanvraag verschijnt direct in je aanvragenoverzicht (vanaf het Plus-pakket), inclusief de exacte selectie en prijsindicatie van de klant. Je houdt de status bij op een bord met een kolom per status en belt, mailt of appt met één klik vanuit het dashboard.",
  },
  {
    vraag: "Is er een gratis pakket of een proefperiode nodig?",
    antwoord:
      "Je gebruikt Kostenplan volledig gratis met tot 10 onderdelen, zonder tijdslimiet en zonder creditcard. Wil je een onbeperkt aantal onderdelen, je eigen huisstijl of het aanvragenoverzicht? Dan upgrade je naar Plus of Pro.",
  },
];

// Herbruikbare FAQ-sectie mét FAQPage-JSON-LD: elke belangrijke pagina krijgt zijn eigen, op die pagina toegespitste
// vragen, zodat Google's FAQ-rich-results en AI-antwoordmachines ze rechtstreeks kunnen citeren. Zonder `faqs`-prop
// vallen de oorspronkelijke homepage-vragen terug. Native <details>: werkt zonder JavaScript en alle antwoorden staan in de HTML.
export function FaqSection({
  faqs = HOMEPAGE_FAQS,
  id = "faq",
  titel = "Veelgestelde vragen",
  intro = "Staat je vraag er niet bij? Mail ons gerust via de footer hieronder.",
}: {
  faqs?: Faq[];
  id?: string;
  titel?: string;
  intro?: string;
}) {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((faq) => ({
      "@type": "Question",
      name: faq.vraag,
      acceptedAnswer: { "@type": "Answer", text: faq.antwoord },
    })),
  };

  return (
    <section id={id} className="v2-soft">
      <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-28">
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
        <h2 className="max-w-3xl text-4xl leading-[1.05] sm:text-5xl">{titel}</h2>
        <p className="mt-4 max-w-2xl text-lg v2-ink2">{intro}</p>
        <div className="v2-card mt-10 max-w-3xl divide-y divide-(--v2-line) px-6 sm:px-8">
          {faqs.map((faq, index) => (
            <details key={faq.vraag} className="group" open={index === 0 ? true : undefined}>
              <summary className="flex min-h-14 items-center justify-between gap-6 py-4 text-lg font-semibold tracking-tight">
                <h3 className="text-lg font-semibold tracking-tight">{faq.vraag}</h3>
                <Plus aria-hidden="true" className="v2-plus h-5 w-5 shrink-0 text-(--v2-accent)" />
              </summary>
              <p className="max-w-2xl pb-6 text-base leading-relaxed v2-ink2">{faq.antwoord}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
