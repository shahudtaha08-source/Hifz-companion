import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { AppHeader } from "@/components/layout/AppHeader";
import { ServiceWorkerRegistration } from "@/components/layout/ServiceWorkerRegistration";
import { ThemeProvider } from "@/components/layout/ThemeProvider";
import { AudioPlayerProvider } from "@/features/audio-player/AudioPlayerProvider";
import { THEME_INIT_SCRIPT } from "@/lib/theme";

const arabicFont = localFont({
  src: "./fonts/AmiriQuran-Regular.ttf",
  variable: "--font-arabic",
  display: "swap",
  preload: true,
  fallback: ["Scheherazade New", "Traditional Arabic", "serif"],
});

export const metadata: Metadata = {
  title: {
    default: "Tilawa — Read, Listen, Reflect",
    template: "%s · Tilawa",
  },
  description:
    "A welcoming Quran experience for reading, listening, reflection and memorization.",
  applicationName: "Tilawa",
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, title: "Tilawa", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  themeColor: "#F7F3ED",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning className={arabicFont.variable}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
        <meta
          name="google-site-verification"
          content="W40nEh6eH9wUnLdOAEmTtojwGSJpStDkEkAzo7S2Ea0"
        />
        <meta name="color-scheme" content="light dark" />
      </head>
      <body>
        <ThemeProvider>
          <ServiceWorkerRegistration />
          <AudioPlayerProvider>
            <div className="min-h-screen flex flex-col">
              <AppHeader />
              <main id="main-content" className="flex-1">{children}</main>
              <footer className="mx-auto w-full max-w-6xl px-4 py-8 text-center text-xs text-ink-light/60 dark:text-ink-dark/60">
                <p>
                  Tilawa is a companion for Quran reading, listening and learning. For tajweed,
                  ijazah and verification of memorization, learn with a qualified Quran teacher.
                </p>
                <p className="mt-2 font-medium text-rosewood dark:text-blush">
                  Made with care by Taha Shahud
                </p>
              </footer>
            </div>
          </AudioPlayerProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
