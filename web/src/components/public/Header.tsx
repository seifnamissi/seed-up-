'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import { Menu, X, LayoutDashboard } from 'lucide-react';
import { BrandLogo } from '@/components/BrandLogo';
import { useAuthStore } from '@/lib/stores/authStore';

export function Header() {
  const pathname = usePathname();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const { isAuthenticated, user, logout } = useAuthStore();

  const navLinks = [
    { href: '/home', label: 'Accueil' },
    { href: '/projects', label: 'Projets' },
    { href: '/projects/special', label: 'Projets spéciaux' },
    { href: '/about', label: 'À propos' },
  ];

  const getDashboardHref = () => {
    if (!user?.roles) return '/investor';
    if (user.roles.some((r) => r.startsWith('ADMIN'))) return '/admin';
    if (user.roles.includes('PORTEUR')) return '/owner';
    return '/investor';
  };

  return (
    <header className="sticky top-0 z-50 w-full border-b border-slate-200/60 bg-white/90 backdrop-blur-2xl supports-[backdrop-filter]:bg-white/80">
      <nav className="container-custom flex h-20 items-center justify-between">
        {/* Logo */}
        <BrandLogo href="/home" showTagline className="shrink-0" />

        {/* Desktop Navigation */}
        <div className="hidden md:flex items-center space-x-7">
          {navLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={`text-xs font-semibold uppercase tracking-[0.12em] transition-colors hover:text-primary ${
                pathname === link.href ? 'text-primary' : 'text-slate-500'
              }`}
            >
              {link.label}
            </Link>
          ))}
        </div>

        {/* Auth Buttons / Dashboard Link */}
        <div className="hidden md:flex items-center space-x-4">
          {isAuthenticated ? (
            <>
              <Link
                href={getDashboardHref()}
                className="flex items-center gap-2 rounded-full border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:text-primary transition-colors"
              >
                <LayoutDashboard size={18} />
                Tableau de bord
              </Link>
              <button
                onClick={logout}
                className="text-sm font-medium text-muted-foreground hover:text-red-600 transition-colors"
              >
                Déconnexion
              </button>
            </>
          ) : (
            <>
              <Link
                href="/login"
                className="text-sm font-medium text-muted-foreground hover:text-primary transition-colors"
              >
                Connexion
              </Link>
              <Link
                href="/register"
                className="rounded-full bg-primary px-5 py-2 text-sm font-semibold text-white transition hover:bg-primary/90"
              >
                S'inscrire
              </Link>
            </>
          )}
        </div>

        {/* Mobile Menu Button */}
        <button
          className="md:hidden"
          onClick={() => setIsMenuOpen(!isMenuOpen)}
        >
          {isMenuOpen ? <X size={24} /> : <Menu size={24} />}
        </button>

        {/* Mobile Menu */}
        {isMenuOpen && (
          <div className="absolute top-20 left-0 right-0 bg-white border-b shadow-lg md:hidden">
            <div className="container-custom py-4 space-y-4">
              {navLinks.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className="block py-2 text-muted-foreground hover:text-primary"
                  onClick={() => setIsMenuOpen(false)}
                >
                  {link.label}
                </Link>
              ))}
              <div className="pt-4 border-t space-y-2">
                {isAuthenticated ? (
                  <>
                    <Link
                      href={getDashboardHref()}
                      className="flex items-center gap-2 py-2 text-muted-foreground"
                      onClick={() => setIsMenuOpen(false)}
                    >
                      <LayoutDashboard size={18} />
                      Tableau de bord
                    </Link>
                    <button
                      onClick={() => {
                        logout();
                        setIsMenuOpen(false);
                      }}
                      className="block w-full text-left py-2 text-muted-foreground hover:text-red-600"
                    >
                      Déconnexion
                    </button>
                  </>
                ) : (
                  <>
                    <Link
                      href="/login"
                      className="block py-2 text-muted-foreground"
                      onClick={() => setIsMenuOpen(false)}
                    >
                      Connexion
                    </Link>
                    <Link
                      href="/register"
                      className="block btn-primary text-center"
                      onClick={() => setIsMenuOpen(false)}
                    >
                      S'inscrire
                    </Link>
                  </>
                )}
              </div>
            </div>
          </div>
        )}
      </nav>
    </header>
  );
}
