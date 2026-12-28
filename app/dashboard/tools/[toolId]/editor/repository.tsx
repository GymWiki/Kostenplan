"use client";

import { createContext, useContext } from "react";
import { kopieerWerkzaamheidAction, hernoemRekentoolAction, slaWeergaveOpAction, zetWerkzaamhedenVolgordeAction, type Resultaat } from "@/app/lib/actions/rekentools";
import type { WeergaveConfig } from "@/app/lib/weergave/config";
import {
  createWerkzaamheidAction,
  deleteWerkzaamheidAction,
  saveTarievenAction,
  saveWerkzaamheidAction,
  setWerkzaamheidActiefAction,
  type AanmaakResultaat,
  type OpslaanResultaat,
  type TarievenResultaat,
} from "@/app/lib/actions/werkzaamheden";
import { laadWerkzaamhedenAction, slaWerkzaamhedenBulkAction, type BulkItem, type BulkResultaat } from "@/app/lib/actions/werkzaamheden-bulk";
import { wijzigProductEenheidAction } from "@/app/lib/actions/werktempo";
import type { ProductEenheidInvoer } from "@/app/lib/werktempo-server";
import type { ProductMetRelaties, WerkzaamheidDraft } from "@/app/lib/werkzaamheid";

// Waar de editor zijn gegevens leest en schrijft. Eén editor, twee opslagplaatsen:
// ServerRepository (ingelogd: de database via server actions, zoals altijd) en
// LocalDraftRepository (gast: alleen in de browser, zie app/probeer). De editor
// zelf weet niet welke van de twee hij gebruikt.
export interface EditorRepository {
  // Gast: alles blijft in de browser; delen die iets versturen of publiek tonen zijn vergrendeld.
  readonly gast: boolean;
  slaWerkzaamheidOp(productId: string, draft: WerkzaamheidDraft, basis?: string): Promise<OpslaanResultaat>;
  maakWerkzaamheid(toolId: string, draft: WerkzaamheidDraft, presetId: string | null): Promise<AanmaakResultaat>;
  zetActief(productId: string, actief: boolean): Promise<{ ok: boolean }>;
  verwijderWerkzaamheid(productId: string): Promise<{ ok: boolean }>;
  zetVolgorde(toolId: string, ids: string[]): Promise<Resultaat>;
  hernoemRekentool(toolId: string, naam: string): Promise<Resultaat>;
  // Weergave en plaatsing van de klant-rekentool.
  slaWeergaveOp(toolId: string, config: WeergaveConfig): Promise<Resultaat>;
  slaTarievenOp(toolId: string, invoer: { tarief: string; voorrij: string; transport: string }): Promise<TarievenResultaat>;
  // Alleen server: kopiëren uit een andere rekentool.
  kopieerWerkzaamheid?(bronProductId: string, doelToolId: string): Promise<{ ok: true; productId: string } | { ok: false; error: string }>;
  // Alleen server: de eenheid van het werktempo van één onderdeel wijzigen (eenheid en omgerekend werktempo samen, in één keer).
  wijzigWerktempoEenheid?(productId: string, invoer: ProductEenheidInvoer): Promise<{ ok: true } | { ok: false; error: string }>;
  // Alleen server (tabelmodus): alle gewijzigde onderdelen in één transactie opslaan, en de actuele stand ophalen.
  slaBulkOp?(items: BulkItem[]): Promise<BulkResultaat>;
  laadAlleWerkzaamheden?(toolId: string): Promise<{ ok: true; producten: ProductMetRelaties[] } | { ok: false; error: string }>;
  // Alleen lokaal: de actuele onderdelen opnieuw opbouwen na een wijziging.
  laadProducten?(): ProductMetRelaties[];
}

export const serverRepository: EditorRepository = {
  gast: false,
  slaWerkzaamheidOp: (id, draft, basis) => saveWerkzaamheidAction(id, draft, basis),
  maakWerkzaamheid: (toolId, draft, presetId) => createWerkzaamheidAction(toolId, draft, presetId),
  zetActief: (id, actief) => setWerkzaamheidActiefAction(id, actief),
  verwijderWerkzaamheid: (id) => deleteWerkzaamheidAction(id),
  zetVolgorde: (toolId, ids) => zetWerkzaamhedenVolgordeAction(toolId, ids),
  hernoemRekentool: (toolId, naam) => hernoemRekentoolAction(toolId, naam),
  slaWeergaveOp: (toolId, config) => slaWeergaveOpAction(toolId, config),
  slaTarievenOp: (toolId, invoer) => saveTarievenAction(toolId, invoer),
  kopieerWerkzaamheid: (bron, doel) => kopieerWerkzaamheidAction(bron, doel),
  wijzigWerktempoEenheid: (id, invoer) => wijzigProductEenheidAction(id, invoer),
  slaBulkOp: (items) => slaWerkzaamhedenBulkAction(items),
  laadAlleWerkzaamheden: (toolId) => laadWerkzaamhedenAction(toolId),
};

const RepositoryContext = createContext<EditorRepository>(serverRepository);

export const RepositoryProvider = RepositoryContext.Provider;
export const useEditorRepository = () => useContext(RepositoryContext);
