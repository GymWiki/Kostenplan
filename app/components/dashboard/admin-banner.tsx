import { stopAdminModusAction } from "@/app/lib/actions/admin";

// Zichtbaar zolang een beheerder namens een klant meekijkt (admin-modus). Alles wat je hier wijzigt komt in het auditlog.
export function AdminBanner({ bedrijfsnaam }: { bedrijfsnaam: string }) {
  return (
    <div role="status" data-admin-banner className="flex shrink-0 flex-wrap items-center justify-between gap-2 bg-warning px-4 py-2 text-sm font-medium text-white md:px-8">
      <span className="min-w-0">Beheerdersmodus: je werkt namens {bedrijfsnaam}. Wijzigingen worden vastgelegd.</span>
      <form action={stopAdminModusAction}>
        <button type="submit" className="min-h-11 cursor-pointer rounded-md bg-white/20 px-3 font-semibold hover:bg-white/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white">
          Stoppen en terug naar beheer
        </button>
      </form>
    </div>
  );
}
