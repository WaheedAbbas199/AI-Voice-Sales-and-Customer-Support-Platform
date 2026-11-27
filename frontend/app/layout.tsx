import type { Metadata } from "next";
import "./globals.css";
import { Providers } from "@/components/providers";
import { themeScript } from "@/components/theme";

export const metadata: Metadata = { title: { default: "VoxDesk", template: "%s | VoxDesk" }, description: "AI voice agents that answer and place calls in Urdu and English, backed by your own product catalog and CRM." };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link href="https://fonts.googleapis.com/css2?family=Noto+Nastaliq+Urdu:wght@400;600&family=Schibsted+Grotesk:wght@400;500;600;700&display=swap" rel="stylesheet" />
      </head>
      <body><Providers>{children}</Providers></body>
    </html>
  );
}
