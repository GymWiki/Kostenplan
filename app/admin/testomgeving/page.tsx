import { prismaBasis } from "@/app/lib/prisma";
import { Button } from "@/app/components/shadcn/button";
import { Badge } from "@/app/components/shadcn/badge";
import { TEST_ACCOUNTS } from "@/app/lib/testomgeving/accounts";
import { ResetKnop } from "./reset-knop";

export const metadata = { title: "Testomgeving" };

// Alleen via de beheerders-layout bereikbaar (requireAdmin). Start een testaccount: een gewone hovenier-omgeving met voorbeelddata,
// waar nooit echte mail of betalingen uit komen.
export default async function AdminTestomgeving({ searchParams }: { searchParams: Promise<{ gereset?: string }> }) {
  const sp = await searchParams;
  const [bedrijven, mails] = await Promise.all([
    prismaBasis.company.findMany({ where: { isTest: true }, select: { id: true, testSleutel: true } }),
    prismaBasis.testMail.findMany({ orderBy: { createdAt: "desc" }, take: 50 }),
  ]);
  const bestaat = new Set(bedrijven.map((b) => b.testSleutel));
  const naamVan = (id: string) => TEST_ACCOUNTS.find((a) => bedrijven.some((b) => b.id === id && b.testSleutel === a.sleutel))?.naam ?? "Testaccount";

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Testomgeving</h1>
        <p className="text-sm text-muted-foreground">Werk in een testaccount alsof je een hovenier bent. Er gaat geen mail of sms naar echte mensen, er is geen echte betaling en de cijfers van het support-dashboard tellen testaccounts niet mee.</p>
      </div>
      {sp.gereset && <p role="status" className="rounded-lg border border-border bg-secondary px-4 py-2 text-sm font-medium">Het testaccount is teruggezet naar de voorbeelddata.</p>}

      <section aria-labelledby="t-accounts" className="flex flex-col gap-3">
        <h2 id="t-accounts" className="text-lg font-bold text-foreground">Testaccounts</h2>
        <ul className="grid gap-4 [grid-template-columns:repeat(auto-fit,minmax(260px,1fr))]">
          {TEST_ACCOUNTS.map((a) => (
            <li key={a.sleutel} className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4">
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-foreground">{a.naam}</h3>
                <Badge variant={a.tier === "PRO" ? "success" : "secondary"}>{a.tier === "PRO" ? "Pro" : "Gratis"}</Badge>
              </div>
              <p className="text-sm text-muted-foreground">{a.omschrijving}</p>
              <div className="mt-auto flex flex-wrap gap-2">
                <form method="post" action="/api/admin/testomgeving">
                  <input type="hidden" name="actie" value="start" />
                  <input type="hidden" name="sleutel" value={a.sleutel} />
                  <Button type="submit">{a.naam} openen</Button>
                </form>
                {bestaat.has(a.sleutel) && <ResetKnop sleutel={a.sleutel} naam={a.naam} />}
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="t-mails" className="flex flex-col gap-3">
        <h2 id="t-mails" className="text-lg font-bold text-foreground">Verzonden testmails</h2>
        {mails.length === 0 ? (
          <p className="text-sm text-muted-foreground">Nog geen testmails. Mails uit een testaccount verschijnen hier en gaan nergens heen.</p>
        ) : (
          <ul className="flex flex-col gap-3">
            {mails.map((m) => (
              <li key={m.id} className="rounded-xl border border-border bg-card p-4">
                <p className="text-sm text-muted-foreground">{m.createdAt.toLocaleString("nl-NL")} · {naamVan(m.companyId)} · {m.bron} · aan {m.aan}</p>
                <p className="font-semibold text-foreground">{m.onderwerp}</p>
                <pre className="mt-2 whitespace-pre-wrap font-sans text-sm text-foreground">{m.tekst}</pre>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
