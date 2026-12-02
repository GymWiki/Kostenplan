export type MenuLink = { href: string; label: string };
export type MenuGroep = { titel: string; links: MenuLink[] };

// De hoofdlinks van de balk. Ze verwijzen naar onderdelen van de homepage (ook vanaf andere pagina's), zodat de balk overal hetzelfde is.
export const HOOFD_LINKS: MenuLink[] = [
  { href: "/#zo-werkt-het", label: "Zo werkt het" },
  { href: "/#prijzen", label: "Prijzen" },
  { href: "/#vragen", label: "Vragen" },
];

// Alle overige publieke pagina's, onder "Meer".
export const MEER_GROEPEN: MenuGroep[] = [
  {
    titel: "Product",
    links: [
      { href: "/features", label: "Functionaliteiten" },
      { href: "/voor/hoveniers", label: "Voor hoveniers" },
      { href: "/voorbeelden-rekentools", label: "Voorbeelden van rekentools" },
      { href: "/rekentool-templates", label: "Rekentool templates" },
      { href: "/rekentool-op-eigen-website", label: "Op je eigen website" },
    ],
  },
  {
    titel: "Meer lezen",
    links: [
      { href: "/kennisbank", label: "Kennisbank" },
      { href: "/blog", label: "Blog" },
      { href: "/rekentool", label: "Wat is een rekentool?" },
      { href: "/online-offerte-maken", label: "Online offerte maken" },
      { href: "/offerte-calculator", label: "Offerte calculator" },
      { href: "/prijs-calculator", label: "Prijs calculator" },
    ],
  },
];
