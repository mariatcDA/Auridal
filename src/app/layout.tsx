import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "AURIDAL | Italian Premium Frames",
  description: "Handcrafted Italian frames in Spain and Portugal. Quality and design for your artworks.",
};

import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { CartProvider } from "@/context/CartContext";
import { LanguageProvider } from "@/context/LanguageContext";

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es">
      <body style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
        <LanguageProvider>
          <CartProvider>
            <Header />
            <main style={{ flex: 1 }}>
              {children}
            </main>
            <Footer />
          </CartProvider>
        </LanguageProvider>
      </body>
    </html>
  );
}
