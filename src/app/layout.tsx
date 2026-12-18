import type { Metadata } from "next";
import { Alfa_Slab_One, Barlow_Condensed } from "next/font/google";
import "./globals.css";

// Alfa Slab One matches the Figma file. Barlow Condensed Bold stands in for
// DIN Condensed Bold until a licensed DIN web font is supplied; swap it in
// with next/font/local and keep the --font-barlow-condensed variable name.
const alfaSlab = Alfa_Slab_One({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-alfa-slab",
  display: "swap",
});

const barlowCondensed = Barlow_Condensed({
  weight: "700",
  subsets: ["latin"],
  variable: "--font-barlow-condensed",
  display: "swap",
});

export const metadata: Metadata = {
  title: "aric cheston",
  description: "Design director and artist. Selected projects.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${alfaSlab.variable} ${barlowCondensed.variable} h-full`}>
      <body className="min-h-full">{children}</body>
    </html>
  );
}
