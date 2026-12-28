import Link from "next/link";
import { Wand2 } from "lucide-react";
import type { HovenierStatus } from "@/app/lib/admin-status";

// Een smalle uitnodiging boven de rekentools: stuur je prijslijst in, of bekijk hoe ver ons team is.
export function InrichtKaart({ status }: { status: HovenierStatus | null }) {
  return (
    <Link href="/dashboard/inrichten" className="mb-4 flex items-center gap-3 rounded-xl border border-border bg-card p-4 hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-accent text-primary"><Wand2 className="h-5 w-5" aria-hidden="true" /></span>
      <span className="min-w-0 flex-1">
        <span className="block font-semibold text-foreground">Wij richten je rekentool in</span>
        <span className="block text-sm text-muted-foreground">{status ? `Je aanvraag: ${status}. Bekijk de voortgang.` : "Stuur ons je prijslijst; ons team zet er een rekentool van klaar."}</span>
      </span>
    </Link>
  );
}
