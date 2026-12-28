import "server-only";

import { cache } from "react";
import { notFound } from "next/navigation";
import { verifySupabaseUser } from "@/app/lib/dal";
import { isAdminClaim } from "@/app/lib/admin-rechten";

// Toegang tot /admin en alle admin-acties: zonder sessie naar de inlogpagina, met een gewoon account een 404 (we verklappen niet dat
// de pagina bestaat). De controle gebeurt steeds server-side, nooit alleen in de UI.
export const requireAdmin = cache(async () => {
  const user = await verifySupabaseUser();
  if (!isAdminClaim(user)) notFound();
  return user;
});
