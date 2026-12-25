import "server-only";

import { leidTestMailOm } from "@/app/lib/testomgeving/test-mail";
import { mailGeconfigureerd } from "@/app/lib/mail/lead-mail";

// Mails aan de hovenier over zijn inrichtingsaanvraag. Alles spreekt over "ons team"; er staat niets in over hoe we het doen.
export const MAILTEKSTEN = {
  ontvangen: {
    onderwerp: "We hebben je prijslijst ontvangen",
    tekst: (bedrijf: string) => `Hallo ${bedrijf},\n\nBedankt! Ons team heeft je prijslijst ontvangen en gaat ermee aan de slag. Je ziet de voortgang in je dashboard onder Rekentools. We laten het je weten zodra je rekentool klaarstaat.\n\nHet team van Kostenplan`,
  },
  vraag: {
    onderwerp: "Ons team heeft een vraag over je prijslijst",
    tekst: (bedrijf: string) => `Hallo ${bedrijf},\n\nOns team heeft een vraag over je prijslijst, zodat we je rekentool goed kunnen inrichten. Je vindt de vraag in je dashboard onder Wij richten je rekentool in.\n\nHet team van Kostenplan`,
  },
  klaar: {
    onderwerp: "Je rekentool staat klaar",
    tekst: (bedrijf: string) => `Hallo ${bedrijf},\n\nJe rekentool staat klaar. Ons team heeft hem voor je ingericht. Open je dashboard onder Rekentools om hem te bekijken en uit te proberen.\n\nHet team van Kostenplan`,
  },
} as const;

function esc(t: string) {
  return t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

export function bouwInrichtMail(soort: keyof typeof MAILTEKSTEN, bedrijf: string) {
  const m = MAILTEKSTEN[soort];
  const tekst = m.tekst(bedrijf);
  return { onderwerp: m.onderwerp, tekst, html: `<div style="font-family:system-ui,sans-serif;font-size:15px;line-height:1.5">${esc(tekst).replace(/\n/g, "<br>")}</div>` };
}

// Eén poging, nooit een fout naar de aanroeper: de aanvraag zelf staat dan al in de database.
export async function stuurInrichtMail(soort: keyof typeof MAILTEKSTEN, aan: string, bedrijf: string): Promise<void> {
  const mail = bouwInrichtMail(soort, bedrijf);
  if (await leidTestMailOm({ bron: `Inrichting: ${soort}`, aan, onderwerp: mail.onderwerp, tekst: mail.tekst }).catch(() => false)) return;
  if (!mailGeconfigureerd()) return;
  try {
    const res = await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: { "api-key": process.env.BREVO_API_KEY!, "content-type": "application/json", accept: "application/json" },
      body: JSON.stringify({
        sender: { name: process.env.MAIL_AFZENDER_NAAM || "Kostenplan", email: process.env.MAIL_AFZENDER_EMAIL || "aanvragen@kostenplan.nl" },
        to: [{ email: aan, name: bedrijf }],
        subject: mail.onderwerp,
        textContent: mail.tekst,
        htmlContent: mail.html,
      }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) console.error("[inrichten-mail] versturen mislukt", res.status);
  } catch (e) {
    console.error("[inrichten-mail] versturen mislukt", e instanceof Error ? e.message : e);
  }
}
