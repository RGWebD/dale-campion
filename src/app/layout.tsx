import type { Metadata } from "next";
import { Fraunces, IBM_Plex_Mono, Source_Sans_3 } from "next/font/google";
import { getArchive } from "@/lib/archive";
import { Providers } from "@/components/Providers";
import { Shell } from "@/components/Shell";
import { UploadProvider } from "@/components/UploadProvider";
import "./globals.css";

const serif = Fraunces({
  subsets: ["latin"],
  variable: "--font-serif",
  display: "swap",
});

const sans = Source_Sans_3({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

const mono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-mono",
  display: "swap",
});

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Dale Campion",
  description: "Photographs, motorcycle rides, national park trips, and notes from the road.",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const archive = await getArchive();
  return (
    <html lang="en" className={`${serif.variable} ${sans.variable} ${mono.variable}`}>
      <body>
        <Providers initial={archive}>
          <UploadProvider>
            <Shell>{children}</Shell>
          </UploadProvider>
        </Providers>
      </body>
    </html>
  );
}
