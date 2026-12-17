import type { Metadata } from "next";
import { Inter, Poppins } from "next/font/google";
import { AppProvider } from "@/components/AppProvider";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const poppins = Poppins({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-poppins",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Swiggy Party Mode — One Event. One Platform. Every Food Arrangement Sorted.",
  description:
    "AI-powered bulk food discovery, event planning, quotation management, and catering booking platform for college committees and student event organisers.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${inter.variable} ${poppins.variable}`}>
      <body className="min-h-screen antialiased">
        <AppProvider>{children}</AppProvider>
      </body>
    </html>
  );
}
