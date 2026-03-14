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
    <header className="h-16 bg-white border-b flex items-center justify-between px-6">
      <div>
        {/* Breadcrumb or page title can go here */}
      </div>

      <div className="flex items-center space-x-4">
        {/* Notifications */}
        <button
          onClick={() => router.push(getNotificationsRoute())}
          className="relative p-2 hover:bg-gray-100 rounded-lg transition-colors"
        >
          <Bell size={20} />
          <span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full"></span>
        </button>

        {/* Settings */}
        <button
          onClick={() => router.push(getSettingsRoute())}
          className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
        >
          <Settings size={20} />
        </button>

        {/* Logout */}
        <button
          onClick={handleLogout}
          className="p-2 hover:bg-gray-100 rounded-lg transition-colors text-red-600"
        >
          <LogOut size={20} />
        </button>
      </div>
    </header>
  );
}
