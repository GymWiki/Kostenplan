"use client";

import { useState, useTransition } from "react";
import { beantwoordVraagAction } from "@/app/lib/actions/inrichten";
import { Button } from "@/app/components/shadcn/button";
import { Textarea } from "@/app/components/shadcn/textarea";

export function VraagFormulier({ id, vraag, antwoord }: { id: string; vraag: string; antwoord: string | null }) {
  const [tekst, setTekst] = useState("");
  const [fout, setFout] = useState<string | null>(null);
  // Het antwoord staat direct in beeld; de pagina haalt de vraag bij het volgende bezoek zelf weer op.
  const [verstuurd, setVerstuurd] = useState<string | null>(null);
  const getoond = antwoord ?? verstuurd;
  const [bezig, start] = useTransition();
  return (
    <div className="flex flex-col gap-2 rounded-xl border border-border bg-card p-4">
      <p className="text-base font-medium text-foreground">{vraag}</p>
      {getoond !== null ? (
        <p className="text-sm text-muted-foreground">Jouw antwoord: {getoond}</p>
      ) : (
        <form
          className="flex flex-col gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            start(async () => {
              const r = await beantwoordVraagAction(id, tekst);
              if (r.ok) setVerstuurd(tekst.trim());
              else setFout(r.fout);
            });
          }}
        >
          <label htmlFor={`antwoord-${id}`} className="text-sm font-semibold text-foreground">Je antwoord</label>
          <Textarea id={`antwoord-${id}`} value={tekst} onChange={(e) => setTekst(e.target.value)} maxLength={1000} />
          {fout && <p role="alert" className="text-sm font-medium text-destructive">{fout}</p>}
          <Button type="submit" className="h-11 w-fit" disabled={bezig}>{bezig ? "Versturen…" : "Antwoord versturen"}</Button>
        </form>
      )}
    </div>
  );
}
