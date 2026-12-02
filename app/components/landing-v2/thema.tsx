"use client";

import { useSyncExternalStore } from "react";
import { Moon, Sun } from "lucide-react";

type Thema = "licht" | "donker";
const SLEUTEL = "kp-thema";
const GEBEURTENIS = "kp-thema-wijziging";
const DONKER_QUERY = "(prefers-color-scheme: dark)";

// Wat de bezoeker ziet: zijn eigen keuze, anders de instelling van het apparaat.
function huidig(): Thema {
  const gekozen = document.documentElement.dataset.v2Thema;
  if (gekozen === "licht" || gekozen === "donker") return gekozen;
  return window.matchMedia(DONKER_QUERY).matches ? "donker" : "licht";
}

function abonneer(cb: () => void) {
  const m = window.matchMedia(DONKER_QUERY);
  m.addEventListener("change", cb);
  window.addEventListener(GEBEURTENIS, cb);
  return () => {
    m.removeEventListener("change", cb);
    window.removeEventListener(GEBEURTENIS, cb);
  };
}

// Zet de opgeslagen keuze op <html> voordat de pagina geschilderd wordt, zodat er geen flits van het verkeerde thema is.
// Staat vóór de header in de pagina; zonder JavaScript volgt de pagina gewoon het apparaat.
export function ThemaScript() {
  const code = `try{var t=localStorage.getItem("${SLEUTEL}");if(t==="licht"||t==="donker")document.documentElement.dataset.v2Thema=t}catch(e){}`;
  return <script dangerouslySetInnerHTML={{ __html: code }} />;
}

export function ThemaKnop() {
  const thema = useSyncExternalStore(abonneer, huidig, () => "licht" as Thema);
  const naarDonker = thema === "licht";

  function wissel() {
    const nieuw: Thema = naarDonker ? "donker" : "licht";
    document.documentElement.dataset.v2Thema = nieuw;
    try {
      localStorage.setItem(SLEUTEL, nieuw);
    } catch {
      /* opslaan mag falen (privévenster); de keuze geldt dan voor dit bezoek */
    }
    window.dispatchEvent(new Event(GEBEURTENIS));
  }

  return (
    <button
      type="button"
      onClick={wissel}
      aria-label={naarDonker ? "Schakel naar donkere weergave" : "Schakel naar lichte weergave"}
      title={naarDonker ? "Donkere weergave" : "Lichte weergave"}
      className="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full transition-colors hover:bg-(--v2-soft)"
    >
      {naarDonker ? <Moon aria-hidden="true" className="h-5 w-5" strokeWidth={1.75} /> : <Sun aria-hidden="true" className="h-5 w-5" strokeWidth={1.75} />}
    </button>
  );
}
