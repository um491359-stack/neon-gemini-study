import type { Metadata, Viewport } from 'next';
import { Inter, JetBrains_Mono } from 'next/font/google';
import './globals.css';
import { Providers } from './providers';

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-jetbrains',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'NEON Gemini Study',
  description: 'Premium AI-powered study platform with local Ollama integration',
  keywords: ['AI', 'study', 'tutor', 'homework', 'flashcards', 'quiz', 'Ollama', 'PWA'],
  authors: [{ name: 'NEON' }],
  creator: 'NEON',
  publisher: 'NEON',
  robots: 'index, follow',
  openGraph: {
    title: 'NEON Gemini Study',
    description: 'Premium AI-powered study platform with local Ollama integration',
    type: 'website',
    locale: 'en_US',
    siteName: 'NEON Gemini Study',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'NEON Gemini Study',
    description: 'Premium AI-powered study platform with local Ollama integration',
  },
  icons: {
    icon: '/icon.png',
    shortcut: '/favicon.ico',
    apple: '/apple-touch-icon.png',
  },
  manifest: '/manifest.json',
};

export const viewport: Viewport = {
  themeColor: '#030303',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
  userScalable: true,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
      </head>
      <body className={`${inter.variable} ${jetbrainsMono.variable} font-sans antialiased`}>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}