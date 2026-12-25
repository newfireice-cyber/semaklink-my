import type { Metadata } from "next";
import { Noto_Sans_SC, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  variable: "--font-plus-jakarta",
  subsets: ["latin"],
});

const notoSansSc = Noto_Sans_SC({
  variable: "--font-noto-sc",
  subsets: ["latin"],
  weight: ["400", "500", "700"],
});

export const metadata: Metadata = {
  title: "SemakLink MY — Semak pautan scam & phishing",
  description:
    "Semak pautan WhatsApp, SMS atau media sosial yang mencurigakan sebelum anda klik. Check suspicious Malaysian scam and phishing links before you tap.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="ms"
      className={`${plusJakarta.variable} ${notoSansSc.variable} h-full antialiased`}
    >
      <head>
        <meta property="og:title" content="SemakLink MY" />
        <meta property="og:image" content="/og.jpg" />
        <meta property="og:image:type" content="image/jpeg" />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta name="twitter:card" content="summary_large_image" />
      </head>
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
