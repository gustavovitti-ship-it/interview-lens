import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Link from "next/link";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Interview Lens — Can AI predict hiring outcomes?",
  description:
    "An open experiment: a synthetic dataset of finance leadership interviews with known 2-year outcomes, a transcript-only LLM predictor, and a community feedback loop.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <SiteHeader />
        <main className="flex-1">{children}</main>
        <SiteFooter />
      </body>
    </html>
  );
}

function SiteHeader() {
  return (
    <header className="border-b border-border bg-background/80 backdrop-blur sticky top-0 z-30">
      <div className="mx-auto max-w-6xl px-6 h-14 flex items-center justify-between">
        <Link
          href="/"
          className="font-display text-lg tracking-tight flex items-center gap-2"
        >
          <span
            aria-hidden
            className="inline-block h-2.5 w-2.5 rounded-full bg-primary"
          />
          Interview Lens
        </Link>
        <nav className="flex items-center gap-6 text-sm">
          <Link href="/analyze" className="hover:text-primary">
            Analyze
          </Link>
          <Link href="/review" className="hover:text-primary">
            Review
          </Link>
          <Link href="/about" className="hover:text-primary">
            About
          </Link>
        </nav>
      </div>
    </header>
  );
}

function SiteFooter() {
  return (
    <footer className="border-t border-border mt-16">
      <div className="mx-auto max-w-6xl px-6 py-8 text-sm text-muted-foreground flex flex-col md:flex-row gap-3 md:items-center md:justify-between">
        <p>
          A research demo. Use synthetic or anonymized transcripts only —
          predictions are illustrative, not hiring advice.
        </p>
        <p className="opacity-70">
          © {new Date().getFullYear()} Interview Lens
        </p>
      </div>
    </footer>
  );
}
