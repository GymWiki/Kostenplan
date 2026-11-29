import type { Metadata } from "next";
import { MarketingShell } from "@/app/components/landing/marketing-shell";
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
      <main id="main-content" className="mx-auto w-full max-w-3xl flex-1 px-4 py-16 sm:px-6 sm:py-20">
        <JuridischDocumentWeergave doc={PRIVACYVERKLARING} />
      </main>
    </MarketingShell>
  );
}
