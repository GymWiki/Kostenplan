"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/app/lib/supabase/server";
import { getBaseUrl } from "@/app/lib/url";
import { veiligVolgende } from "@/app/lib/volgende";
import { isAdminClaim } from "@/app/lib/admin-rechten";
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

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({ email, password });

  if (error) {
    if (error.code === "user_already_exists") {
      return { fieldErrors: { email: "Dit e-mailadres is al in gebruik" } };
    }
    return { error: error.message };
  }

  if (!data.user || !data.session) {
    return { error: "Registreren is niet gelukt. Probeer het opnieuw." };
  }

  // Geen Company hier — /onboarding/bedrijf (via requireActiveCompany() in
  // dal.ts) vraagt die zodra de gebruiker voor het eerst een dashboardpagina
  // bezoekt, hetzelfde pad als na Google-login.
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

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });

  if (error) {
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
// dan nog geen Company — requireActiveCompany() (zie dal.ts) stuurt de
// gebruiker naar /onboarding/bedrijf zodra die voor het eerst een
// dashboardpagina bezoekt, zodat ze zelf een bedrijfsnaam kiezen.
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
