import type { Metadata } from "next";
import { MarketingShell } from "@/app/components/landing/marketing-shell";
import { JuridischDocumentWeergave } from "@/app/components/marketing/juridisch-document";
import { ALGEMENE_VOORWAARDEN } from "@/app/lib/juridisch/algemene-voorwaarden";

export const metadata: Metadata = {
  title: "Algemene voorwaarden",
  description: "Lees de algemene voorwaarden van Kostenplan, de rekentool voor hoveniers, inclusief de verwerkersovereenkomst.",
  alternates: { canonical: "/algemene-voorwaarden" },
};

export default function AlgemeneVoorwaardenPage() {
  return (
    <MarketingShell>
      <main id="main-content" className="mx-auto w-full max-w-3xl flex-1 px-4 py-16 sm:px-6 sm:py-20">
        <JuridischDocumentWeergave doc={ALGEMENE_VOORWAARDEN} inhoudsopgave />
      </main>
    </MarketingShell>
  );
}
