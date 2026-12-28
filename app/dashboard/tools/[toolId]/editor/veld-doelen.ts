// Welke plek in het zijpaneel hoort bij een veld dat je in het voorbeeld aanklikt? Eén tabel, zodat het voorbeeld
// (data-edit-target) en het paneel (data-edit-field) dezelfde veld-id's gebruiken.
//
//   titel, intro, logo, kleuren            → Uiterlijk
//   kop, toevoegknop                       → Weergave
//   cta                                    → Resultaat
//   onderdeel-naam:<id>, tegel-tekst:<id>  → het onderdeel <id>
//   materiaal:<onderdeel-id>:<materiaal-id> → het onderdeel, bij dat materiaal
export type VeldDoel = { paneel: string; veld: string };

const VAST: Record<string, VeldDoel> = {
  titel: { paneel: "uiterlijk", veld: "titel" },
  intro: { paneel: "uiterlijk", veld: "intro" },
  logo: { paneel: "uiterlijk", veld: "logo" },
  kleuren: { paneel: "uiterlijk", veld: "kleuren" },
  kop: { paneel: "weergave", veld: "kop" },
  toevoegknop: { paneel: "weergave", veld: "toevoegknop" },
  cta: { paneel: "resultaat", veld: "cta" },
};

export function veldDoel(id: string): VeldDoel | null {
  if (VAST[id]) return VAST[id];
  const [soort, a, b] = id.split(":");
  if (soort === "onderdeel-naam" && a) return { paneel: `werkzaamheid:${a}`, veld: "onderdeel-naam" };
  if (soort === "tegel-tekst" && a) return { paneel: `werkzaamheid:${a}`, veld: "tegel-tekst" };
  if (soort === "materiaal" && a && b) return { paneel: `werkzaamheid:${a}`, veld: `materiaal:${b}` };
  return null;
}

const FOCUSBAAR = "input:not([type=hidden]):not([disabled]), textarea:not([disabled]), select:not([disabled]), button:not([disabled]), [tabindex]:not([tabindex='-1'])";

// Wacht tot het veld in het paneel staat (het paneel of de sheet kan net geopend worden), scrolt er soepel naartoe,
// zet de focus erop en laat het ~1,5 s oplichten. Geeft een functie terug waarmee het wachten kan worden afgebroken.
export function scrollFocusEnMarkeer(veld: string, opties: { maxWachtMs?: number; hoogteMs?: number } = {}): () => void {
  const { maxWachtMs = 2000, hoogteMs = 1500 } = opties;
  const start = performance.now();
  let af = false;
  let raf = 0;
  const zoek = () => {
    if (af) return;
    const el = [...document.querySelectorAll<HTMLElement>("[data-edit-field]")].find((e) => e.dataset.editField === veld && e.offsetParent !== null);
    if (!el) {
      if (performance.now() - start < maxWachtMs) raf = requestAnimationFrame(zoek);
      return;
    }
    const rustig = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollIntoView({ behavior: rustig ? "auto" : "smooth", block: "center" });
    const doel = el.matches(FOCUSBAAR) ? el : (el.querySelector<HTMLElement>(FOCUSBAAR) ?? el);
    // De klik gebeurde in het voorbeeld (een iframe), dat de focus daarna nog kan terugpakken: eerst het venster zelf,
    // en na een korte tijd nogmaals controleren.
    window.focus();
    doel.focus({ preventScroll: true });
    window.setTimeout(() => {
      if (doel.isConnected && document.activeElement !== doel) doel.focus({ preventScroll: true });
    }, 150);
    el.classList.add("kp-edit-highlight");
    window.setTimeout(() => el.classList.remove("kp-edit-highlight"), hoogteMs);
  };
  raf = requestAnimationFrame(zoek);
  return () => {
    af = true;
    cancelAnimationFrame(raf);
  };
}
