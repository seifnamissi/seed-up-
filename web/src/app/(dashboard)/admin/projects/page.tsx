'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { projectsAPI } from '@/lib/api';
import { Project } from '@/types';
import { formatDate, formatCurrency } from '@/lib/utils/helpers';
import Link from 'next/link';
import { ArrowLeft, CheckCircle, XCircle, Clock, FileText, ExternalLink } from 'lucide-react';
import { useSearchParams } from 'next/navigation';
import { toast } from 'sonner';

export default function ProjectsManagement() {
  const searchParams = useSearchParams();
  const status = searchParams.get('status');
  const queryClient = useQueryClient();

  const { data: projects = [], isLoading } = useQuery<Project[]>({
    queryKey: ['admin-projects', status],
    queryFn: () => projectsAPI.getAllProjects({ status: status as any }),
  });

  const archiveMutation = useMutation({
    mutationFn: (projectId: string) => projectsAPI.updateProjectStatus(projectId, 'CLOSED'),
    onSuccess: () => {
      toast.success('Projet archivé');
      queryClient.invalidateQueries({ queryKey: ['admin-projects'] });
      queryClient.invalidateQueries({ queryKey: ['admin-stats'] });
    },
    onError: (err: Error) => {
      toast.error(err.message || 'Impossible d\'archiver le projet');
    },
  });

  const approveMutation = useMutation({
    mutationFn: (projectId: string) => projectsAPI.approveProject(projectId),
    onSuccess: () => {
      toast.success('Projet approuve');
      queryClient.invalidateQueries({ queryKey: ['admin-projects'] });
      queryClient.invalidateQueries({ queryKey: ['admin-stats'] });
    },
    onError: (err: Error) => {
      toast.error(err.message || 'Impossible d\'approuver le projet');
    },
  });

  const rejectMutation = useMutation({
    mutationFn: (projectId: string) => projectsAPI.updateProjectStatus(projectId, 'REJECTED'),
    onSuccess: () => {
      toast.success('Projet rejete');
      queryClient.invalidateQueries({ queryKey: ['admin-projects'] });
      queryClient.invalidateQueries({ queryKey: ['admin-stats'] });
    },
    onError: (err: Error) => {
      toast.error(err.message || 'Impossible de rejeter le projet');
    },
  });

  const getStatusIcon = (projectStatus: string) => {
    switch (projectStatus) {
      case 'PENDING_APPROVAL':
        return <Clock className="text-yellow-600" size={20} />;
      case 'ACTIVE':
        return <CheckCircle className="text-green-600" size={20} />;
      case 'REJECTED':
        return <XCircle className="text-red-600" size={20} />;
      default:
        return null;
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-8 flex items-center">
        <Link href="/admin" className="mr-4 p-2 hover:bg-gray-100 rounded-lg">
          <ArrowLeft size={24} />
        </Link>
        <div>
          <h1 className="text-3xl font-bold">Gestion des projets</h1>
          <p className="text-gray-600 mt-1">
            {status ? `Projets en ${status}` : 'Tous les projets'} ({projects.length})
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4">
        {projects.map((project) => (
          <div key={project.id} className="bg-white p-6 rounded-xl shadow-sm hover:shadow-md transition-shadow">
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <h3 className="text-lg font-semibold mb-2">{project.title}</h3>
                <p className="text-gray-600 text-sm mb-4">{project.description}</p>
                <div className="flex gap-4 text-sm text-gray-600">
                  <div>
                    Objectif: <span className="font-semibold">{formatCurrency(project.fundingTarget)}</span>
                  </div>
                  <div>
                    Collecté: <span className="font-semibold">{formatCurrency(project.amountCollected)}</span>
                  </div>
                  <div>
                    Catégorie: <span className="font-semibold">{project.category}</span>
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-2">
                  {getStatusIcon(project.status)}
                  <span className="px-3 py-1 bg-gray-100 rounded-full text-sm font-medium">{project.status}</span>
                </div>
                {project.status === 'PENDING_APPROVAL' && (
                  <div className="flex gap-2">
                    <button
                      onClick={() => approveMutation.mutate(project.id)}
                      disabled={approveMutation.isPending || rejectMutation.isPending}
                      className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50"
                    >
                      Approuver
                    </button>
                    <button
                      onClick={() => rejectMutation.mutate(project.id)}
                      disabled={approveMutation.isPending || rejectMutation.isPending}
                      className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50"
                    >
                      Rejeter
                    </button>
                  </div>
                )}
              </div>
            </div>

            <div className="mt-4 pt-4 border-t border-gray-100 flex flex-wrap gap-2">
              <Link
                href={`/projects/${project.id}`}
                className="px-3 py-2 rounded-lg border border-gray-300 text-sm font-medium hover:bg-gray-50"
              >
                Détail
              </Link>
              <Link
                href={`/admin/progress-updates?projectId=${project.id}&projectTitle=${encodeURIComponent(project.title)}`}
                className="px-3 py-2 rounded-lg border border-blue-300 text-blue-700 bg-blue-50 text-sm font-medium hover:bg-blue-100"
              >
                Avancement
              </Link>
              {(project.status === 'ACTIVE' || project.status === 'FUNDED') && (
                <button
                  onClick={() => archiveMutation.mutate(project.id)}
                  disabled={archiveMutation.isPending}
                  className="px-3 py-2 rounded-lg border border-amber-300 text-amber-800 bg-amber-50 text-sm font-medium hover:bg-amber-100 disabled:opacity-50"
                >
                  Archiver
                </button>
              )}
            </div>

            <div className="mt-4 rounded-lg border border-gray-200 bg-gray-50 p-3">
              <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-gray-700">
                <FileText size={16} />
                Documents fournis ({project.documents?.length ?? 0})
              </div>

              {project.documents && project.documents.length > 0 ? (
                <div className="space-y-2">
                  {project.documents.map((doc) => (
                    <div key={doc.id} className="flex items-center justify-between rounded-md border border-gray-200 bg-white px-3 py-2">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-gray-900">{doc.fileName}</p>
                        <p className="text-xs text-gray-500">
                          {doc.type} • {(doc.size / 1024 / 1024).toFixed(2)} MB
                        </p>
                      </div>
                      <a
                        href={doc.url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 rounded-md border border-blue-200 bg-blue-50 px-2 py-1 text-xs font-medium text-blue-700 hover:bg-blue-100"
                      >
                        Ouvrir
                        <ExternalLink size={12} />
                      </a>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-gray-500">Aucun document joint.</p>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
