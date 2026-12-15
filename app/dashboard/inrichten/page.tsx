import type { Metadata } from "next";
import Link from "next/link";
import { CheckCircle2, Clock, Inbox } from "lucide-react";
import { requireActiveCompany } from "@/app/lib/dal";
import { effectiveTier } from "@/app/lib/subscription";
import { laadInrichtStatus } from "@/app/lib/import-hovenier";
import { InrichtFormulier } from "./inrichten-formulier";
import { VraagFormulier } from "./vraag-formulier";

export const metadata: Metadata = { title: "Wij richten je rekentool in" };
// De verwerking draait na het versturen op de achtergrond van deze pagina.
export const maxDuration = 300;

const UITLEG = {
  Ontvangen: "Ons team heeft je prijslijst ontvangen. We beginnen er zo snel mogelijk mee.",
  "In behandeling": "Ons team is bezig met je rekentool. Je krijgt een bericht zodra hij klaarstaat.",
  Klaar: "Je rekentool staat klaar. Je vindt hem onder Rekentools.",
} as const;

export default async function InrichtenPage() {
  const { company } = await requireActiveCompany();
  const pro = effectiveTier(company) === "PRO";
  const status = await laadInrichtStatus(company.id);

  if (status) {
    const stappen = ["Ontvangen", "In behandeling", "Klaar"] as const;
    const huidig = stappen.indexOf(status.status);
    return (
      <div className="mx-auto flex max-w-2xl flex-col gap-6">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Wij richten je rekentool in</h1>
          <p className="mt-1 text-sm text-muted-foreground">Aangevraagd op {status.aangevraagdOp.toLocaleDateString("nl-NL")}</p>
        </div>
        <ol aria-label="Voortgang" className="grid gap-3 sm:grid-cols-3">
          {stappen.map((s, i) => {
            const Icoon = i < huidig || (i === huidig && s === "Klaar") ? CheckCircle2 : i === huidig ? Clock : Inbox;
            return (
              <li key={s} aria-current={i === huidig ? "step" : undefined} className={`flex items-center gap-3 rounded-xl border p-4 ${i === huidig ? "border-primary bg-accent" : "border-border bg-card"}`}>
                <Icoon className={`h-5 w-5 shrink-0 ${i <= huidig ? "text-primary" : "text-muted-foreground"}`} aria-hidden="true" />
                <span className={`text-sm font-semibold ${i <= huidig ? "text-foreground" : "text-muted-foreground"}`}>{s}</span>
              </li>
            );
          })}
        </ol>
        <p role="status" className="text-base text-foreground">{UITLEG[status.status]}</p>
        {status.vragen.length > 0 && (
          <section aria-labelledby="inr-vragen" className="flex flex-col gap-3">
            <h2 id="inr-vragen" className="text-lg font-bold text-foreground">Een vraag van ons team</h2>
            {status.vragen.map((v) => <VraagFormulier key={v.id} id={v.id} vraag={v.vraag} antwoord={v.antwoord} />)}
          </section>
        )}
        <Link href="/dashboard/tools" className="w-fit text-sm font-semibold underline">Naar Rekentools</Link>
      </div>
    );
  }

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Wij richten je rekentool in</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Stuur ons je prijslijst als Excel- of CSV-bestand. Ons team zet er een rekentool van voor je klaar.
          {pro ? " Je kunt hem daarna meteen op je website zetten." : " Je krijgt eerst een voorbeeld om te bekijken en uit te proberen. Live zetten en insluiten kan met Pro."}
        </p>
      </div>
      <InrichtFormulier pro={pro} />
    </div>
  );
}
