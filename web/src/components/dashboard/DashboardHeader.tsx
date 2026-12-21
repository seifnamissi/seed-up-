'use client';

import { useAuthStore } from '@/lib/stores/authStore';
import { useRouter } from 'next/navigation';
import { Bell, LogOut, Settings } from 'lucide-react';

export function DashboardHeader() {
  const router = useRouter();
  const { logout, hasRole } = useAuthStore();

  const getSettingsRoute = () => {
    if (hasRole('PORTEUR')) return '/owner/settings';
    if (hasRole('ADMIN_SUPER') || hasRole('ADMIN_COMPLIANCE') || hasRole('ADMIN_FINANCIAL')) {
      return '/admin';
    }
    return '/investor/settings';
  };

  const getNotificationsRoute = () => {
    if (hasRole('PORTEUR')) return '/owner/notifications';
    if (hasRole('ADMIN_SUPER') || hasRole('ADMIN_COMPLIANCE') || hasRole('ADMIN_FINANCIAL')) {
      return '/admin/notifications';
    }
    return '/investor/notifications';
  };

  const handleLogout = () => {
    logout();
    router.push('/login');
  };

  return (
    <header className="h-20 bg-white/90 backdrop-blur border-b border-slate-200 flex items-center justify-between px-6 md:px-8">
      <div>
        <p className="text-xs uppercase tracking-[0.14em] text-slate-500">Plateforme</p>
        <p className="text-lg font-semibold text-slate-900">Espace de pilotage</p>
      </div>

      <div className="flex items-center space-x-4">
        {/* Notifications */}
        <button
          onClick={() => router.push(getNotificationsRoute())}
          className="relative rounded-xl border border-slate-200 bg-white p-2.5 hover:bg-slate-50 transition-colors"
        >
          <Bell size={20} />
          <span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full"></span>
        </button>

        {/* Settings */}
        <button
          onClick={() => router.push(getSettingsRoute())}
          className="rounded-xl border border-slate-200 bg-white p-2.5 hover:bg-slate-50 transition-colors"
        >
          <Settings size={20} />
        </button>

        {/* Logout */}
        <button
          onClick={handleLogout}
          className="rounded-xl border border-red-200 bg-red-50 p-2.5 hover:bg-red-100 transition-colors text-red-600"
        >
          <LogOut size={20} />
        </button>
      </div>
    </header>
  );
}
