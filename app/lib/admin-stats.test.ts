import { describe, expect, it } from "vitest";
import { conversie, formatDuur, gemiddeldeReviewSeconden, wachtlijstNodig, weekStart } from "./admin-stats";

const t = (s: string) => new Date(s);

describe("weekStart", () => {
  it("geeft de maandag 00:00 (UTC) van de week", () => {
    expect(weekStart(t("2026-12-15T10:30:00Z")).toISOString()).toBe("2026-12-14T00:00:00.000Z"); // dinsdag
    expect(weekStart(t("2026-12-14T00:00:00Z")).toISOString()).toBe("2026-12-14T00:00:00.000Z"); // maandag zelf
    expect(weekStart(t("2026-12-20T23:59:59Z")).toISOString()).toBe("2026-12-14T00:00:00.000Z"); // zondag
    expect(weekStart(t("2026-12-21T00:00:00Z")).toISOString()).toBe("2026-12-21T00:00:00.000Z"); // volgende maandag
  });
});

describe("wachtlijstNodig", () => {
  it("zet een aanvraag op de wachtlijst zodra het weekmaximum bereikt is", () => {
    expect(wachtlijstNodig(9, 10)).toBe(false);
    expect(wachtlijstNodig(10, 10)).toBe(true);
    expect(wachtlijstNodig(11, 10)).toBe(true);
    expect(wachtlijstNodig(0, 0)).toBe(true);
    expect(wachtlijstNodig(0, -3)).toBe(true);
  });
});

describe("gemiddeldeReviewSeconden", () => {
  it("telt de sessies per concept op en middelt over de concepten", () => {
    const sessies = [
      { importJobId: "a", startOp: t("2026-12-15T10:00:00Z"), eindOp: t("2026-12-15T10:10:00Z") }, // 600 s
      { importJobId: "a", startOp: t("2026-12-15T11:00:00Z"), eindOp: t("2026-12-15T11:05:00Z") }, // 300 s → a = 900
      { importJobId: "b", startOp: t("2026-12-15T12:00:00Z"), eindOp: t("2026-12-15T12:05:00Z") }, // b = 300
    ];
    expect(gemiddeldeReviewSeconden(sessies)).toBe(600);
  });
  it("negeert lopende sessies en geeft null zonder afgesloten sessies", () => {
    expect(gemiddeldeReviewSeconden([{ importJobId: "a", startOp: t("2026-12-15T10:00:00Z"), eindOp: null }])).toBeNull();
    expect(gemiddeldeReviewSeconden([])).toBeNull();
  });
});

describe("conversie", () => {
  it("rekent het aandeel Pro van de opgeleverde concepten uit", () => {
    expect(conversie([{ isPro: true }, { isPro: false }, { isPro: false }, { isPro: false }])).toEqual({ aantal: 4, pro: 1, percentage: 25 });
    expect(conversie([])).toEqual({ aantal: 0, pro: 0, percentage: null });
  });
});

describe("formatDuur", () => {
  it("toont minuten en uren", () => {
    expect(formatDuur(null)).toBe("–");
    expect(formatDuur(600)).toBe("10 min");
    expect(formatDuur(4500)).toBe("1 u 15 min");
  });
});
