import type { Metadata, Viewport } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: { default: 'Altaira 3D residences', template: '%s · Altaira' },
  description: 'Explore Altaira in 3D: orbit the tower, choose a level, step inside a residence, pick your finishes and review a payment plan.'
};
export const viewport: Viewport = { width: 'device-width', initialScale: 1, themeColor: '#0b1016' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link href="https://fonts.googleapis.com/css2?family=Big+Shoulders+Display:wght@600;800&family=Figtree:wght@400;500;600;700&display=swap" rel="stylesheet" />
      </head>
      <body>{children}</body>
    </html>
  );
}
