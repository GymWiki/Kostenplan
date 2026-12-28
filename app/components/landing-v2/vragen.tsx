import { Plus } from "lucide-react";
import { VRAGEN } from "@/app/lib/landing/feiten";

// Native <details>: werkt zonder JavaScript en alle antwoorden staan in de HTML (SEO, schermlezers).
export function V2Vragen() {
  return (
    <div className="v2-onthul v2-card divide-y divide-(--v2-line) px-6 sm:px-8">
      {VRAGEN.map((v) => (
        <details key={v.vraag} className="group">
          <summary className="flex min-h-14 items-center justify-between gap-6 py-4 text-lg font-semibold tracking-tight">
            {v.vraag}
            <Plus aria-hidden="true" className="v2-plus h-5 w-5 shrink-0 text-(--v2-accent)" />
          </summary>
          <p className="max-w-2xl pb-6 text-base leading-relaxed v2-ink2">{v.antwoord}</p>
        </details>
      ))}
    </div>
  );
}
