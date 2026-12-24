import "server-only";

import { prismaBasis } from "@/app/lib/prisma";

// Een testaccount verstuurt nooit echte mail: de mail wordt hier bewaard en staat in "Verzonden testmails" in het support-dashboard.
export async function bewaarTestMail(mail: { companyId: string; bron: string; aan: string; onderwerp: string; tekst: string }): Promise<void> {
  await prismaBasis.testMail.create({ data: { ...mail, tekst: mail.tekst.slice(0, 20_000) } });
}

export async function isTestBedrijf(companyId: string): Promise<boolean> {
  const c = await prismaBasis.company.findUnique({ where: { id: companyId }, select: { isTest: true } });
  return c?.isTest === true;
}

const TEST_MAIL_DOMEIN = "@testomgeving.kostenplan.invalid";

// Geeft true als de mail is omgeleid (dan niet versturen). Een mail wordt omgeleid als hij van een testbedrijf komt, of aan een
// testadres gaat (dat bestaat alleen in onze database en kan nergens bezorgd worden).
export async function leidTestMailOm(m: { bron: string; aan: string; onderwerp: string; tekst: string; companyId?: string }): Promise<boolean> {
  let companyId = m.companyId;
  let test = companyId ? await isTestBedrijf(companyId) : false;
  if (!test && m.aan.toLowerCase().endsWith(TEST_MAIL_DOMEIN)) {
    const c = await prismaBasis.company.findFirst({ where: { creator: { email: m.aan } }, select: { id: true } });
    companyId = c?.id;
    test = true;
  }
  if (!test) return false;
  await bewaarTestMail({ companyId: companyId ?? "onbekend", bron: m.bron, aan: m.aan, onderwerp: m.onderwerp, tekst: m.tekst });
  return true;
}
