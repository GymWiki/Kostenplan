import { describe, expect, it } from "vitest";
import { bouwOnboardingStappen } from "./onboarding";

const basis = { heeftRekentool: false, heeftOnderdeel: false, heeftUiterlijk: false, heeftUitgeprobeerd: false, heeftGepubliceerdeTool: false, eersteToolHref: "/dashboard/tools/t1" };

describe("Aan de slag-checklist", () => {
  it("heeft vijf stappen en begint leeg", () => {
    const stappen = bouwOnboardingStappen(basis);
    expect(stappen.map((s) => s.key)).toEqual(["rekentool", "onderdeel", "uiterlijk", "uitproberen", "website"]);
    expect(stappen.some((s) => s.voltooid)).toBe(false);
  });

  it("vinkt af op basis van echte gegevens", () => {
    const stappen = bouwOnboardingStappen({ ...basis, heeftRekentool: true, heeftOnderdeel: true, heeftUitgeprobeerd: true });
    expect(stappen.filter((s) => s.voltooid).map((s) => s.key)).toEqual(["rekentool", "onderdeel", "uitproberen"]);
  });

  it("wijst zonder rekentool naar het maken van een rekentool, daarna naar de editor", () => {
    expect(bouwOnboardingStappen(basis).every((s) => s.href === "/dashboard/tools?nieuw=1")).toBe(true);
    const metTool = bouwOnboardingStappen({ ...basis, heeftRekentool: true });
    expect(metTool.find((s) => s.key === "website")?.href).toBe("/dashboard/tools/t1?paneel=website");
    expect(metTool.find((s) => s.key === "uitproberen")?.href).toBe("/dashboard/tools/t1?modus=uitproberen");
  });
});
