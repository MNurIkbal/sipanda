import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "SIPANDA - Sarana Pendukung Operasional Monitoring, Pengendalian, Kepatuhan & Tata Kelola Pembayaran",
  description: "Sarana Pendukung Operasional Monitoring, Pengendalian, Kepatuhan & Tata Kelola Pembayaran",
  icons: {
    icon: "/icon_app.svg",
    shortcut: "/icon_app.svg",
    apple: "/icon_app.svg",
  },
};

import { SipanduProvider } from "@/context/SipanduContext";

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@300;400;500;600;700;800&display=swap"
          rel="stylesheet"
        /> 
      </head>
      <body className="antialiased min-h-screen">
        <SipanduProvider>
          {children}
        </SipanduProvider>
      </body>
    </html>
  );
}
