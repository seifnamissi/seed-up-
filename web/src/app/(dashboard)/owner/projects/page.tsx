'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Clock3,
  FileText,
  Loader2,
  Search,
  Send,
  Target,
  TrendingUp,
} from 'lucide-react';
import { projectsAPI } from '@/lib/api';
import { Project, ProjectStatus, ScoringInput } from '@/types';
import { formatCurrency, getDaysRemaining, getStatusLabel } from '@/lib/utils/helpers';
import { toast } from 'sonner';

const statusFilters: Array<{ label: string; value: 'ALL' | ProjectStatus }> = [
  { label: 'Tous', value: 'ALL' },
  { label: 'Brouillons', value: 'DRAFT' },
  { label: 'En attente', value: 'PENDING_APPROVAL' },
  { label: 'Actifs', value: 'ACTIVE' },
  { label: 'Finances', value: 'FUNDED' },
  { label: 'Refuses', value: 'REJECTED' },
];

function getBadgeClasses(status: ProjectStatus): string {
  if (status === 'REJECTED') return 'bg-red-100 text-red-700';
  if (status === 'PENDING_APPROVAL') return 'bg-yellow-100 text-yellow-700';
  if (status === 'ACTIVE' || status === 'FUNDED') return 'bg-green-100 text-green-700';
  if (status === 'CLOSED') return 'bg-blue-100 text-blue-700';
  return 'bg-gray-100 text-gray-700';
}

function isProgressTrackingAvailable(status: ProjectStatus): boolean {
  return ['ACTIVE', 'FUNDED', 'CLOSED'].includes(status);
}

export default function OwnerProjectsPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | ProjectStatus>('ALL');

  const { data: projects = [], isLoading, error } = useQuery<Project[]>({
    queryKey: ['my-projects'],
    queryFn: () => projectsAPI.getMyProjects(),
  });

  const submitProjectMutation = useMutation({
    mutationFn: (payload: { projectId: string; scoringInput: ScoringInput }) =>
      projectsAPI.submitProject(payload.projectId, payload.scoringInput),
    onSuccess: () => {
      toast.success('Projet soumis a validation admin');
      queryClient.invalidateQueries({ queryKey: ['my-projects'] });
    },
    onError: (err: Error) => {
      toast.error(err.message || 'Impossible de soumettre ce projet');
    },
  });

  const filteredProjects = useMemo(() => {
    return projects.filter((project) => {
      const statusOk = statusFilter === 'ALL' || project.status === statusFilter;
      const keyword = search.trim().toLowerCase();
      const searchOk =
        keyword.length === 0 ||
        project.title.toLowerCase().includes(keyword) ||
        (project.category || '').toLowerCase().includes(keyword);

      return statusOk && searchOk;
    });
  }, [projects, search, statusFilter]);

  const globalStats = useMemo(() => {
    const totalTarget = projects.reduce((sum, p) => sum + (p.fundingTarget || 0), 0);
    const totalCollected = projects.reduce((sum, p) => sum + (p.amountCollected || 0), 0);
    const activeCount = projects.filter((p) => p.status === 'ACTIVE').length;
    const pendingCount = projects.filter((p) => p.status === 'PENDING_APPROVAL').length;
    const averageFunding = totalTarget > 0 ? (totalCollected / totalTarget) * 100 : 0;

    return {
      totalProjects: projects.length,
      activeCount,
      pendingCount,
      totalCollected,
      averageFunding,
    };
  }, [projects]);

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">Mes projets</h1>
        <p className="text-gray-600">
          Espace porteur: suivi de la collecte, avancement d'execution, et soumission d'etapes projet.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 mb-8">
        <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-100">
          <p className="text-sm text-gray-500 mb-2">Total projets</p>
          <p className="text-2xl font-bold">{globalStats.totalProjects}</p>
        </div>
        <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-100">
          <p className="text-sm text-gray-500 mb-2">Projets actifs</p>
          <p className="text-2xl font-bold text-green-700">{globalStats.activeCount}</p>
        </div>
        <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-100">
          <p className="text-sm text-gray-500 mb-2">En attente validation</p>
          <p className="text-2xl font-bold text-yellow-700">{globalStats.pendingCount}</p>
        </div>
        <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-100">
          <p className="text-sm text-gray-500 mb-2">Collecte totale</p>
          <p className="text-xl font-bold">{formatCurrency(globalStats.totalCollected)}</p>
          <p className="text-xs text-gray-500 mt-1">Taux moyen: {globalStats.averageFunding.toFixed(1)}%</p>
        </div>
      </div>

      <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-100 mb-6">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="relative lg:col-span-2">
            <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Rechercher par nom ou categorie..."
              className="w-full border border-gray-300 rounded-lg pl-10 pr-4 py-2.5"
            />
          </div>
          <div className="flex items-center gap-2 flex-wrap lg:justify-end">
            {statusFilters.map((filter) => (
              <button
                key={filter.value}
                onClick={() => setStatusFilter(filter.value)}
                className={`px-3 py-1.5 rounded-full text-sm font-medium transition ${
                  statusFilter === filter.value
                    ? 'bg-primary text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                {filter.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      ) : error ? (
        <div className="bg-red-50 border border-red-200 rounded-xl p-6 flex items-start gap-3">
          <AlertCircle className="text-red-600 mt-0.5" size={20} />
          <div>
            <h3 className="font-semibold text-red-900">Impossible de charger vos projets</h3>
            <p className="text-red-700 text-sm">Veuillez reessayer dans quelques instants.</p>
          </div>
        </div>
      ) : filteredProjects.length === 0 ? (
        <div className="bg-white rounded-xl p-10 text-center shadow-sm border border-gray-100">
          <FileText className="mx-auto text-gray-400 mb-3" size={36} />
          <h3 className="text-lg font-semibold mb-2">Aucun projet trouve</h3>
          <p className="text-gray-600 mb-5">Ajustez les filtres ou creez votre premier projet.</p>
          <Link href="/owner/submit" className="inline-flex items-center gap-2 bg-primary text-white px-4 py-2 rounded-lg">
            Creer un projet
            <ArrowRight size={16} />
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
          {filteredProjects.map((project) => {
            const collected = project.amountCollected || 0;
            const target = project.fundingTarget || 0;
            const fundingRate = target > 0 ? Math.min((collected / target) * 100, 100) : 0;
            const daysLeft = project.endDate ? getDaysRemaining(project.endDate) : null;

            return (
              <div key={project.id} className="bg-white rounded-xl p-5 shadow-sm border border-gray-100">
                <div className="flex items-start justify-between gap-3 mb-3">
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900">{project.title}</h3>
                    <p className="text-sm text-gray-500">{project.category || 'Sans categorie'}</p>
                  </div>
                  <span className={`px-3 py-1 rounded-full text-xs font-semibold ${getBadgeClasses(project.status)}`}>
                    {getStatusLabel(project.status)}
                  </span>
                </div>

                <div className="mb-3">
                  <div className="flex items-center justify-between text-sm mb-1">
                    <span className="text-gray-600">Collecte</span>
                    <span className="font-medium">{fundingRate.toFixed(1)}%</span>
                  </div>
                  <div className="w-full h-2 bg-gray-200 rounded-full overflow-hidden">
                    <div className="h-full bg-primary rounded-full" style={{ width: `${fundingRate}%` }} />
                  </div>
                  <p className="text-sm text-gray-600 mt-2">
                    {formatCurrency(collected)} / {formatCurrency(target)}
                  </p>
                </div>

                <div className="grid grid-cols-3 gap-3 mb-4 text-sm">
                  <div className="bg-gray-50 rounded-lg p-3">
                    <p className="text-gray-500 mb-1">Investisseurs</p>
                    <p className="font-semibold">{project.investorCount || 0}</p>
                  </div>
                  <div className="bg-gray-50 rounded-lg p-3">
                    <p className="text-gray-500 mb-1">Echeance</p>
                    <p className="font-semibold">
                      {daysLeft === null ? '-' : daysLeft >= 0 ? `${daysLeft} j` : 'Termine'}
                    </p>
                  </div>
                  <div className="bg-gray-50 rounded-lg p-3">
                    <p className="text-gray-500 mb-1">Avancement</p>
                    <p className="font-semibold">
                      {project.progressUpdates?.[0]?.progressPercent ?? 0}%
                    </p>
                  </div>
                </div>

                {project.status === 'REJECTED' && project.rejectionReason && (
                  <p className="text-xs text-red-700 mb-3">Motif refus admin: {project.rejectionReason}</p>
                )}

                <div className="flex flex-wrap gap-2">
                  <Link
                    href={`/owner/projects/${project.id}`}
                    className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-gray-300 text-sm font-medium hover:bg-gray-50"
                  >
                    <Target size={15} />
                    Voir detail
                  </Link>

                  {isProgressTrackingAvailable(project.status) && (
                    <Link
                      href={`/owner/projects/${project.id}`}
                      className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-gray-300 text-sm font-medium hover:bg-gray-50"
                    >
                      <TrendingUp size={15} />
                      Mettre a jour l'avancement
                    </Link>
                  )}

                  {project.status === 'DRAFT' && (
                    <button
                      onClick={() =>
                        submitProjectMutation.mutate({
                          projectId: project.id,
                          scoringInput: {
                            entityType: 'PERSONNE_MORALE',
                            ca_n_1: Math.max(1, Number(project.fundingTarget || 0) * 2),
                            ca_dernier_trimestre: Math.max(1, Number(project.fundingTarget || 0) * 0.5),
                            dettes_contractees: Math.max(0, Number(project.fundingTarget || 0) * 0.25),
                            fonds_propres_totaux: Math.max(0, Number(project.fundingTarget || 0) * 0.65),
                            marge_brute: 28,
                            marge_nette: 11,
                            compte_client: Math.max(0, Number(project.fundingTarget || 0) * 0.2),
                            stocks: Math.max(0, Number(project.fundingTarget || 0) * 0.12),
                            dettes_fournisseurs: Math.max(0, Number(project.fundingTarget || 0) * 0.1),
                            immobilisations_nettes: Math.max(0, Number(project.fundingTarget || 0) * 0.35),
                            resultat_net: Math.max(0, Number(project.fundingTarget || 0) * 0.1),
                            nb_salaries: 12,
                            frais_personnel: Math.max(0, Number(project.fundingTarget || 0) * 0.18),
                            total_bilan: Math.max(0, Number(project.fundingTarget || 0) * 1.05),
                            tresorerie_nette: Math.max(0, Number(project.fundingTarget || 0) * 0.2),
                            dettes_financieres: Math.max(0, Number(project.fundingTarget || 0) * 0.15),
                          },
                        })
                      }
                      disabled={submitProjectMutation.isPending}
                      className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-primary text-white text-sm font-medium hover:bg-primary/90 disabled:opacity-50"
                    >
                      {submitProjectMutation.isPending ? (
                        <Loader2 size={15} className="animate-spin" />
                      ) : (
                        <Send size={15} />
                      )}
                      Soumettre
                    </button>
                  )}

                  {project.status === 'PENDING_APPROVAL' && (
                    <span className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-yellow-50 text-yellow-700 text-sm font-medium">
                      <Clock3 size={15} />
                      En revue admin
                    </span>
                  )}

                  {(project.status === 'ACTIVE' || project.status === 'FUNDED') && (
                    <span className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-green-50 text-green-700 text-sm font-medium">
                      <CheckCircle2 size={15} />
                      Projet visible aux investisseurs
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}