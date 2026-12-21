import type { Metadata } from "next";
import { MarketingShell } from "@/app/components/landing-v2/marketing-shell";
import { JuridischDocumentWeergave } from "@/app/components/marketing/juridisch-document";
import { COOKIEVERKLARING } from "@/app/lib/juridisch/cookieverklaring";

export const metadata: Metadata = {
  title: "Cookieverklaring",
  description: "Welke cookies en opslag in je browser Kostenplan gebruikt en waarvoor.",
  alternates: { canonical: "/cookies" },
};

export default function CookiesPage() {
  return (
    <MarketingShell>
      <main id="main-content" className="mx-auto w-full max-w-3xl flex-1 px-4 pb-20 pt-10 sm:px-6 sm:pb-28 sm:pt-14">
        <JuridischDocumentWeergave doc={COOKIEVERKLARING} />
      </main>
    </MarketingShell>
  );
}
