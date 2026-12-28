"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useFormAutosave, type AutosaveStatus } from "../producten/editor/use-autosave";
import { updateEmbedConfigAction } from "@/app/lib/actions/tools";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/app/components/shadcn/card";
import { DecimalInput } from "@/app/components/shadcn/input";
import { Label } from "@/app/components/shadcn/label";
import { NativeSelect as Select } from "@/app/components/shadcn/native-select";
import { Switch } from "@/app/components/ui/switch";
import type { ToolEmbedConfig } from "@/app/lib/tools";

// Embedinstellingen (Deel 27 van de opdracht) — updateEmbedConfigAction
// revalidateert de pagina zelf, dus de embedcode/preview eronder (die
// server-side wordt opgebouwd) ververst vanzelf mee na opslaan.
export function EmbedSettingsForm({
  toolId,
  embedConfig,
  onStatus,
}: {
  toolId: string;
  embedConfig: ToolEmbedConfig;
  onStatus?: (s: { status: AutosaveStatus; fout: string | null; ongeldig: boolean; opnieuw: () => void }) => void;
}) {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [veldFout, setVeldFout] = useState<string | null>(null);
  // Automatisch opslaan; een waarde die niet klopt wordt niet bewaard en krijgt een melding.
  const auto = useFormAutosave(formRef, async (data) => {
    const r = await updateEmbedConfigAction(toolId, null, data);
    setVeldFout(r?.error ?? null);
    // De embedcode eronder volgt de nieuwe instellingen.
    if (r?.success) router.refresh();
    return { ok: true };
  });
  const { status, fout: opslagFout, opnieuw } = auto;
  useEffect(() => {
    onStatus?.({ status, fout: opslagFout, ongeldig: veldFout !== null, opnieuw });
  }, [status, opslagFout, veldFout, opnieuw, onStatus]);
  const [breedte, setBreedte] = useState(embedConfig.breedte);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Instellingen</CardTitle>
        <CardDescription>Hoe de ingesloten rekentool eruitziet op de website van je klant.</CardDescription>
      </CardHeader>
      <CardContent>
        <form ref={formRef} onChange={auto.onChange} onSubmit={(e) => e.preventDefault()} className="flex flex-col gap-4">
          {veldFout && <p role="alert" className="text-sm font-medium text-destructive">{veldFout} Tot dan blijft de vorige instelling staan.</p>}

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="breedte">Breedte</Label>
              <Select id="breedte" name="breedte" value={breedte} onChange={(e) => setBreedte(e.target.value as ToolEmbedConfig["breedte"])}>
                <option value="VOLLEDIG">Volledige breedte van de omgeving</option>
                <option value="VAST">Vaste breedte</option>
              </Select>
            </div>
            {/* Blijft in het formulier (verborgen bij volledige breedte): de server leest het veld altijd mee. */}
            <div className={breedte === "VAST" ? "flex flex-col gap-1.5" : "hidden"}>
              <Label htmlFor="vasteBreedtePx">Vaste breedte (px)</Label>
              <DecimalInput id="vasteBreedtePx" name="vasteBreedtePx" defaultValue={embedConfig.vasteBreedtePx} />
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="minimaleHoogtePx">Minimale hoogte (px)</Label>
            <DecimalInput id="minimaleHoogtePx" name="minimaleHoogtePx" defaultValue={embedConfig.minimaleHoogtePx} />
            <p className="text-xs text-muted-foreground">
              Past zich daarna automatisch aan de inhoud aan — dit is alleen het startpunt, voorkomt een
              lege sprong bij het laden.
            </p>
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="radiusPx">Afronding hoeken (px)</Label>
            <DecimalInput id="radiusPx" name="radiusPx" defaultValue={embedConfig.radiusPx} />
          </div>

          <label className="flex items-center justify-between gap-3 rounded-lg border border-border px-4 py-3">
            <span className="text-sm font-medium text-foreground">Rand tonen rond de rekentool</span>
            <Switch name="toonBorder" defaultChecked={embedConfig.toonBorder} />
          </label>

          <label className="flex items-center justify-between gap-3 rounded-lg border border-border px-4 py-3">
            <span className="text-sm font-medium text-foreground">
              Transparante achtergrond (neemt de achtergrondkleur van je website over)
            </span>
            <Switch name="transparanteAchtergrond" defaultChecked={embedConfig.transparanteAchtergrond} />
          </label>

          <p className="text-sm text-muted-foreground">Wijzigingen worden automatisch opgeslagen.</p>
        </form>
      </CardContent>
    </Card>
  );
}
