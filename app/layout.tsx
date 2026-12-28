import type { Metadata, Viewport } from "next";
import "@fontsource/tenor-sans/400.css";
import "@fontsource-variable/hanken-grotesk/index.css";
import "./globals.css";

export const metadata: Metadata = {
  title: "The Art of Mechanical Time",
  description: "Scroll to assemble a mechanical watch, piece by piece, and see how each part keeps time.",
};

export const viewport: Viewport = { themeColor: "#000000", colorScheme: "dark" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
