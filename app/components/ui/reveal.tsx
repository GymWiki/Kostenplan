import { cn } from "@/app/lib/cn";

// Zachte instap bij het scrollen voor onderdelen onder de vouw. Alleen CSS
// (`animation-timeline: view()`, zie landing.css): de inhoud is altijd gewoon
// zichtbaar en wordt niet verborgen tot JavaScript draait; browsers zonder
// ondersteuning en gebruikers met prefers-reduced-motion zien geen animatie.
export function Reveal({
  children,
  className,
  as: Element = "div",
}: {
  children: React.ReactNode;
  className?: string;
  // "li" voor items in een lijst, zodat de lijststructuur geldig blijft.
  as?: "div" | "li";
  // Bewaard voor bestaande aanroepen; bij scroll-gestuurde animatie niet meer nodig.
  delay?: number;
}) {
  return <Element className={cn("v2-onthul", className)}>{children}</Element>;
}
