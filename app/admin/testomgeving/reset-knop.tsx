"use client";

import { useRef, useState } from "react";
import { Button } from "@/app/components/shadcn/button";
import { ConfirmDialog } from "@/app/components/ui/confirm-dialog";

// Reset met bevestiging: pas na "Ja, reset" wordt het formulier naar de server gestuurd.
export function ResetKnop({ sleutel, naam }: { sleutel: string; naam: string }) {
  const [open, setOpen] = useState(false);
  const form = useRef<HTMLFormElement>(null);
  return (
    <>
      <form ref={form} method="post" action="/api/admin/testomgeving">
        <input type="hidden" name="actie" value="reset" />
        <input type="hidden" name="sleutel" value={sleutel} />
        <Button type="button" variant="outline" onClick={() => setOpen(true)}>
          Testomgeving resetten
        </Button>
      </form>
      <ConfirmDialog
        open={open}
        onClose={() => setOpen(false)}
        onConfirm={() => form.current?.requestSubmit()}
        title={`${naam} resetten?`}
        description="Alle rekentools, aanvragen en offertes van dit testaccount worden vervangen door de voorbeelddata. Echte klanten blijven onaangeroerd."
        confirmLabel="Ja, reset"
        variant="primary"
      />
    </>
  );
}
