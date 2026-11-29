export type Blok =
  | { k: "p"; t: string }
  // Genummerd artikellid, bijvoorbeeld "7.4".
  | { k: "clause"; nr: string; t: string }
  | { k: "list"; items: string[] }
  // Begrip of label met uitleg: [term, tekst].
  | { k: "def"; items: [string, string][] }
  | { k: "citaat"; t: string }
  | { k: "tabel"; kop: string[]; rijen: string[][] };

export type Sectie = { id: string; titel: string; niveau: 2 | 3; blokken: Blok[] };

export type JuridischDocument = {
  titel: string;
  versie: string;
  geldigVanaf: { iso: string; tekst: string };
  secties: Sectie[];
};
