// Wie beheerder is, staat in de app_metadata van het Supabase-account (claim `rol: "admin"`). app_metadata kan alleen met de
// service-role of in het Supabase-dashboard worden gezet, nooit door de gebruiker zelf (user_metadata wél, dus dat gebruiken we niet).
export const ADMIN_ROL = "admin";

export function isAdminClaim(user: { app_metadata?: Record<string, unknown> | null } | null | undefined): boolean {
  return user?.app_metadata?.rol === ADMIN_ROL;
}
