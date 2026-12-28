import Link from "next/link";
import { ArrowRight } from "lucide-react";

// Gedeeld "gerelateerde content"-blok (features, kennisbank en doelgroepen linken naar elkaar): onderaan elke contentpagina.
export type RelatedLink = { title: string; href: string; description: string };

export function RelatedContent({ titel, links }: { titel: string; links: RelatedLink[] }) {
  if (links.length === 0) return null;
  return (
    <div>
      <h2 className="text-2xl leading-[1.1] sm:text-3xl">{titel}</h2>
      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
        {links.map((link) => (
          <Link key={link.href} href={link.href} className="v2-card v2-card-hover group flex flex-col gap-1.5 p-6">
            <span className="text-lg font-semibold tracking-tight">{link.title}</span>
            <span className="text-sm leading-relaxed v2-ink2">{link.description}</span>
            <span className="mt-3 flex items-center gap-1.5 text-sm font-semibold text-(--v2-accent)">
              Lezen
              <ArrowRight aria-hidden="true" className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-0.5" />
            </span>
          </Link>
        ))}
      </div>
    </div>
  );
}
