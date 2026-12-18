import { valideerDraft } from "@/app/lib/werkzaamheid-db";
import type { WerkzaamheidDraft } from "@/app/lib/werkzaamheid";

export const validateDraftVoorTest = (d: WerkzaamheidDraft) => valideerDraft(d);
