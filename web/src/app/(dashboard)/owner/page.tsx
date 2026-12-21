'use client';

import { useQuery } from '@tanstack/react-query';
import { projectsAPI, notificationsAPI } from '@/lib/api';
import { formatCurrency } from '@/lib/utils/helpers';
import { Briefcase, TrendingUp, XCircle, Clock3, DollarSign, Percent, ArrowRight } from 'lucide-react';
import Link from 'next/link';
import { Notification } from '@/types';

export default function OwnerDashboard() {
  const { data: projects } = useQuery({
    queryKey: ['my-projects'],
    queryFn: () => projectsAPI.getMyProjects(),
  });

  const { data: notifications = [] } = useQuery<Notification[]>({
    queryKey: ['owner-notifications-dashboard'],
    queryFn: () => notificationsAPI.getNotifications(),
    refetchInterval: 5000,
    refetchOnWindowFocus: true,
  });

  const totalProjects = projects?.length || 0;
  const acceptedProjects = projects?.filter((p) => ['ACTIVE', 'FUNDED', 'CLOSED'].includes(p.status)).length || 0;
  const pendingProjects = projects?.filter((p) => p.status === 'PENDING_APPROVAL').length || 0;
  const rejectedProjects = projects?.filter((p) => p.status === 'REJECTED').length || 0;
  const totalFunding = projects?.reduce((sum, p) => sum + (p.amountCollected || 0), 0) || 0;
  const totalTarget = projects?.reduce((sum, p) => sum + (p.fundingTarget || 0), 0) || 0;
  const averageFundingRate = totalTarget > 0 ? (totalFunding / totalTarget) * 100 : 0;

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'DRAFT':
        return 'Brouillon';
      case 'PENDING_APPROVAL':
        return 'En attente';
      case 'ACTIVE':
        return 'Accepte';
      case 'FUNDED':
        return 'Finance';
      case 'CLOSED':
        return 'Cloture';
      case 'REJECTED':
        return 'Refuse';
      default:
        return status;
    }
  };

  const getStatusBadge = (status: string) => {
    if (status === 'REJECTED') return 'bg-red-100 text-red-700';
    if (status === 'PENDING_APPROVAL') return 'bg-yellow-100 text-yellow-700';
    if (status === 'ACTIVE' || status === 'FUNDED') return 'bg-green-100 text-green-700';
    if (status === 'CLOSED') return 'bg-blue-100 text-blue-700';
    return 'bg-gray-100 text-gray-700';
  };

  const stats = [
    {
      label: 'Nombre total de projets',
      value: totalProjects.toString(),
      icon: <Briefcase size={24} />,
      color: 'text-primary bg-primary/10',
    },
    {
      label: 'Projets acceptes',
      value: acceptedProjects.toString(),
      icon: <TrendingUp size={24} />,
      color: 'text-green-600 bg-green-50',
    },
    {
      label: 'En attente',
      value: pendingProjects.toString(),
      icon: <Clock3 size={24} />,
      color: 'text-yellow-600 bg-yellow-50',
    },
    {
      label: 'Projets refuses',
      value: rejectedProjects.toString(),
      icon: <XCircle size={24} />,
      color: 'text-red-600 bg-red-50',
    },
    {
      label: 'Montant total collecte',
      value: formatCurrency(totalFunding),
      icon: <DollarSign size={24} />,
      color: 'text-eco bg-eco/10',
    },
    {
      label: 'Taux moyen de financement',
      value: `${averageFundingRate.toFixed(1)}%`,
      icon: <Percent size={24} />,
      color: 'text-blue-600 bg-blue-50',
    },
  ];

  return (
    <div>
      {/* Page Header */}
      <div className="mb-8">
        <h1 className="text-4xl font-semibold mb-2 text-slate-900">Tableau de bord architecte</h1>
        <p className="text-slate-500">
          Gérez vos projets et suivez leur financement
        </p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
        {stats.map((stat, index) => (
          <div key={index} className="dashboard-kpi">
            <div className={`w-12 h-12 rounded-lg flex items-center justify-center mb-4 ${stat.color}`}>
              {stat.icon}
            </div>
            <div className="text-2xl font-bold mb-1">{stat.value}</div>
            <div className="text-sm text-slate-500">{stat.label}</div>
          </div>
        ))}
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
        <Link href="/owner/projects">
          <div className="dashboard-card-soft p-6 hover:shadow-md transition-shadow cursor-pointer">
            <h3 className="text-xl font-semibold mb-2">Mes projets</h3>
            <p className="text-slate-600">Accedez a la gestion complete: statut, collecte et avancement</p>
          </div>
        </Link>
        <Link href="/owner/submit">
          <div className="brand-gradient text-white p-6 rounded-xl shadow-sm hover:shadow-md transition-shadow cursor-pointer">
            <h3 className="text-xl font-semibold mb-2">Créer un nouveau projet</h3>
            <p className="opacity-90">Soumettez votre idée à la communauté</p>
          </div>
        </Link>
        <Link href="/owner/notifications">
          <div className="dashboard-card-soft p-6 hover:shadow-md transition-shadow cursor-pointer">
            <h3 className="text-xl font-semibold mb-2">Mes notifications</h3>
            <p className="text-slate-600">Consultez les changements de statut et validations admin</p>
          </div>
        </Link>
      </div>

      {/* Projects List */}
      <div className="dashboard-card-soft p-6">
        <h2 className="text-xl font-semibold mb-4">Mes projets</h2>
        {projects && projects.length > 0 ? (
          <div className="space-y-4">
            {projects.map((project) => (
              <Link key={project.id} href={`/owner/projects/${project.id}`} className="block py-3 border-b border-slate-100 last:border-0 hover:bg-slate-50 rounded-lg px-2 transition">
                <div className="flex items-center justify-between">
                <div>
                  <div className="font-medium">{project.title}</div>
                  <div className="text-sm text-gray-600">
                    {formatCurrency(project.amountCollected)} / {formatCurrency(project.fundingTarget)}
                  </div>
                  {project.status === 'REJECTED' && project.rejectionReason && (
                    <div className="text-xs text-red-700 mt-1">Motif: {project.rejectionReason}</div>
                  )}
                </div>
                <div className="text-right flex items-center gap-3">
                  <div className={`inline-block px-3 py-1 rounded-full text-xs font-medium ${getStatusBadge(project.status)}`}>
                    {getStatusLabel(project.status)}
                  </div>
                  <ArrowRight size={18} className="text-slate-400" />
                </div>
                </div>
              </Link>
            ))}
          </div>
        ) : (
          <p className="text-gray-600 text-center py-8">
            Aucun projet pour le moment
          </p>
        )}
      </div>

      <div className="dashboard-card-soft p-6 mt-8">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-semibold">Dernieres notifications</h2>
          <Link href="/owner/notifications" className="text-sm text-primary hover:underline">
            Voir tout
          </Link>
        </div>
        {notifications.length > 0 ? (
          <div className="space-y-3">
            {notifications.slice(0, 5).map((notification) => (
              <div key={notification.id} className="p-3 rounded-xl border border-slate-100 bg-slate-50/70">
                <div className="flex items-center justify-between gap-3">
                  <p className="font-medium text-gray-900 truncate">{notification.title}</p>
                  {!notification.isRead && <span className="w-2 h-2 rounded-full bg-blue-500" />}
                </div>
                <p className="text-sm text-gray-600 mt-1 line-clamp-2">{notification.message}</p>
                <p className="text-xs text-gray-500 mt-2">{new Date(notification.createdAt).toLocaleString('fr-FR')}</p>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-gray-600">Aucune notification pour le moment.</p>
        )}
      </div>
    </div>
  );
}
