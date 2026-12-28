import { AsyncLocalStorage } from "node:async_hooks";

// Binnen bulk.run() slaat de admin-audit-haak (app/lib/prisma.ts) de per-rij-logregels over; de bulk-actie schrijft zelf één
// samenvattende regel met het aantal rijen.
export const bulkAudit = new AsyncLocalStorage<true>();
