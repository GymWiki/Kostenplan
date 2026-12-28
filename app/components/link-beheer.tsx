"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/app/components/shadcn/button";
import { ConfirmDialog } from "@/app/components/ui/confirm-dialog";
import { zetLinkIngetrokkenAction } from "@/app/lib/actions/links";

// Intrekken (en herstellen) van de persoonlijke link die de klant gebruikt voor een offerte of factuur.
export function LinkBeheer({ soort, id, ingetrokken }: { soort: "offerte" | "factuur"; id: string; ingetrokken: boolean }) {
  const router = useRouter();
  const [bezig, start] = useTransition();
  const [open, setOpen] = useState(false);
  const [fout, setFout] = useState<string | null>(null);
  const woord = soort === "offerte" ? "offerte" : "factuur";
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
      <span className={ingetrokken ? "font-semibold text-destructive" : "text-muted-foreground"} role={fout ? "alert" : undefined}>
        {fout ?? (ingetrokken ? "De link voor de klant is ingetrokken." : `De klant opent deze ${woord} via een persoonlijke link.`)}
      </span>
      <Button type="button" variant="outline" size="sm" onClick={() => setOpen(true)}>
        {ingetrokken ? "Link herstellen" : "Link intrekken"}
      </Button>
      <ConfirmDialog
        open={open}
        onClose={() => setOpen(false)}
        pending={bezig}
        variant={ingetrokken ? "primary" : "destructive"}
        title={ingetrokken ? "Link herstellen?" : "Link intrekken?"}
        description={
          ingetrokken
            ? `De klant kan de ${woord} daarna weer openen met dezelfde link.`
            : `De klant kan de ${woord} daarna niet meer openen met de link die al is verstuurd. Je kunt de link later herstellen.`
        }
        confirmLabel={ingetrokken ? "Herstellen" : "Intrekken"}
        onConfirm={() =>
          start(async () => {
            const r = await zetLinkIngetrokkenAction(soort, id, !ingetrokken);
            setFout(r.ok ? null : "Dit lukte niet. Probeer het zo opnieuw.");
            setOpen(false);
            router.refresh();
          })
        }
      />
    </div>
  );
}
