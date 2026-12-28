"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/app/lib/supabase/server";
import { getBaseUrl } from "@/app/lib/url";
import { veiligVolgende } from "@/app/lib/volgende";
import { isAdminClaim } from "@/app/lib/admin-rechten";
import { teVeelVerzoekenDb, clientIp } from "@/app/lib/rate-limit-db";
import { registerSchema, loginSchema, requestPasswordResetSchema } from "@/app/lib/validation";

export type AuthFormState = {
  error?: string;
  fieldErrors?: Record<string, string>;
} | null;

export type RequestPasswordResetState = { error?: string; success?: boolean } | null;

export async function registerAction(
  _prevState: AuthFormState,
  formData: FormData
): Promise<AuthFormState> {
  const raw = {
    email: formData.get("email"),
    password: formData.get("password"),
  };

  const parsed = registerSchema.safeParse(raw);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      fieldErrors[String(issue.path[0])] = issue.message;
    }
    return { fieldErrors };
  }

  const { email, password } = parsed.data;

  if (await teVeelVerzoekenDb("registreren-ip", await clientIp(), 10, 60 * 60_000)) {
    return { error: "Je hebt te vaak geprobeerd. Wacht een paar minuten en probeer het dan opnieuw." };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({ email, password });

  if (error) {
    if (error.code === "user_already_exists") {
      return { fieldErrors: { email: "Dit e-mailadres is al in gebruik" } };
    }
    // Geen technische melding van de inlogdienst tonen.
    console.warn("[auth] registreren mislukt", error.code ?? error.status);
    return { error: "Registreren is niet gelukt. Controleer je gegevens en probeer het opnieuw." };
  }

  if (!data.user || !data.session) {
    return { error: "Registreren is niet gelukt. Probeer het opnieuw." };
  }

  // Geen Company hier — requireActiveCompany() (dal.ts) maakt er bij het eerste dashboardbezoek stilletjes één aan, hetzelfde pad
  // als na Google-login. Direct naar het dashboard: geen verplichte stappen.
  redirect(veiligVolgende(formData.get("next")));
}

export async function loginAction(
  _prevState: AuthFormState,
  formData: FormData
): Promise<AuthFormState> {
  const raw = {
    email: formData.get("email"),
    password: formData.get("password"),
  };

  const parsed = loginSchema.safeParse(raw);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      fieldErrors[String(issue.path[0])] = issue.message;
    }
    return { fieldErrors };
  }

  const { email, password } = parsed.data;

  // Tegen wachtwoord raden: per IP en per e-mailadres.
  const ip = await clientIp();
  if ((await teVeelVerzoekenDb("login-ip", ip, 20, 10 * 60_000)) || (await teVeelVerzoekenDb("login-mail", email, 8, 10 * 60_000))) {
    return { error: "Je hebt te vaak geprobeerd. Wacht een paar minuten en probeer het dan opnieuw." };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });

  if (error) {
    // Geen e-mailadres of wachtwoord in het logboek, alleen dat het gebeurde.
    console.warn("[auth] mislukte login");
    return { error: "Onjuist e-mailadres of wachtwoord" };
  }

  // Een beheerder komt na het inloggen in het support-dashboard (tenzij een bepaalde pagina gevraagd was).
  const { data: { user } } = await supabase.auth.getUser();
  redirect(veiligVolgende(formData.get("next"), isAdminClaim(user) ? "/admin" : "/dashboard"));
}

// Stuurt (indien het adres bestaat) een reset-link naar het opgegeven
// e-mailadres. Retourneert bewust altijd hetzelfde succes, ongeacht of het
// adres daadwerkelijk een account heeft — anders zou dit formulier te
// misbruiken zijn om te ontdekken welke e-mailadressen een Kostenplan-
// account hebben. De link leidt naar /auth/callback, dat de meegestuurde
// code omwisselt voor een (tijdelijke) sessie en daarna naar
// /wachtwoord-resetten stuurt, waar updatePasswordAction (account.ts) het
// nieuwe wachtwoord opslaat — dezelfde actie als bij een gewone
// wachtwoordwijziging in Profiel, want Supabase maakt geen onderscheid
// tussen "net ingelogd" en "net via een reset-link ingelogd".
export async function requestPasswordResetAction(
  _prevState: RequestPasswordResetState,
  formData: FormData
): Promise<RequestPasswordResetState> {
  const parsed = requestPasswordResetSchema.safeParse({ email: formData.get("email") });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Vul een geldig e-mailadres in" };
  }

  // Altijd hetzelfde antwoord, ook als de limiet is bereikt (zo is niet te zien welke adressen bestaan).
  const ip = await clientIp();
  if ((await teVeelVerzoekenDb("reset-ip", ip, 10, 60 * 60_000)) || (await teVeelVerzoekenDb("reset-mail", parsed.data.email, 3, 60 * 60_000))) {
    return { success: true };
  }

  const baseUrl = await getBaseUrl();
  const supabase = await createClient();
  await supabase.auth.resetPasswordForEmail(parsed.data.email, {
    redirectTo: `${baseUrl}/auth/callback?next=/wachtwoord-resetten`,
  });

  return { success: true };
}

export async function logoutAction() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}

// Werkt voor zowel inloggen als registreren: Supabase maakt bij de eerste
// keer automatisch een account aan op basis van het Google-profiel. Er is
// dan nog geen Company — requireActiveCompany() (zie dal.ts) maakt die bij het
// eerste dashboardbezoek aan met een neutrale naam (aan te passen in Profiel).
export async function signInWithGoogleAction(formData?: FormData) {
  const baseUrl = await getBaseUrl();
  const volgende = veiligVolgende(formData?.get("next"), "");
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: `${baseUrl}/auth/callback${volgende ? `?next=${encodeURIComponent(volgende)}` : ""}` },
  });

  if (error || !data.url) {
    redirect("/login?error=google-mislukt");
  }

  redirect(data.url);
}
