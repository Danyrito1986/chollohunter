import { Outfit, Plus_Jakarta_Sans } from "next/font/google";
import Script from "next/script";
import "./globals.css";

const outfit = Outfit({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700", "800"],
  variable: "--font-heading-next",
});

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
  variable: "--font-body-next",
});

export const metadata = {
  title: "CholloHunter | Cazadora de Ofertas Inteligente",
  description: "Encuentra las mejores ofertas y chollos en tecnología, moda, hogar y más. Monitoreo de precios impulsado por IA y enlaces afiliados.",
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }) {
  return (
    <html lang="es" className={`${outfit.variable} ${plusJakartaSans.variable}`}>
      <head>
        {/* FontAwesome Icons */}
        <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css" />
      </head>
      <body>
        {children}

        {/* Skimlinks Script (Fase 7 - Monetización Automatizada) */}
        {process.env.NEXT_PUBLIC_SKIMLINKS_PUBLISHER_ID && (
          <Script
            id="skimlinks-sdk"
            strategy="afterInteractive"
            src={`//s.skimresources.com/js/${process.env.NEXT_PUBLIC_SKIMLINKS_PUBLISHER_ID}.js`}
          />
        )}
      </body>
    </html>
  );
}
