'use client';

import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { useAuthStore } from '@/lib/stores/authStore';

export default function DashboardPage() {
  const router = useRouter();
  const { user, hasRole } = useAuthStore();

  useEffect(() => {
    if (!user) return;

    // Redirect based on role
    if (hasRole('ADMIN_SUPER') || hasRole('ADMIN_COMPLIANCE') || hasRole('ADMIN_FINANCIAL')) {
      router.replace('/admin');
    } else if (hasRole('PORTEUR')) {
      router.replace('/owner');
    } else {
      router.replace('/investor');
    }
  }, [user, hasRole, router]);

  return (
    <div className="flex items-center justify-center h-full">
      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
    </div>
  );
}
