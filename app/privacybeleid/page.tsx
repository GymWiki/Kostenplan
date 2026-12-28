import type { Metadata } from "next";
import { MarketingShell } from "@/app/components/landing-v2/marketing-shell";
import { JuridischDocumentWeergave } from "@/app/components/marketing/juridisch-document";
import { PRIVACYVERKLARING } from "@/app/lib/juridisch/privacyverklaring";

export const metadata: Metadata = {
  title: "Privacyverklaring",
  description: "Lees hoe Kostenplan omgaat met persoonsgegevens van klanten, bezoekers en de klanten van hoveniers.",
  alternates: { canonical: "/privacybeleid" },
};

export default function PrivacybeleidPage() {
  return (
    <MarketingShell>
      <main id="main-content" className="mx-auto w-full max-w-3xl flex-1 px-4 pb-20 pt-10 sm:px-6 sm:pb-28 sm:pt-14">
        <JuridischDocumentWeergave doc={PRIVACYVERKLARING} />
      </main>
    </MarketingShell>
  );
}
