import type { Metadata, Viewport } from "next";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import "./globals.css";
import { SwRegister } from "@/components/sw-register";

export const metadata: Metadata = {
  title: "ВсОШ Дневник",
  description:
    "Интерактивный дневник олимпиадного программирования: задачи Codeforces, туры, демки и прогресс к ВсОШ по информатике.",
  manifest: "/manifest.webmanifest",
  icons: {
    icon: "/icons/icon-192.png",
    apple: "/icons/apple-touch-icon.png",
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "ВсОШ Дневник",
  },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  viewportFit: "cover",
  themeColor: "#060608",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ru" className="dark">
      <body className={`${GeistSans.variable} ${GeistMono.variable} antialiased`}>
        <div aria-hidden className="wallpaper fixed inset-0 -z-10" />
        {children}
        <SwRegister />
      </body>
    </html>
  );
}
