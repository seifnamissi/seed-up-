'use client';

import { useQuery } from '@tanstack/react-query';
import { projectsAPI } from '@/lib/api';
import { Project } from '@/types';
import { formatDate, formatCurrency } from '@/lib/utils/helpers';
import Link from 'next/link';
import { ArrowLeft, CheckCircle, XCircle, Clock } from 'lucide-react';
import { useSearchParams } from 'next/navigation';

export default function ProjectsManagement() {
  const searchParams = useSearchParams();
  const status = searchParams.get('status');

  const { data: projects = [], isLoading } = useQuery<Project[]>({
    queryKey: ['admin-projects', status],
    queryFn: () => projectsAPI.getAllProjects({ status: status as any }),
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
                    <button className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700">
                      Approuver
                    </button>
                    <button className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700">
                      Rejeter
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
