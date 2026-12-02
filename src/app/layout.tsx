import type { Metadata } from "next";
import { Newsreader, Plus_Jakarta_Sans, IBM_Plex_Mono } from "next/font/google";
import "./globals.css";

const newsreader = Newsreader({
  subsets: ["latin"],
  variable: "--font-serif",
  display: "swap",
  style: ["normal", "italic"],
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

const plexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "FinScope Markets | Live Financial Wire, Heatmaps, Quant Ratings & Media Bias",
  description:
    "Real-time market news wire, interactive sector & sentiment heatmaps, Seeking Alpha-style Quant stock ratings, and multi-source coverage analysis.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${newsreader.variable} ${jakarta.variable} ${plexMono.variable}`}
    >
      <body className="min-h-screen bg-slate-100 text-slate-900 font-sans selection:bg-blue-600/15 selection:text-slate-900">
        {children}
      </body>
    </html>
  );
}
