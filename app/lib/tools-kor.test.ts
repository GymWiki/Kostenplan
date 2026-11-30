import { describe, expect, it } from "vitest";
import { resolveCostSettings } from "./tools";

const kosten = { gebruiktAccountArbeidTarief: true, arbeidTariefUur: 50, gebruiktAccountVoorrijTarief: true, voorrijTarief: 35, gebruiktAccountBtw: true, btwPercentage: 21 };
const account = { standaardArbeidTariefUur: 60, standaardVoorrijTarief: 30, standaardBtwPercentage: 21, urenPerDagdeel: 4, urenPerDag: 8 };

describe("resolveCostSettings met de kleineondernemersregeling (KOR)", () => {
  it("rekent de klant geen btw als KOR aan staat (zoals in de offerte)", () => {
    expect(resolveCostSettings(kosten, { ...account, offerteGegevens: { korActief: true } }).btwPercentage).toBe(0);
    expect(resolveCostSettings({ ...kosten, gebruiktAccountBtw: false }, { ...account, offerteGegevens: { korActief: true } }).btwPercentage).toBe(0);
  });
  it("blijft op het ingestelde btw-percentage zonder KOR", () => {
    expect(resolveCostSettings(kosten, { ...account, offerteGegevens: { korActief: false } }).btwPercentage).toBe(21);
    expect(resolveCostSettings(kosten, account).btwPercentage).toBe(21);
  });
});
