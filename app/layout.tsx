import type { Metadata, Viewport } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'StreakForge — Daily Streak Maintainer & Analytics',
  description:
    'A local-first, dark-mode daily habit and streak tracker with all-or-nothing accountability, single-month heatmaps, analytics, and smart reminders.',
};

export const viewport: Viewport = {
  themeColor: '#0d1117',
  colorScheme: 'dark',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen bg-[#0d1117] text-[#e6edf3] font-sans antialiased selection:bg-[#39d353]/25 selection:text-[#e6edf3]">
        {children}
      </body>
    </html>
  );
}
