import type { Metadata, Viewport } from "next";
import { Inter, IBM_Plex_Mono } from "next/font/google";
import { Toaster } from "@/components/ui/sonner";
import { Providers } from "./providers";
import "./globals.css";

// BinanceNova → Inter (closest open substitute) for display + body.
const inter = Inter({
  variable: "--font-sans",
  subsets: ["latin"],
  display: "swap",
});

// BinancePlex → IBM Plex Mono for tabular numbers (prices, counts, stats).
const plexMono = IBM_Plex_Mono({
  variable: "--font-mono",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Bantay — Security Agency Management",
    template: "%s · Bantay",
  },
  description:
    "Compliance-first management for Philippine security agencies: license tracking, duty detail orders, payroll prep, client billing, and incident logging.",
  applicationName: "Bantay",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  // Do not set maximumScale/userScalable=no — pinch-zoom must stay enabled for accessibility.
  themeColor: "#0b0e11",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    // Dark-first (Binance). `dark` class also activates shadcn's dark: variants.
    <html
      lang="en"
      className={`dark ${inter.variable} ${plexMono.variable} h-full`}
    >
      <body className="min-h-full flex flex-col">
        <Providers>{children}</Providers>
        <Toaster richColors closeButton position="top-center" theme="dark" />
      </body>
    </html>
  );
}
