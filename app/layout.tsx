import type { Metadata, Viewport } from "next";
import { Baloo_2, Kalam } from "next/font/google";
import "./globals.css";

const baloo = Baloo_2({
  subsets: ["latin", "devanagari"],
  weight: ["500", "600", "700"],
  variable: "--font-ui",
});
const kalam = Kalam({ subsets: ["latin", "devanagari"], weight: "700", variable: "--font-hand" });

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
    <html lang="hi-Latn" className={`${baloo.variable} ${kalam.variable}`}>
      <body>{children}</body>
    </html>
  );
}
