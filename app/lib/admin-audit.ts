// Hulpfuncties voor het auditlog (puur): wat is er veranderd tussen de oude en de nieuwe rij?

const MAX_TEKEN = 4000;

function kort(waarde: unknown): unknown {
  if (waarde instanceof Date) return waarde.toISOString();
  if (typeof waarde === "string" && waarde.length > 500) return `${waarde.slice(0, 500)}…`;
  if (typeof waarde === "bigint") return waarde.toString();
  return waarde;
}

function isGelijk(a: unknown, b: unknown): boolean {
  return JSON.stringify(kort(a)) === JSON.stringify(kort(b));
}

// Alleen de velden die veranderd zijn (updatedAt is ruis). Een nieuwe rij toont alle velden, een verwijderde alleen de oude.
export function verschil(oud: Record<string, unknown> | null, nieuw: Record<string, unknown> | null): { oud: Record<string, unknown> | null; nieuw: Record<string, unknown> | null } {
  if (!oud || !nieuw) return { oud: oud ? begrens(oud) : null, nieuw: nieuw ? begrens(nieuw) : null };
  const o: Record<string, unknown> = {};
  const n: Record<string, unknown> = {};
  for (const sleutel of new Set([...Object.keys(oud), ...Object.keys(nieuw)])) {
    if (sleutel === "updatedAt") continue;
    if (!isGelijk(oud[sleutel], nieuw[sleutel])) {
      o[sleutel] = kort(oud[sleutel]);
      n[sleutel] = kort(nieuw[sleutel]);
    }
  }
  return { oud: o, nieuw: n };
}

function begrens(rij: Record<string, unknown>): Record<string, unknown> {
  const uit: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(rij)) uit[k] = kort(v);
  return JSON.stringify(uit).length > MAX_TEKEN ? { _afgekapt: true, ...Object.fromEntries(Object.entries(uit).slice(0, 12)) } : uit;
}

export const SCHRIJF_ACTIES = new Set(["create", "createMany", "createManyAndReturn", "update", "updateMany", "upsert", "delete", "deleteMany"]);

// Tabellen van het support-dashboard zelf worden nooit in het log gezet (anders logt het log zichzelf).
export const NIET_AUDITEN = new Set(["AdminAuditLog", "AdminSessie", "AdminInstelling", "ReviewSessie", "TestMail"]);
