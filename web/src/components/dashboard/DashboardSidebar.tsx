'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuthStore } from '@/lib/stores/authStore';
import {
  LayoutDashboard,
  TrendingUp,
  Briefcase,
  Wallet,
  Settings,
  Users,
  FileText,
  Shield,
  BarChart3,
  Heart,
  Bell,
  UserX,
  MessageSquareText,
} from 'lucide-react';
import { BrandLogo } from '@/components/BrandLogo';

export function DashboardSidebar() {
  const pathname = usePathname();
  const { user, hasRole } = useAuthStore();

  const investorLinks = [
    { href: '/investor', label: 'Tableau de bord', icon: <LayoutDashboard size={20} /> },
    { href: '/investor/investments', label: 'Mes investissements', icon: <TrendingUp size={20} /> },
    { href: '/investor/wallet', label: 'Portefeuille', icon: <Wallet size={20} /> },
    { href: '/investor/favorites', label: 'Favoris', icon: <Heart size={20} /> },
    { href: '/investor/settings', label: 'Paramètres', icon: <Settings size={20} /> },
  ];

  const ownerLinks = [
    { href: '/owner', label: 'Tableau de bord', icon: <LayoutDashboard size={20} /> },
    { href: '/owner/projects', label: 'Mes projets', icon: <Briefcase size={20} /> },
    { href: '/owner/notifications', label: 'Notifications', icon: <Bell size={20} /> },
    { href: '/owner/submit', label: 'Créer un projet', icon: <FileText size={20} /> },
    { href: '/owner/settings', label: 'Paramètres', icon: <Settings size={20} /> },
  ];

  const adminLinks = [
    { href: '/admin', label: 'Tableau de bord', icon: <LayoutDashboard size={20} /> },
    { href: '/admin/users', label: 'Utilisateurs', icon: <Users size={20} /> },
    { href: '/admin/projects', label: 'Projets', icon: <Briefcase size={20} /> },
    { href: '/admin/kyc', label: 'Vérification KYC', icon: <Shield size={20} /> },
    { href: '/admin/account-deletion-requests', label: 'Suppressions de compte', icon: <UserX size={20} /> },
    { href: '/admin/progress-updates', label: 'Avancements porteur', icon: <FileText size={20} /> },
    { href: '/admin/comments', label: 'Commentaires', icon: <MessageSquareText size={20} /> },
    { href: '/admin/investments', label: 'Investissements', icon: <TrendingUp size={20} /> },
    { href: '/admin/wallets', label: 'Portefeuilles', icon: <Wallet size={20} /> },
    { href: '/admin/reports', label: 'Rapports', icon: <BarChart3 size={20} /> },
  ];

  const getLinks = () => {
    if (hasRole('ADMIN_SUPER') || hasRole('ADMIN_COMPLIANCE') || hasRole('ADMIN_FINANCIAL')) {
      return adminLinks;
    }
    if (hasRole('PORTEUR')) {
      return ownerLinks;
    }
    return investorLinks;
  };

  const links = getLinks();

  return (
    <aside className="w-72 brand-gradient text-white flex flex-col border-r border-white/10">
      {/* Logo */}
        <div className="p-6 border-b border-white/10">
          <BrandLogo href="/" tone="light" />
        </div>

      {/* Navigation */}
      <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
        {links.map((link) => (
          <Link
            key={link.href}
            href={link.href}
            className={`flex items-center space-x-3 px-4 py-3 rounded-xl transition-all ${
              pathname === link.href
                ? 'bg-white text-primary shadow-md'
                : 'text-slate-200 hover:bg-white/10'
            }`}
          >
            {link.icon}
            <span>{link.label}</span>
          </Link>
        ))}
      </nav>

      {/* User Info */}
      <div className="p-4 border-t border-white/10 bg-black/10">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 bg-white/20 rounded-full flex items-center justify-center text-white font-semibold">
            {user?.name?.[0] || user?.email[0].toUpperCase()}
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-sm font-medium truncate text-white">
              {user?.name || user?.email}
            </div>
            <div className="text-xs text-slate-300">
              {user?.roles[0]}
            </div>
          </div>
        </div>
      </div>
    </aside>
  );
}
