import { execFileSync } from "node:child_process";
import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("next/headers", () => ({ headers: async () => new Headers({ "x-forwarded-for": "203.0.113.9, 10.0.0.1" }) }));

const URL = process.env.DATABASE_URL ?? "postgresql://postgres@127.0.0.1:5433/kp";
const psql = (q: string) => {
  try {
    return execFileSync("psql", [URL, "-t", "-A", "-c", q], { stdio: ["ignore", "pipe", "ignore"], timeout: 5000 }).toString().trim();
  } catch {
    return null;
  }
};
const bereikbaar = /127\.0\.0\.1|localhost/.test(URL) && psql(`select count(*) from pg_tables where tablename='SnelheidsLimiet'`) === "1";

describe.skipIf(!bereikbaar)("snelheidslimiet in de database", () => {
  it("laat max. aanvragen door, blokkeert daarna en slaat geen leesbare gegevens op", async () => {
    const { teVeelVerzoekenDb, limietSleutel, clientIp } = await import("./rate-limit-db");
    const waarde = `test-${Date.now()}@example.com`;
    expect(await teVeelVerzoekenDb("testsoort", waarde, 2, 60_000)).toBe(false);
    expect(await teVeelVerzoekenDb("testsoort", waarde, 2, 60_000)).toBe(false);
    expect(await teVeelVerzoekenDb("testsoort", waarde, 2, 60_000)).toBe(true);
    expect(await teVeelVerzoekenDb("testsoort", `ander-${waarde}`, 2, 60_000)).toBe(false);
    const sleutel = limietSleutel("testsoort", waarde);
    expect(sleutel).not.toContain("example.com");
    expect(psql(`select count(*) from "SnelheidsLimiet" where sleutel='${sleutel}'`)).toBe("2");
    expect(await clientIp()).toBe("203.0.113.9");
    psql(`delete from "SnelheidsLimiet" where sleutel like 'testsoort:%'`);
  });
});
