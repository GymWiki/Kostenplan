import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/app/lib/supabase/server";
import { isAdminClaim } from "@/app/lib/admin-rechten";
import { logAdminActie } from "@/app/lib/admin-log";
import { maakAdminSessie } from "@/app/lib/admin-modus";
import { isTestSleutel, testAccount } from "@/app/lib/testomgeving/accounts";
import { resetTestBedrijf, zorgVoorTestBedrijf } from "@/app/lib/testomgeving/seed";

// Start of reset een testaccount. Server-side afgedwongen: zonder inlog 401, zonder admin-claim 403, en alleen vanaf onze eigen
// pagina's (Origin-controle). Er zit geen service key in de client: de knop is een gewoon formulier naar deze route.
export async function POST(req: NextRequest) {
  const origin = req.headers.get("origin");
  if (origin && origin !== req.nextUrl.origin) return NextResponse.json({ fout: "Niet toegestaan." }, { status: 403 });

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ fout: "Niet ingelogd." }, { status: 401 });
  if (!isAdminClaim(user)) return NextResponse.json({ fout: "Alleen voor beheerders." }, { status: 403 });

  const form = await req.formData();
  const actie = String(form.get("actie") ?? "");
  const sleutel = form.get("sleutel");
  if (!isTestSleutel(sleutel) || (actie !== "start" && actie !== "reset")) return NextResponse.json({ fout: "Onbekende actie." }, { status: 400 });
  const admin = { id: user.id, email: user.email ?? "" };
  const naar = (pad: string) => NextResponse.redirect(new URL(pad, req.nextUrl.origin), 303);

  if (actie === "reset") {
    const { companyId } = await resetTestBedrijf(sleutel);
    await logAdminActie(admin, { companyId, model: "Testomgeving", actie: "reset-testomgeving", nieuw: { account: testAccount(sleutel).naam } });
    return naar(`/admin/testomgeving?gereset=${sleutel}`);
  }
  const { companyId } = await zorgVoorTestBedrijf(sleutel);
  await maakAdminSessie(admin, companyId);
  await logAdminActie(admin, { companyId, model: "Testomgeving", actie: "start-testomgeving", nieuw: { account: testAccount(sleutel).naam } });
  return naar("/dashboard");
}
