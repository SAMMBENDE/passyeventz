import type { Metadata } from "next";
import { Cormorant_Garamond, Manrope } from "next/font/google";
import { CookieConsent } from "@/components/cookie-consent";
import { PwaRegister } from "@/components/pwa-register";
import "./globals.css";

const displayFont = Cormorant_Garamond({
  variable: "--font-display",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const sansFont = Manrope({
  variable: "--font-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

export const metadata: Metadata = {
  title: "PassyEventz | Décoration & Événementiel haut de gamme",
  description:
    "Basée à Lyon, PassyEventz sublime vos mariages, séminaires et événements privés en France et à l’étranger : décoration, location de mobilier et de vaisselle, scénographie sur mesure.",
  icons: {
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="fr"
      data-scroll-behavior="smooth"
      className={`${displayFont.variable} ${sansFont.variable} h-full antialiased`}
    >
      <body suppressHydrationWarning className="min-h-full bg-background text-foreground">
        {children}
        <CookieConsent />
        <PwaRegister />
      </body>
    </html>
  );
}
