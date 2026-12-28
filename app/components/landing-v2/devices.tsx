import { bouwDemoDraft, STIJLEN } from "@/app/lib/landing/demo-data";
import { draftNaarKosten, draftNaarProducten } from "@/app/lib/draft-editor";
import { berekenKostenOpbouw } from "@/app/lib/werkzaamheid-kosten";
import { presetById } from "@/app/lib/presets";
import { formatCurrency } from "@/app/lib/format";
import type { PreviewProduct } from "@/app/lib/werkzaamheid";

// Hero-beeld: de website van een fictieve hovenier met de rekentool erop, op een computerscherm en op een telefoon.
// De bedragen komen uit dezelfde rekenmotor als de editor, met de voorbeeldprijzen uit de presets (bestrating, klinkers, 5 x 4 m).
const STIJL = STIJLEN.groenhof;

export function HeroDevices() {
  const draft = bouwDemoDraft(STIJL);
  const producten = draftNaarProducten(draft);
  const kosten = draftNaarKosten(draft);
  const namen = draft.calculator.werkzaamheden.map((w) => w.draft.naam);
  const preset = presetById(draft.calculator.werkzaamheden[0].presetId ?? "")!;
  const product = producten[0] as unknown as PreviewProduct;
  const klinkers = product.materiaalCategorieen[0].materialen[1];
  const o = berekenKostenOpbouw({ product, optieId: klinkers.id, hoeveelheid: preset.voorbeeldHoeveelheid, costSettings: kosten });
  const pct = (kosten as { btwPercentage?: number }).btwPercentage ?? 21;
  const btw = Math.round(o.totaal * pct) / 100;
  const incl = o.totaal + btw;

  const regels: [string, number][] = [
    [klinkers.naam, o.materiaal],
    ["Arbeid", o.arbeid],
    ["Voorrijkosten", o.voorrijkosten],
    ["Btw " + pct + "%", btw],
  ];

  const kop = <div className="mk-banner">Tuinaanleg en onderhoud</div>;

  const velden = (
    <div className="mk-box">
      <div className="mk-box-top">
        <div>
          <b>{namen[0]}</b>
          <small>{preset.uitleg}</small>
        </div>
        <span className="mk-est">≈ {formatCurrency(Math.round(incl))}</span>
      </div>
      <div className="mk-fields">
        <div className="mk-field">
          <span>Lengte</span>
          <div className="mk-input">5 meter</div>
        </div>
        <div className="mk-field">
          <span>Breedte</span>
          <div className="mk-input">4 meter</div>
        </div>
        <div className="mk-field" style={{ gridColumn: "1 / -1" }}>
          <span>Materiaal</span>
          <div className="mk-input wide">
            {klinkers.naam} · {formatCurrency(preset.materialen[1].prijs)} / m²
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div
      className="v2-devices"
      role="img"
      aria-label={`Voorbeeld: de website van een hovenier met de rekentool erop, op een computerscherm en op een telefoon. Een terras van 5 bij 4 meter in klinkers komt op ${formatCurrency(incl)} inclusief btw.`}
      style={{ ["--mk-brand" as string]: STIJL.kleur, ["--mk-bg" as string]: STIJL.achtergrond }}
    >
      <div aria-hidden="true">
        {/* Computerscherm */}
        <div className="mk mk-win v2-devin-win">
          <div className="mk-bar">
            <span className="mk-dots">
              <i />
              <i />
              <i />
            </span>
            <span className="mk-url">{STIJL.site}/rekentool</span>
            <span style={{ width: "2.6em" }} />
          </div>
          <div className="mk-head">
            <span className="mk-brand">
              <span className="mk-logo">{STIJL.letter}</span>
              {STIJL.naam}
            </span>
            <span className="mk-nav">
              <span>Diensten</span>
              <span>Projecten</span>
              <span className="on">Rekentool</span>
              <span>Contact</span>
            </span>
          </div>
          {kop}
          <div className="mk-main">
            <div>
              <div className="mk-h">Stel je project samen</div>
              <div className="mk-sub">Kies een onderdeel en zie direct wat het ongeveer kost.</div>
              <div className="mk-cards">
                {namen.map((n, i) => (
                  <div key={n} className={`mk-card${i === 0 ? " on" : ""}`}>
                    {n}
                  </div>
                ))}
              </div>
              {velden}
            </div>
            <div className="mk-sum">
              <h4>Jouw prijs</h4>
              {regels.map(([k, v]) => (
                <div key={k} className="mk-row">
                  <span>{k}</span>
                  <span>{formatCurrency(v)}</span>
                </div>
              ))}
              <div className="mk-total">
                <span>Totaal incl. btw</span>
                <b>{formatCurrency(incl)}</b>
              </div>
              <div className="mk-btn">Verstuur aanvraag</div>
            </div>
          </div>
        </div>

        {/* Telefoon */}
        <div className="mk mk-phone v2-devin-tel">
          <div className="mk-screen">
            <span className="mk-notch" />
            <div className="mk-head">
              <span className="mk-brand">
                <span className="mk-logo">{STIJL.letter}</span>
                {STIJL.naam}
              </span>
              <span className="mk-burger">
                <i />
                <i />
                <i />
              </span>
            </div>
            {kop}
            <div className="mk-main">
              <div className="mk-h">Stel je project samen</div>
              <div className="mk-cards">
                {namen.map((n, i) => (
                  <div key={n} className={`mk-card${i === 0 ? " on" : ""}`}>
                    {n}
                  </div>
                ))}
              </div>
              {velden}
              <div className="mk-total">
                <span>Totaal incl. btw</span>
                <b>{formatCurrency(incl)}</b>
              </div>
              <div className="mk-btn">Verstuur aanvraag</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
