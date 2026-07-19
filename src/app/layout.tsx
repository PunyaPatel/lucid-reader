import type { Metadata, Viewport } from "next";
import { DM_Serif_Display, Source_Sans_3 } from "next/font/google";
import "./globals.css";

const dmSerifDisplay = DM_Serif_Display({
  weight: ["400"],
  style: ["normal", "italic"],
  subsets: ["latin"],
  variable: "--font-display",
});

const sourceSans3 = Source_Sans_3({
  weight: ["300", "400", "500", "600", "700"],
  style: ["normal", "italic"],
  subsets: ["latin"],
  variable: "--font-sans",
});

export const metadata: Metadata = {
  title: "Lucid — Distraction-Free PDF Reader",
  description:
    "Transform static PDF reading into a tactile, active learning experience with 3D page-flipping and intuitive annotations.",
  applicationName: "Lucid Reader",
  appleWebApp: {
    capable: true,
    title: "Lucid",
    statusBarStyle: "default",
  },
  openGraph: {
    title: "Lucid — Distraction-Free PDF Reader",
    description: "Read, annotate, and learn from PDFs with an editorial, tactile experience.",
    url: "https://lucid-reader.vercel.app",
    siteName: "Lucid",
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: "#faf8f5",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${dmSerifDisplay.variable} ${sourceSans3.variable}`}>
      <body>{children}</body>
    </html>
  );
}
