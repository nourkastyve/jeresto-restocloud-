import type { Metadata } from "next";
import { Manrope, Inter, Plus_Jakarta_Sans, DM_Sans } from "next/font/google";
import "./globals.css";

const manrope = Manrope({ subsets: ["latin"], variable: "--font-manrope", display: "swap" });
const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const plusJakarta = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-plus-jakarta", display: "swap" });
const dmSans = DM_Sans({ subsets: ["latin"], variable: "--font-dm-sans", display: "swap" });

export const metadata: Metadata = {
  title: "JeResto RestoCloud",
  description: "Gestion de restaurant, menu digital et commandes par QR code.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" className={`${manrope.variable} ${inter.variable} ${plusJakarta.variable} ${dmSans.variable}`}>
      <body>{children}</body>
    </html>
  );
}
