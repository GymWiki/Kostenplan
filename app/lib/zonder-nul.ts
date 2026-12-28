// De database kan een NUL-teken (\u0000) in tekst niet opslaan; het gaf een serverfout (500) met een misleidende melding.
// Dit controleert (diep) of ergens in de invoer een NUL-teken staat, zodat er een duidelijke melding bij het veld kan komen.
export function bevatNul(waarde: unknown): boolean {
  if (typeof waarde === "string") return waarde.includes("\u0000");
  if (Array.isArray(waarde)) return waarde.some(bevatNul);
  if (waarde && typeof waarde === "object") return Object.values(waarde as Record<string, unknown>).some(bevatNul);
  return false;
}

export const NUL_MELDING = "Een tekst bevat een ongeldig teken. Haal het weg en probeer het opnieuw.";
