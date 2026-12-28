import type { Metadata } from "next";
import Link from "next/link";
import { requireAdmin } from "@/app/lib/admin";
import { adminFontClasses } from "@/app/lib/admin-fonts";
import { ThemeToggle } from "@/app/components/ui/theme-toggle";
import { Logo } from "@/app/components/ui/logo";

export const metadata: Metadata = { title: { default: "Beheer", template: "%s · Beheer" }, robots: { index: false, follow: false } };

// Support-dashboard. Alleen voor accounts met de admin-claim; iedereen anders krijgt een 404 (zie requireAdmin).
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const admin = await requireAdmin();
  return (
    <div data-admin-theme className={`min-h-screen bg-background text-foreground ${adminFontClasses}`}>
      <header className="sticky top-0 z-30 flex h-14 items-center gap-4 border-b border-border bg-background/90 px-4 backdrop-blur md:px-8">
        <Link href="/admin" className="flex items-center gap-2 text-base font-semibold text-foreground">
          <Logo /> Beheer
        </Link>
        <nav aria-label="Beheer" className="flex items-center gap-1 text-sm font-medium">
          <Link href="/admin" className="rounded-md px-3 py-2 hover:bg-secondary">Klanten</Link>
          <Link href="/admin/instellingen" className="rounded-md px-3 py-2 hover:bg-secondary">Instellingen en cijfers</Link>
          <Link href="/admin/testomgeving" className="rounded-md px-3 py-2 hover:bg-secondary">Testomgeving</Link>
          <Link href="/admin/functies" className="rounded-md px-3 py-2 hover:bg-secondary">Functies</Link>
        </nav>
        <span className="ml-auto hidden truncate text-sm text-muted-foreground sm:block">{admin.email}</span>
        <Link href="/dashboard" className="rounded-md px-3 py-2 text-sm font-medium hover:bg-secondary">Naar mijn dashboard</Link>
        <ThemeToggle />
      </header>
      <main id="main-content" className="mx-auto max-w-[1400px] px-4 py-6 md:px-8 md:py-8">{children}</main>
    </div>
  );
}
