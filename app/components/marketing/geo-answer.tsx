// Kort, direct antwoord-blok bovenaan een sectie (GEO: AI-antwoordmachines citeren het makkelijkst een op zichzelf
// staande, feitelijke alinea die meteen met het antwoord opent). Puur presentationeel; de tekst bepaalt de feiten.
export function GeoAnswer({ children }: { children: React.ReactNode }) {
  return <p className="v2-geo text-(--v2-ink)">{children}</p>;
}
