import type { Metadata, Viewport } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'StreakForge — Daily Streak Maintainer & Analytics',
  description:
    'An offline-first daily habit and streak tracker with all-or-nothing accountability, heatmaps, analytics, and smart native reminders.',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#07090e',
  colorScheme: 'dark',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen bg-[#07090e] text-[#f1f5f9] font-sans antialiased selection:bg-[#34d399]/25 selection:text-[#f1f5f9]">
        {/* Persistent ambient aurora backdrop (100% CSS, offline-safe) */}
        <div
          aria-hidden="true"
          className="aurora-canvas pointer-events-none fixed inset-0 -z-10"
        />
        {children}
      </body>
    </html>
  );
}
