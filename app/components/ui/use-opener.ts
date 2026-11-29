import { useLayoutEffect, useRef } from "react";

// Onthoudt welk element de focus had toen een bestuurd venster openging, zodat de focus daar na sluiten naartoe terug kan
// (een Radix-dialoog zonder eigen trigger doet dat niet vanzelf). De layout-effect draait vóór de focus naar binnen gaat.
export function useOpener(open: boolean) {
  const opener = useRef<HTMLElement | null>(null);
  useLayoutEffect(() => {
    if (open) opener.current = document.activeElement as HTMLElement | null;
  }, [open]);
  return opener;
}
