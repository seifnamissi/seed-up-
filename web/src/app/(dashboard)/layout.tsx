'use client';

import { useMemo } from 'react';
import { usePathname } from 'next/navigation';
import { ProtectedRoute } from '@/components/dashboard/ProtectedRoute';
import { DashboardSidebar } from '@/components/dashboard/DashboardSidebar';
import { DashboardHeader } from '@/components/dashboard/DashboardHeader';
import { ErrorBoundary } from '@/components/ErrorBoundary';

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();

  const allowedRoles = useMemo(() => {
    if (pathname.startsWith('/admin')) {
      return ['ADMIN_SUPER', 'ADMIN_COMPLIANCE', 'ADMIN_FINANCIAL'];
    }

    if (pathname.startsWith('/owner')) {
      return ['PORTEUR', 'INVESTOR', 'ADMIN_SUPER'];
    }

    if (pathname.startsWith('/investor')) {
      return ['INVESTOR', 'PORTEUR', 'ADMIN_SUPER'];
    }

    return undefined;
  }, [pathname]);

  return (
    <ErrorBoundary>
      <ProtectedRoute allowedRoles={allowedRoles}>
        <div className="dashboard-shell flex h-screen">
          <DashboardSidebar />
          <div className="flex-1 flex flex-col overflow-hidden">
            <DashboardHeader />
            <main className="flex-1 overflow-y-auto p-6 md:p-8">
              {children}
            </main>
          </div>
        </div>
      </ProtectedRoute>
    </ErrorBoundary>
  );
}
