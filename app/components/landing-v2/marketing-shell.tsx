import "@/app/components/landing-v2/v2.css";
import { v2FontClasses } from "@/app/components/landing-v2/fonts";
import { V2Header } from "@/app/components/landing-v2/header";
import { V2Footer } from "@/app/components/landing-v2/footer";

// Gemeenschappelijke schil voor alle publieke marketingpagina's: dezelfde stijl als de homepage (tokens in
// landing-v2/v2.css), met de hoofdnavigatie van de site en de footer. De bestaande paginacomponenten
// (bg-background, text-foreground, border-border, text-primary, ...) nemen binnen .v2-site vanzelf de
// nieuwe kleuren over, in licht en donker. data-lp blijft staan zodat overlays (zoeken) binnen deze stijl renderen.
export function MarketingShell({ children }: { children: React.ReactNode }) {
  return (
    <div data-lp className={`v2 v2-site ${v2FontClasses} flex min-h-screen flex-col`}>
      <V2Header variant="site" />
      {children}
      <V2Footer />
    </div>
  );
}
