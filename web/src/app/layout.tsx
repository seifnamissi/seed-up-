import type { Metadata } from 'next';
import { Manrope, Playfair_Display } from 'next/font/google';
import { Providers } from './providers';
import { cn } from '@/lib/utils';
import '@/styles/globals.css';

const manrope = Manrope({
  subsets: ['latin'],
  variable: '--font-sans',
});

const playfair = Playfair_Display({
  subsets: ['latin'],
  variable: '--font-display',
});

export const metadata: Metadata = {
  title: 'SeedUp - Là où les projets prennent racine',
  description: 'Connecter les investisseurs aux projets innovants pour financer l\'économie réelle.',
  keywords: 'crowdfunding, investissement, Tunisie, projets, eco-responsable',
  authors: [{ name: 'SeedUp' }],
  openGraph: {
    title: 'SeedUp - Là où les projets prennent racine',
    description: 'Connecter les investisseurs aux projets innovants pour financer l\'économie réelle.',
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
      <body className={cn(manrope.variable, playfair.variable, 'font-sans')}>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
