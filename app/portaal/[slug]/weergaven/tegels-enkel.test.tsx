import { describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { STANDAARD_WEERGAVE_CONFIG } from "@/app/lib/weergave/config";
import type { PricingResult } from "@/app/lib/pricing/engine";

// De overlay en de merkknoppen hebben browser-API's nodig; voor de statusregels hieronder zijn ze niet van belang.
vi.mock("@/app/components/ui/overlay", () => ({ Overlay: () => null }));
vi.mock("../calculator", () => ({}));

import { TegelsWeergave } from "./tegels";

// Strikte single-select (gast- en rekentool-editor): één geselecteerde kaart, kaart en paneel lezen uit dezelfde state.
const producten = ["a", "b", "c"].map((id) => ({ id, naam: `Onderdeel ${id}`, icoon: null, materiaalCategorieen: [] })) as never;
const resultaat = {
  onderdelen: [{ id: "a", hoeveelheid: 10 }],
  waarschuwingen: [],
  regels: [{ onderdeelId: "a", bedragInclCenten: 123450 }],
} as unknown as PricingResult;

function render(openId: string | null) {
  return renderToStaticMarkup(
    <TegelsWeergave
      producten={producten}
      toegevoegd={[]}
      wc={STANDAARD_WEERGAVE_CONFIG}
      resultaat={resultaat}
      resultaatLive={resultaat}
      vanaf={{ a: 10000, b: 20000, c: 30000 }}
      prijsVerborgen={false}
      openId={openId}
      enkel
      onOpen={() => {}}
      onToevoegen={() => {}}
      onVerwijder={() => {}}
      configurator={() => <div data-configurator />}
      smal={false}
      portalDoel={null}
      zichtbaar={null}
      totaalCenten={null}
      onBekijk={() => {}}
      direct={false}
    />
  );
}
const groen = (html: string) => (html.match(/border-\[var\(--brand-primary\)\] bg-\[var\(--brand-primary\)\]\/10/g) ?? []).length;

describe("tegels, strikte single-select", () => {
  it("zonder selectie: geen groene kaart, geen paneel, overal 'vanaf', en 'Bekijk en vraag aan' is uitgeschakeld", () => {
    const html = render(null);
    expect(groen(html)).toBe(0);
    expect(html).not.toContain("data-configurator");
    expect(html).not.toContain('id="tegel-paneel"');
    expect(html.match(/vanaf €/g)).toHaveLength(3);
    expect(html).toContain("Kies een onderdeel");
    expect(html).toMatch(/<button[^>]*\sdisabled=""[^>]*>Bekijk en vraag aan/);
  });

  it("met selectie: alleen die kaart is groen met vinkje en prijs, het paneel is open en de balk toont '1 onderdeel · prijs'", () => {
    const html = render("a");
    expect(groen(html)).toBe(1);
    expect(html).toContain('aria-expanded="true"');
    expect(html.match(/aria-expanded="true"/g)).toHaveLength(1);
    expect(html).toContain('id="tegel-paneel"');
    expect(html).toContain("geselecteerd");
    expect(html.replace(/ /g, " ")).toContain("1 onderdeel · € 1.234,50");
    expect(html).not.toMatch(/<button[^>]*\sdisabled=""[^>]*>Bekijk en vraag aan/);
    expect(html.match(/vanaf €/g)).toHaveLength(2);
  });

  it("een andere selectie deselecteert de vorige (nooit twee groene kaarten)", () => {
    for (const id of ["a", "b", "c"]) expect(groen(render(id)), id).toBe(1);
  });

  it("geen toevoeg- of verwijderknop in het paneel", () => {
    const html = render("a");
    expect(html).not.toContain("Verwijderen");
    expect(html).not.toContain(STANDAARD_WEERGAVE_CONFIG.toevoegTekst);
  });
});
