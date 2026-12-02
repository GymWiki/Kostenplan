import type { Metadata } from "next";
import { MarketingShell } from "@/app/components/landing-v2/marketing-shell";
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
      <main id="main-content" className="mx-auto w-full max-w-3xl flex-1 px-4 pb-20 pt-10 sm:px-6 sm:pb-28 sm:pt-14">
        <JuridischDocumentWeergave doc={ALGEMENE_VOORWAARDEN} inhoudsopgave />
      </main>
    </MarketingShell>
  );
}
