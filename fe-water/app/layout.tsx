import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { NavBar } from "@/components/layout/NavBar";
import { ToastProvider } from "@/components/ui/Toast";
import { AlertCountProvider } from "@/components/ui/AlertCountContext";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "HeatWatch — Thermal Water Monitoring",
  description:
    "Real-time satellite-based thermal anomaly detection for water bodies near industrial facilities.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col bg-[var(--color-base)] text-[var(--color-text-primary)]">
        {/* AlertCountProvider: shares badge count across NavBar + dashboard */}
        {/* ToastProvider: renders toast stack + exposes useToast() hook */}
        <AlertCountProvider>
          <ToastProvider>
            <NavBar />
            <main className="flex flex-1 flex-col">{children}</main>
          </ToastProvider>
        </AlertCountProvider>
      </body>
    </html>
  );
}
