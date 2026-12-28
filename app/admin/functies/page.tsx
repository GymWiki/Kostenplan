import { prismaBasis } from "@/app/lib/prisma";
import { zetFlagBereikAction, maakFlagAction } from "@/app/lib/actions/functies";
import { Button } from "@/app/components/shadcn/button";
import { Input } from "@/app/components/shadcn/input";
import { NativeSelect } from "@/app/components/shadcn/native-select";

export const metadata = { title: "Functies" };

const LABELS = { UIT: "Uit", TEST: "Alleen testaccounts", ADMIN: "Alleen beheerders", IEDEREEN: "Iedereen" } as const;

// Nieuwe functies worden in productie meegeleverd maar staan eerst alleen aan voor het testaccount, tot jij ze voor iedereen aanzet.
export default async function AdminFuncties({ searchParams }: { searchParams: Promise<{ opgeslagen?: string; fout?: string }> }) {
  const sp = await searchParams;
  const flags = await prismaBasis.featureFlag.findMany({ orderBy: { sleutel: "asc" } });
  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Functies</h1>
        <p className="text-sm text-muted-foreground">Bepaal per functie wie hem ziet. In de code vraag je dit op met <code>isEnabled(&quot;sleutel&quot;)</code> (server) of <code>useIsEnabled(&quot;sleutel&quot;)</code> (client).</p>
      </div>
      {sp.opgeslagen && <p role="status" className="rounded-lg border border-border bg-secondary px-4 py-2 text-sm font-medium">Opgeslagen.</p>}
      {sp.fout && <p role="alert" className="rounded-lg border border-destructive bg-destructive/10 px-4 py-2 text-sm font-medium text-destructive">{sp.fout === "bestaat" ? "Deze sleutel bestaat al." : "Vul een sleutel (kleine letters en streepjes) en een omschrijving in."}</p>}
      <ul className="flex flex-col gap-3">
        {flags.map((f) => (
          <li key={f.sleutel} className="flex flex-wrap items-end justify-between gap-3 rounded-xl border border-border bg-card p-4">
            <div className="min-w-0">
              <p className="font-mono text-sm font-semibold text-foreground">{f.sleutel}</p>
              <p className="text-sm text-muted-foreground">{f.omschrijving}</p>
            </div>
            <form action={zetFlagBereikAction} className="flex items-end gap-2">
              <input type="hidden" name="sleutel" value={f.sleutel} />
              <label className="flex flex-col gap-1 text-sm font-medium text-foreground">
                Zichtbaar voor
                <NativeSelect name="bereik" defaultValue={f.bereik}>
                  {Object.entries(LABELS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
                </NativeSelect>
              </label>
              <Button type="submit">Opslaan</Button>
            </form>
          </li>
        ))}
        {flags.length === 0 && <li className="text-sm text-muted-foreground">Nog geen functies.</li>}
      </ul>
      <form action={maakFlagAction} className="flex flex-wrap items-end gap-3 rounded-xl border border-border p-4">
        <label className="flex flex-col gap-1 text-sm font-medium text-foreground">Sleutel<Input name="sleutel" placeholder="nieuwe-functie" required /></label>
        <label className="flex min-w-[16rem] flex-1 flex-col gap-1 text-sm font-medium text-foreground">Omschrijving<Input name="omschrijving" placeholder="Wat doet deze functie?" required /></label>
        <Button type="submit">Functie toevoegen</Button>
      </form>
    </div>
  );
}
