import "@/app/components/landing-v2/v2.css";
import { v2FontClasses } from "@/app/components/landing-v2/fonts";
import { ThemaScript } from "@/app/components/landing-v2/thema";
import { BrandHeader } from "@/app/components/ui/brand-header";

// Inloggen, registreren en wachtwoord: dezelfde stijl als de marketingpagina's (tokens via .v2-site).
export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div data-lp className={`v2 v2-site ${v2FontClasses} v2-hero-bg relative flex min-h-screen flex-col`}>
      <ThemaScript />
      <div className="flex flex-1 flex-col items-center justify-center px-4 py-12">
        <BrandHeader href="/" />
        {children}
      </div>
    </div>
  );
}
