import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { withBase } from "@/lib/base-path";
import "./globals.css";

const montserrat = localFont({
  src: "./fonts/Montserrat-Variable.woff2",
  weight: "100 900",
  display: "swap",
  variable: "--font-montserrat",
  fallback: ["sans-serif"],
});

export const metadata: Metadata = {
  title: "Вайбспот",
  description: "Сообщества и события по общим ценностям: походы без алкоголя, баня, моржевание, йога, онлайн-встречи.",
  applicationName: "Вайбспот",
  manifest: withBase("/manifest.webmanifest"),
  appleWebApp: { capable: true, statusBarStyle: "default", title: "Вайбспот" },
  formatDetection: { telephone: false },
  icons: {
    icon: [
      { url: withBase("/icon.svg"), type: "image/svg+xml" },
      { url: withBase("/icon-192.png"), sizes: "192x192", type: "image/png" },
    ],
    apple: [{ url: withBase("/icon-192.png"), sizes: "192x192" }],
  },
};

export const viewport: Viewport = {
  themeColor: "#f6f1ea",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ru" className={montserrat.variable}>
      <body className="font-sans antialiased">{children}</body>
    </html>
  );
}
