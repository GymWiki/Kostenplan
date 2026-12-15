import type { ImportStatus } from "@/app/generated/prisma/client";

// Interne statussen (alleen admin) en wat de hovenier ervan ziet: Ontvangen → In behandeling → Klaar.
export const INTERNE_STATUS_LABEL: Record<ImportStatus, string> = {
  ONTVANGEN: "Ontvangen",
  CONCEPT: "Concept",
  IN_REVIEW: "In review",
  KLAAR: "Klaar",
  LIVE: "Live",
  WACHTLIJST: "Wachtlijst",
};

export const INTERNE_STATUS_VOLGORDE: ImportStatus[] = ["ONTVANGEN", "CONCEPT", "IN_REVIEW", "KLAAR", "LIVE", "WACHTLIJST"];

export type HovenierStatus = "Ontvangen" | "In behandeling" | "Klaar";

export function hovenierStatus(status: ImportStatus): HovenierStatus {
  if (status === "KLAAR" || status === "LIVE") return "Klaar";
  if (status === "CONCEPT" || status === "IN_REVIEW") return "In behandeling";
  return "Ontvangen";
}

export function isImportStatus(waarde: unknown): waarde is ImportStatus {
  return typeof waarde === "string" && (INTERNE_STATUS_VOLGORDE as string[]).includes(waarde);
}
