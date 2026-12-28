import { Montserrat, Nunito_Sans } from "next/font/google";

// Huisstijl: titels in Montserrat Bold, subtitels en tekst in Avenir Next (demibold). Avenir Next is een
// betaald lettertype en wordt niet meegeleverd: toestellen die het hebben gebruiken het (zie .v2 in v2.css),
// alle andere vallen terug op Nunito Sans, een open lettertype met dezelfde ronde, vriendelijke vorm.
export const v2Head = Montserrat({ subsets: ["latin"], weight: ["600", "700", "800"], variable: "--font-v2-head", display: "swap" });
export const v2Sans = Nunito_Sans({ subsets: ["latin"], weight: ["400", "500", "600", "700"], variable: "--font-v2-sans", display: "swap" });
export const v2FontClasses = `${v2Head.variable} ${v2Sans.variable}`;
