import "server-only";

import { createClient } from "@supabase/supabase-js";

// Privé-bucket voor de bestanden van hoveniers. Alleen de server (met de service-role sleutel) komt erbij: de bucket heeft geen
// policies voor `anon` of `authenticated`, en de sleutel staat nooit in de browser. Het pad is een willekeurig id, nooit de bestandsnaam.
const BUCKET = "import-bestanden";

export const opslagGeconfigureerd = () => Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);

function client() {
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false, autoRefreshToken: false } });
}

export async function bewaarBestand(pad: string, data: Uint8Array, contentType: string): Promise<boolean> {
  const { error } = await client().storage.from(BUCKET).upload(pad, data, { contentType, upsert: false });
  if (error) console.error("[inrichting] bestand bewaren mislukt", error.message);
  return !error;
}

export async function haalBestand(pad: string): Promise<Uint8Array | null> {
  const { data, error } = await client().storage.from(BUCKET).download(pad);
  if (error || !data) return null;
  return new Uint8Array(await data.arrayBuffer());
}

export async function verwijderBestand(pad: string): Promise<void> {
  await client().storage.from(BUCKET).remove([pad]);
}
