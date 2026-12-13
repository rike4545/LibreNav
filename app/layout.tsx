import type { Metadata, Viewport } from 'next';
import './globals.css';
import { ServiceWorkerRegistrar } from '@/components/ServiceWorkerRegistrar';
import { ThemeSync } from '@/components/ThemeSync';
import { PAGE_COLOR, THEME_BOOTSTRAP } from '@/lib/theme';

// Static export can't resolve basePath at request time, so bake it in.
const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? '';

export const metadata: Metadata = {
  title: 'LibreNav — open-source navigation',
  description:
    'Turn-by-turn navigation, EV charger discovery, and multi-stop trip planning built entirely on OpenStreetMap. No account, no tracking.',
  manifest: `${basePath}/manifest.json`,
  applicationName: 'LibreNav',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'LibreNav'
  },
  icons: {
    icon: `${basePath}/favicon-32.png`,
    apple: `${basePath}/apple-touch-icon.png`
  },
  openGraph: {
    title: 'LibreNav',
    description: 'Open-source navigation built on open maps.',
    type: 'website'
  }
};

export const viewport: Viewport = {
  // Two entries so the tag exists for both schemes before any script runs;
  // THEME_BOOTSTRAP then pins it to the resolved choice.
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: PAGE_COLOR.light },
    { media: '(prefers-color-scheme: dark)', color: PAGE_COLOR.dark }
  ],
  width: 'device-width',
  initialScale: 1,
  // Page zoom stays on so low-vision readers can enlarge the panels. The map
  // canvas handles its own pinch gestures (MapLibre sets touch-action on it).
  viewportFit: 'cover'
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    // The bootstrap script sets data-theme before React sees the DOM, which is
    // exactly the mismatch suppressHydrationWarning is for.
    <html lang="en" suppressHydrationWarning>
      <head>
        {/* The first map style and its tiles come from here; opening the connection early shaves a round trip off the first paint of the map. */}
        <link rel="preconnect" href="https://tiles.openfreemap.org" crossOrigin="" />
      </head>
      <body>
        <script dangerouslySetInnerHTML={{ __html: THEME_BOOTSTRAP }} />
        <ThemeSync />
        <ServiceWorkerRegistrar />
        {children}
      </body>
    </html>
  );
}
