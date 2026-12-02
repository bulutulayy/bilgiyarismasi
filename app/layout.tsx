import type { Metadata } from 'next';
import { Plus_Jakarta_Sans, DM_Sans, JetBrains_Mono } from 'next/font/google';
import './globals.css';

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ['latin', 'latin-ext'],
  weight: ['500', '600', '700'],
  variable: '--font-display',
  display: 'swap',
});

const dmSans = DM_Sans({
  subsets: ['latin', 'latin-ext'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-sans',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin', 'latin-ext'],
  weight: ['400', '500'],
  variable: '--font-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Bilgi Yarışması Sistemi',
  description:
    'Öğretmenler için belgeden soru çıkarma, soru bankası yönetimi ve yedekleme sistemi.',
  openGraph: {
    title: 'Bilgi Yarışması Sistemi',
    description:
      'Öğretmenler için belgeden soru çıkarma, soru bankası yönetimi ve yedekleme sistemi.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Bilgi Yarışması Sistemi',
    description:
      'Öğretmenler için belgeden soru çıkarma, soru bankası yönetimi ve yedekleme sistemi.',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="tr"
      className={`${plusJakartaSans.variable} ${dmSans.variable} ${jetbrainsMono.variable}`}
    >
      <body
        suppressHydrationWarning
        className="min-h-screen bg-[#F8FAFC] text-[#0F172A] antialiased selection:bg-[#1D4ED8]/15 selection:text-[#1E3A8A]"
      >
        {children}
      </body>
    </html>
  );
}
