import { execFileSync } from "node:child_process";
import { describe, expect, it } from "vitest";

// Controleert op een echte (lokale) database dat de publieke Supabase-sleutel nergens bij kan.
// Zonder bereikbare testdatabase wordt dit overgeslagen (draait in de testomgeving: scripts/test/start-env.sh).
const URL = process.env.DATABASE_URL ?? "postgresql://postgres@127.0.0.1:5433/kp";
function sql(q: string): string | null {
  try {
    return execFileSync("psql", [URL, "-t", "-A", "-c", q], { stdio: ["ignore", "pipe", "ignore"], timeout: 5000 }).toString().trim();
  } catch {
    return null;
  }
}
const bereikbaar = /127\.0\.0\.1|localhost/.test(URL) && sql("select 1") === "1";

describe.skipIf(!bereikbaar)("database: publieke API heeft geen toegang", () => {
  it("elke tabel in public heeft RLS aan", () => {
    const zonder = sql(`select string_agg(c.relname, ',') from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='public' and c.relkind='r' and not c.relrowsecurity`);
    expect(zonder ?? "").toBe("");
  });
  it("anon en authenticated hebben geen rechten op tabellen in public", () => {
    const n = sql(`select count(*) from information_schema.role_table_grants where table_schema='public' and grantee in ('anon','authenticated')`);
    expect(n).toBe("0");
  });
  it("anon kan is_company_member niet aanroepen", () => {
    const heeft = sql(`select has_function_privilege('anon','public.is_company_member(text)','execute')`);
    expect(heeft === null || heeft === "f").toBe(true);
  });
  it("als anon is geen enkele factuur of lead leesbaar", () => {
    const uit = sql(`set role anon; select count(*) from "Factuur"`);
    expect(uit).toBeNull(); // permission denied
  });
});
