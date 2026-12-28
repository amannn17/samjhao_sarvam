import type { Metadata, Viewport } from "next";
import {
  Baloo_2,
  Baloo_Bhai_2,
  Baloo_Bhaina_2,
  Baloo_Chettan_2,
  Baloo_Da_2,
  Baloo_Paaji_2,
  Baloo_Tamma_2,
  Baloo_Tammudu_2,
  Baloo_Thambi_2,
  Kalam,
  Playpen_Sans_Deva,
} from "next/font/google";
import { ChikuPaint } from "@/components/Chiku";
import "./globals.css";

const baloo = Baloo_2({
  subsets: ["latin", "devanagari"],
  weight: ["500", "600", "700", "800"],
  variable: "--font-ui",
});
// Chiku's notebook. Upright and well spaced, so that it can be read at a glance
const playpen = Playpen_Sans_Deva({ subsets: ["latin", "devanagari"], weight: "600", variable: "--font-hand" });
// The handwriting on the homepage
const kalam = Kalam({ subsets: ["latin", "devanagari"], weight: "700", variable: "--font-story", preload: false });

// The same family in the other scripts. A phone only downloads the ones that are on its screen.
const bengali = Baloo_Da_2({ subsets: ["bengali"], weight: ["500", "600", "700"], variable: "--font-bengali", preload: false });
const gujarati = Baloo_Bhai_2({ subsets: ["gujarati"], weight: ["500", "600", "700"], variable: "--font-gujarati", preload: false });
const gurmukhi = Baloo_Paaji_2({ subsets: ["gurmukhi"], weight: ["500", "600", "700"], variable: "--font-gurmukhi", preload: false });
const tamil = Baloo_Thambi_2({ subsets: ["tamil"], weight: ["500", "600", "700"], variable: "--font-tamil", preload: false });
const telugu = Baloo_Tammudu_2({ subsets: ["telugu"], weight: ["500", "600", "700"], variable: "--font-telugu", preload: false });
const kannada = Baloo_Tamma_2({ subsets: ["kannada"], weight: ["500", "600", "700"], variable: "--font-kannada", preload: false });
const malayalam = Baloo_Chettan_2({ subsets: ["malayalam"], weight: ["500", "600", "700"], variable: "--font-malayalam", preload: false });
const odia = Baloo_Bhaina_2({ subsets: ["oriya"], weight: ["500", "600", "700"], variable: "--font-odia", preload: false });
const fonts = [baloo, playpen, kalam, bengali, gujarati, gurmukhi, tamil, telugu, kannada, malayalam, odia];

export const metadata: Metadata = {
  title: "Samjhao: Chiku ko samjhao",
  description: "Learn a topic by teaching it aloud to Chiku. If Chiku gets it, you've got it.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#ffc928",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="hi-Latn" suppressHydrationWarning className={fonts.map((f) => f.variable).join(" ")}>
      <body>
        <ChikuPaint />
        {children}
      </body>
    </html>
  );
}
