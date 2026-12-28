// De vaste testaccounts van het support-dashboard. Puur (geen database), zodat ze te testen zijn.
export type TestSleutel = "pro" | "gratis" | "leeg";

export type TestAccount = {
  sleutel: TestSleutel;
  naam: string;
  omschrijving: string;
  tier: "GRATIS" | "PRO";
  metData: boolean;
};

export const TEST_ACCOUNTS: TestAccount[] = [
  { sleutel: "pro", naam: "Test Pro", omschrijving: "Pro-abonnement met voorbeeldrekentools, aanvragen en offertes.", tier: "PRO", metData: true },
  { sleutel: "gratis", naam: "Test Gratis", omschrijving: "Gratis abonnement met één voorbeeldrekentool.", tier: "GRATIS", metData: true },
  { sleutel: "leeg", naam: "Test nieuw account", omschrijving: "Pro-abonnement zonder data: de lege staat voor de onboarding.", tier: "PRO", metData: false },
];

export function isTestSleutel(waarde: unknown): waarde is TestSleutel {
  return TEST_ACCOUNTS.some((a) => a.sleutel === waarde);
}

export const testAccount = (sleutel: TestSleutel): TestAccount => TEST_ACCOUNTS.find((a) => a.sleutel === sleutel)!;

// Deze gebruikers bestaan alleen in onze database, niet in Supabase Auth: niemand kan er dus mee inloggen.
export const testGebruikerId = (sleutel: TestSleutel) => `test-gebruiker-${sleutel}`;
export const testGebruikerEmail = (sleutel: TestSleutel) => `test-${sleutel}@testomgeving.kostenplan.invalid`;
