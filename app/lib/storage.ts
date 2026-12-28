import "server-only";

import { createClient } from "@/app/lib/supabase/server";
import { herkenAfbeelding, svgIsVeilig } from "@/app/lib/afbeelding-controle";

// Must exist in Supabase Storage as a public bucket before this works — see
// README.md "Foto's voor materialen en extra opties" for the exact setup
// steps (bucket + RLS policies), which can't be scripted from here.
const BUCKET = "product-fotos";

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB


// Duck-types a FormData entry as an uploaded file instead of `instanceof
// File`, which can fail across realms (e.g. if the File that shows up in
// server-parsed FormData isn't the exact same global constructor reference
// as the one this module sees) and would otherwise silently skip the
// upload with no error at all.
export function isUploadedFile(value: FormDataEntryValue | null): value is File {
  return (
    typeof value === "object" &&
    value !== null &&
    typeof (value as { size?: unknown }).size === "number" &&
    (value as { size: number }).size > 0 &&
    typeof (value as { arrayBuffer?: unknown }).arrayBuffer === "function"
  );
}

export async function uploadFoto(
  companyId: string,
  file: File
): Promise<{ url: string; error?: undefined } | { url?: undefined; error: string }> {
  if (file.size > MAX_FILE_SIZE) {
    return { error: "Afbeelding is te groot (max 5MB)." };
  }
  // Het type komt uit de inhoud van het bestand, niet uit wat de browser opgeeft.
  const bytes = new Uint8Array(await file.arrayBuffer());
  const herkend = herkenAfbeelding(bytes);
  if (!herkend) {
    return { error: "Alleen JPG, PNG, WEBP, GIF of SVG-afbeeldingen zijn toegestaan." };
  }
  if (herkend.type === "image/svg+xml" && !svgIsVeilig(new TextDecoder().decode(bytes))) {
    return { error: "Deze SVG bevat onderdelen die niet zijn toegestaan. Gebruik een PNG of JPG." };
  }

  const supabase = await createClient();
  const path = `${companyId}/${crypto.randomUUID()}.${herkend.ext}`;

  const { error } = await supabase.storage.from(BUCKET).upload(path, bytes, {
    contentType: herkend.type,
    upsert: false,
  });
  if (error) {
    console.error("Supabase Storage upload failed:", error);
    return { error: "Uploaden is mislukt. Probeer het opnieuw." };
  }

  const { data } = supabase.storage.from(BUCKET).getPublicUrl(path);
  return { url: data.publicUrl };
}

// Best-effort cleanup when a photo is replaced or removed — failures here
// shouldn't block the surrounding save, they just leave an orphaned file.
export async function deleteFoto(url: string) {
  const marker = `/object/public/${BUCKET}/`;
  const idx = url.indexOf(marker);
  if (idx === -1) return;
  const path = url.slice(idx + marker.length);

  const supabase = await createClient();
  await supabase.storage.from(BUCKET).remove([path]);
}

// Offerte-PDF's (zie app/lib/offerte-pdf.tsx) — server-side gegenereerd als
// Buffer, dus geen File/uploadFoto()-pad. Vast pad per offerte (upsert:
// true) zodat opnieuw delen de vorige PDF gewoon overschrijft in plaats van
// oude versies te laten rondslingeren.
export async function uploadOffertePdf(
  companyId: string,
  offerteId: string,
  bestand: Buffer
): Promise<{ url: string; error?: undefined } | { url?: undefined; error: string }> {
  const supabase = await createClient();
  const path = `${companyId}/offertes/${offerteId}.pdf`;

  const { error } = await supabase.storage.from(BUCKET).upload(path, bestand, {
    contentType: "application/pdf",
    upsert: true,
  });
  if (error) {
    console.error("Supabase Storage upload (offerte-pdf) failed:", error);
    return { error: "PDF opslaan is mislukt." };
  }

  const { data } = supabase.storage.from(BUCKET).getPublicUrl(path);
  return { url: data.publicUrl };
}

// Sanity-check voor logoUrl-waarden die niet via een echte file-upload
// binnenkomen (zie extractedLogoUrl in app/lib/actions/branding.ts) — een
// client-aangeleverde URL-string mag nooit blind vertrouwd worden, maar
// hier gaat het altijd om een URL die onze eigen extractie-route zelf al
// naar deze bucket heeft geüpload, dus is een marker-check voldoende.
export function isOwnStorageUrl(url: string, companyId: string): boolean {
  // Ook de map moet van het eigen bedrijf zijn ({companyId}/…): anders kan een
  // bedrijf naar andermans bestand verwijzen (en het later laten verwijderen).
  return url.includes(`/object/public/${BUCKET}/${companyId}/`) && !url.includes("..");
}

// Algemene voorwaarden (PDF) van een bedrijf, meegestuurd als bijlage bij elke
// offerte. Vast pad per bedrijf; een nieuwe upload overschrijft de vorige.
export const MAX_VOORWAARDEN_BYTES = 10 * 1024 * 1024;
export async function uploadVoorwaardenPdf(
  companyId: string,
  bestand: Buffer
): Promise<{ url: string; error?: undefined } | { url?: undefined; error: string }> {
  const supabase = await createClient();
  const path = `${companyId}/voorwaarden/algemene-voorwaarden.pdf`;
  const { error } = await supabase.storage.from(BUCKET).upload(path, bestand, { contentType: "application/pdf", upsert: true });
  if (error) {
    console.error("Supabase Storage upload (voorwaarden) failed:", error);
    return { error: "Uploaden is mislukt. Probeer het opnieuw." };
  }
  const { data } = supabase.storage.from(BUCKET).getPublicUrl(path);
  // Versieparameter zodat een vervangen bestand niet uit de cache komt.
  return { url: `${data.publicUrl}?v=${Date.now()}` };
}
