import type { Metadata } from "next";
import { Atkinson_Hyperlegible_Next } from "next/font/google";
import { ThemeProvider } from "@/components/theme-provider";
import { Header } from "@/components/header";
import { Toaster } from "@/components/ui/sonner";
import "./globals.css";

// Drawn so look-alikes (l/1/I, 0/O) can't be confused: it matters when a
// card holds a formula, a variable name or a date.
const atkinson = Atkinson_Hyperlegible_Next({
  subsets: ["latin", "latin-ext"],
  variable: "--font-atkinson",
  adjustFontFallback: false, // Next has no fallback metrics for this family
});

export const metadata: Metadata = {
  title: { default: "Recall — Turn any PDF into flashcards", template: "%s | Recall" },
  description:
    "Drop in a PDF, get flashcards in seconds, and actually remember them with built-in spaced repetition.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={atkinson.variable} suppressHydrationWarning>
      <body className="flex min-h-dvh flex-col font-sans antialiased">
        <ThemeProvider>
          <Header />
          {children}
          <Toaster />
        </ThemeProvider>
      </body>
    </html>
  );
}
