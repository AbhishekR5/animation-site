import type { Metadata } from "next";
import "./globals.css";
import { LenisProvider } from "@/systems/LenisProvider";

export const metadata: Metadata = {
  title: {
    default: "Foundation",
    template: "%s | Foundation",
  },
  description: "Production-ready Next.js 15 foundation with R3F, GSAP, Lenis, Zustand",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="min-h-screen bg-white text-black antialiased">
        <LenisProvider>{children}</LenisProvider>
      </body>
    </html>
  );
}
