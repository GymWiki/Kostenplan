// Controle van geüploade afbeeldingen op de échte inhoud (de eerste bytes), niet op wat de browser opgeeft.
// SVG is tekst met mogelijk scripts; die laten we alleen toe als er niets actiefs in zit.

export type Herkend = { type: "image/jpeg" | "image/png" | "image/webp" | "image/gif" | "image/svg+xml"; ext: "jpg" | "png" | "webp" | "gif" | "svg" };

const start = (b: Uint8Array, ...bytes: number[]) => bytes.every((x, i) => b[i] === x);

export function herkenAfbeelding(b: Uint8Array): Herkend | null {
  if (b.length < 12) return null;
  if (start(b, 0xff, 0xd8, 0xff)) return { type: "image/jpeg", ext: "jpg" };
  if (start(b, 0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a)) return { type: "image/png", ext: "png" };
  if (start(b, 0x47, 0x49, 0x46, 0x38)) return { type: "image/gif", ext: "gif" };
  if (start(b, 0x52, 0x49, 0x46, 0x46) && b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50) return { type: "image/webp", ext: "webp" };
  const kop = new TextDecoder("utf-8", { fatal: false }).decode(b.subarray(0, 2048)).replace(/^\uFEFF/, "").trimStart().toLowerCase();
  if (kop.startsWith("<svg") || ((kop.startsWith("<?xml") || kop.startsWith("<!--") || kop.startsWith("<!doctype svg")) && kop.includes("<svg"))) {
    return { type: "image/svg+xml", ext: "svg" };
  }
  return null;
}

// Een SVG mag geen scripts, gebeurtenis-attributen, externe verwijzingen, ingebedde pagina's of entiteiten bevatten.
export function svgIsVeilig(tekst: string): boolean {
  const t = tekst.toLowerCase();
  if (/<\s*script|<\s*foreignobject|<\s*iframe|<\s*object|<\s*embed|<\s*audio|<\s*video|<\s*canvas|<\s*style[^>]*@import|<!entity|<!doctype[^>]*\[/.test(t)) return false;
  if (/\son[a-z]+\s*=/.test(t)) return false;
  if (/javascript:|vbscript:|data:text\/html/.test(t)) return false;
  // Verwijzingen mogen alleen naar binnen het bestand (#id) of naar een ingebedde afbeelding (data:image/…).
  for (const m of t.matchAll(/(?:xlink:)?href\s*=\s*["']\s*([^"']*)["']/g)) {
    const doel = m[1].trim();
    if (!(doel.startsWith("#") || /^data:image\/(png|jpeg|jpg|gif|webp);base64,/.test(doel))) return false;
  }
  if (/url\(\s*["']?\s*(?!#)(?!data:image)/.test(t)) return false;
  return true;
}
