import Link from "next/link";
import { ShieldCheck } from "lucide-react";

// Vereist voor Google OAuth-verificatie van de "Inloggen met Google"-functie (zie signInWithGoogleAction in
// app/lib/actions/auth.ts): een pagina die zonder JavaScript leesbaar is en uitlegt welke Google-gegevens de app
// opvraagt en waarom. Alleen de standaard OpenID Connect-scopes (openid, email, profile) worden gebruikt; er wordt
// geen custom scope aangevraagd in signInWithOAuth(), dus geen toegang tot Gmail, Drive, Contacten, Agenda of
// andere Google-diensten. Inhoud gelijk aan de vorige homepage; alleen de opmaak is nieuw.
export function V2GoogleUitleg() {
  return (
    <section aria-labelledby="h-google" className="px-3 pb-6 sm:px-6 sm:pb-10">
      <div className="v2-card mx-auto max-w-6xl px-5 py-10 sm:px-12 sm:py-12">
        <div className="flex items-start gap-4">
          <span className="v2-chip">
            <ShieldCheck aria-hidden="true" className="h-6 w-6" strokeWidth={1.75} />
          </span>
          <div className="max-w-3xl">
            <h2 id="h-google" className="text-xl font-semibold">
              Hoe gebruiken we jouw Google-gegevens?
            </h2>
            <div className="mt-4 flex flex-col gap-3 text-sm leading-relaxed v2-ink2">
              <p>
                Kostenplan gebruikt Google alleen voor &ldquo;Inloggen met Google&rdquo; op de inlog- en registratiepagina. We vragen daarbij uitsluitend je naam,
                e-mailadres en profielfoto op (de standaard OpenID Connect-gegevens die Google deelt bij een inlog). We krijgen geen toegang tot je Gmail, Drive,
                Contacten, Agenda of andere Google-diensten.
              </p>
              <p>Deze gegevens gebruiken we uitsluitend om je account aan te maken en je vervolgens snel en veilig te laten inloggen, zonder dat je een apart wachtwoord hoeft te onthouden.</p>
              <p>
                We delen deze gegevens nooit met derden. Lees precies hoe we omgaan met je gegevens in ons{" "}
                <Link href="/privacybeleid" className="v2-link">
                  privacybeleid
                </Link>
                .
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
