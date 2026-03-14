import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import { Providers } from './providers';
import '@/styles/globals.css';

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
  title: 'SeedUp - Plateforme de Crowdfunding en Tunisie',
  description: 'Investissez dans l\'avenir de la Tunisie. 60% de projets éco-responsables.',
  keywords: 'crowdfunding, investissement, Tunisie, projets, eco-responsable',
  authors: [{ name: 'SeedUp' }],
  openGraph: {
    title: 'SeedUp - Plateforme de Crowdfunding',
    description: 'Investissez dans l\'avenir de la Tunisie',
    type: 'website',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="fr" suppressHydrationWarning>
      <body className={inter.className}>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
