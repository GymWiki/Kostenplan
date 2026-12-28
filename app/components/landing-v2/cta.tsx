"use client";

import Link from "next/link";
import { trackKlik, type KlikActie, type KlikBron } from "@/app/lib/landing/track";

export function V2Cta({
  href,
  bron,
  actie = "cta",
  pakket,
  variant = "primair",
  className = "",
  children,
}: {
  href: string;
  bron: KlikBron;
  actie?: KlikActie;
  pakket?: string;
  variant?: "primair" | "licht" | "ghost";
  className?: string;
  children: React.ReactNode;
}) {
  const v = variant === "licht" ? "v2-btn-light" : variant === "ghost" ? "v2-btn-ghost" : "";
  return (
    <Link href={href} onClick={() => trackKlik(bron, actie, pakket ? { pakket } : undefined)} className={`v2-btn sm:whitespace-nowrap ${v} ${className}`}>
      {children}
    </Link>
  );
}
