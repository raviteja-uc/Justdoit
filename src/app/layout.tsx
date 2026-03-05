import type { Metadata, Viewport } from 'next';
import '@/index.css';
import Providers from './providers';

export const metadata: Metadata = {
  title: 'Daily Habit Builder',
  description: 'Build unstoppable habits',
  manifest: '/manifest.json',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'Daily Habit Builder',
  },
};

export const viewport: Viewport = {
  themeColor: '#80ff00',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
