import { Schibsted_Grotesk, Geist_Mono } from "next/font/google";

// Eén grotesk voor koppen en tekst, een mono alleen voor bedragen en maatlabels.
export const v2Sans = Schibsted_Grotesk({ subsets: ["latin"], variable: "--font-v2-sans", display: "swap" });
export const v2Mono = Geist_Mono({ subsets: ["latin"], weight: ["400", "500"], variable: "--font-v2-mono", display: "swap", preload: false });
export const v2FontClasses = `${v2Sans.variable} ${v2Mono.variable}`;
