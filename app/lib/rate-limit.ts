// Eenvoudige snelheidslimiet per sleutel (bv. IP of rekentool) met een glijdend venster, in het geheugen van dit proces.
// Bewust simpel: op een serverless platform geldt de limiet per instantie, en dat is genoeg om een ronddolend script
// of een onhandige herhaling te stoppen. De harde grens per rekentool staat in de database (zie lead-aanmaken).
const treffers = new Map<string, number[]>();

export function teVeelVerzoeken(sleutel: string, max: number, vensterMs: number, nu: number = Date.now()): boolean {
  const vanaf = nu - vensterMs;
  const lijst = (treffers.get(sleutel) ?? []).filter((t) => t > vanaf);
  if (lijst.length >= max) {
    treffers.set(sleutel, lijst);
    return true;
  }
  lijst.push(nu);
  treffers.set(sleutel, lijst);
  // Opruimen: voorkom dat de map blijft groeien.
  if (treffers.size > 5000) for (const [k, v] of treffers) if (v.every((t) => t <= vanaf)) treffers.delete(k);
  return false;
}

export function resetRateLimit(): void {
  treffers.clear();
}
