import { stopAdminModusAction } from "@/app/lib/actions/admin";

// Zichtbaar zolang de beheerder in een testaccount werkt. Bewust een andere kleur dan de beheerdersbanner (die is oranje): hier raakt
// niets een echte klant.
export function TestBanner({ accountNaam }: { accountNaam: string }) {
  return (
    <div role="status" data-test-banner className="flex shrink-0 flex-wrap items-center justify-between gap-2 bg-indigo-700 px-4 py-2 text-sm font-medium text-white md:px-8">
      <span className="min-w-0">Testomgeving ({accountNaam}): wijzigingen raken geen echte klanten.</span>
      <form action={stopAdminModusAction}>
        <button type="submit" className="min-h-11 cursor-pointer rounded-md bg-white/20 px-3 font-semibold hover:bg-white/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white">
          Terug naar beheer
        </button>
      </form>
    </div>
  );
}
