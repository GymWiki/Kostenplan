import type { ProductMetRelaties } from "@/app/lib/werkzaamheid";

// Undo/redo voor de tabel: elke stap (ook een bulkactie) is één ingang met de onderdelen vóór en na. Terugzetten is dus altijd
// één stap, ongeacht hoeveel rijen er veranderden. Ongedaan maken raakt alleen onderdelen die er nog zijn.

export type UndoStap = {
  label: string;
  voor: Map<string, ProductMetRelaties>;
  na: Map<string, ProductMetRelaties>;
};

export const MAX_UNDO = 100;

export type UndoStand = { undo: UndoStap[]; redo: UndoStap[] };
export const LEGE_UNDO: UndoStand = { undo: [], redo: [] };

export const voegStapToe = (s: UndoStand, stap: UndoStap): UndoStand => ({ undo: [...s.undo, stap].slice(-MAX_UNDO), redo: [] });

export function ongedaan(s: UndoStand): { stand: UndoStand; stap: UndoStap } | null {
  const stap = s.undo[s.undo.length - 1];
  if (!stap) return null;
  return { stap, stand: { undo: s.undo.slice(0, -1), redo: [...s.redo, stap] } };
}

export function opnieuw(s: UndoStand): { stand: UndoStand; stap: UndoStap } | null {
  const stap = s.redo[s.redo.length - 1];
  if (!stap) return null;
  return { stap, stand: { undo: [...s.undo, stap], redo: s.redo.slice(0, -1) } };
}

// Een onderdeel is verwijderd of nieuw gemaakt: stappen die het raken zijn niet meer veilig terug te zetten.
export const zonderProduct = (s: UndoStand, productId: string): UndoStand => ({
  undo: s.undo.filter((x) => !x.voor.has(productId) && !x.na.has(productId)),
  redo: s.redo.filter((x) => !x.voor.has(productId) && !x.na.has(productId)),
});
