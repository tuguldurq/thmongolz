import type { Metadata, Viewport } from 'next';
import { Header } from '@/components/header';
import { Footer } from '@/components/footer';
import './globals.css';

export const metadata: Metadata = {
  title: { default: 'The Mongolz — Play independent worlds', template: '%s | The Mongolz' },
  description: 'Discover, publish, and operate multiplayer games across Asia on The Mongolz.',
  metadataBase: new URL(process.env.PUBLIC_APP_URL ?? 'http://localhost:3001'),
};

export const viewport: Viewport = { themeColor: '#07090e', width: 'device-width', initialScale: 1 };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>
        <Header />
        <main>{children}</main>
        <Footer />
      </body>
    </html>
  );
}
