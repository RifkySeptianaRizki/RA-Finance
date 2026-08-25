import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import { Toaster } from "@/components/ui/sonner";
import { cn } from "@/lib/utils";
import "./globals.css";

// Geometric, GoPay-like typeface.
const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "M-Finance — Kelola Keuangan Pribadi",
    template: "%s · M-Finance",
  },
  description:
    "Kelola pemasukan, pengeluaran, dompet, dan anggaran dalam satu aplikasi yang cepat dan modern.",
  applicationName: "M-Finance",
};

export const viewport: Viewport = {
  themeColor: "#121212",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="id" className="dark no-scrollbar" suppressHydrationWarning>
      <body className={cn(jakarta.variable, "font-sans antialiased no-scrollbar")}>
        {children}
        <Toaster />
      </body>
    </html>
  );
}
