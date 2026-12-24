"use client";

import { createContext, useContext } from "react";

const FlagContext = createContext<Record<string, boolean>>({});

// De server bepaalt per bezoeker welke vlaggen aan staan (zie feature-flags.ts); de client leest alleen het resultaat.
export function FeatureFlagProvider({ flags, children }: { flags: Record<string, boolean>; children: React.ReactNode }) {
  return <FlagContext.Provider value={flags}>{children}</FlagContext.Provider>;
}

export function useIsEnabled(sleutel: string): boolean {
  return useContext(FlagContext)[sleutel] === true;
}
