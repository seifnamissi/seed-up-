'use client';

import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { ArrowLeft, Heart, Loader2, AlertCircle } from 'lucide-react';
import { projectsAPI } from '@/lib/api';
import { Project } from '@/types';
import { getImageUrl } from '@/lib/utils/helpers';
import { RiskIndicator } from '@/components/RiskIndicator';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';

export default function FavoritesPage() {
  const router = useRouter();
  const { data: projects = [], isLoading, error } = useQuery({
    queryKey: ['user-liked-projects'],
    queryFn: () => projectsAPI.getLikedProjects(),
    retry: 2,
  });

  const handleUnlike = async (e: React.MouseEvent, projectId: string) => {
    e.preventDefault();
    try {
      await projectsAPI.unlikeProject(projectId);
    } catch (error) {
      console.error('Failed to unlike project:', error);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b sticky top-0 z-40">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center">
          <Link
            href="/investor"
            className="flex items-center text-gray-600 hover:text-gray-900 transition"
          >
            <ArrowLeft size={20} className="mr-2" />
            Tableau de bord
          </Link>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {/* Hero Section */}
        <motion.div
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          className="mb-12"
        >
          <div className="inline-flex items-center gap-2 bg-red-100 text-red-800 px-4 py-2 rounded-full mb-4">
            <Heart size={18} fill="currentColor" />
            <span className="font-semibold">Mes Favoris</span>
          </div>
          <h1 className="text-4xl md:text-5xl font-bold mb-4">Projets favoris</h1>
          <p className="text-xl text-gray-600">
            Les projets que vous avez sélectionnés pour suivre.
          </p>
        </motion.div>

        {/* Content */}
        {isLoading ? (
          <div className="flex justify-center py-12">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
          </div>
        ) : error ? (
          <motion.div
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            className="bg-red-50 border border-red-200 rounded-lg p-6 flex items-start gap-4"
          >
            <AlertCircle className="text-red-600 flex-shrink-0 mt-1" size={24} />
            <div>
              <h3 className="font-semibold text-red-900 mb-1">Erreur</h3>
              <p className="text-red-800">
                Impossible de charger vos favoris. Veuillez réessayer.
              </p>
            </div>
          </motion.div>
        ) : projects.length === 0 ? (
          <motion.div
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            className="text-center py-12"
          >
            <Heart className="w-12 h-12 mx-auto text-gray-400 mb-4" />
            <h3 className="text-xl font-semibold text-gray-900 mb-2">
              Aucun favori pour le moment
            </h3>
            <p className="text-gray-600 mb-6">
              Explorez les projets et ajoutez-les à vos favoris.
            </p>
            <Link
              href="/projects"
              className="inline-block bg-primary text-white px-6 py-2 rounded-lg hover:bg-primary/90 transition"
            >
              Découvrir les projets
            </Link>
          </motion.div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {projects.map((project: Project, index: number) => (
              <FavoriteProjectCard
                key={project.id}
                project={project}
                index={index}
                onUnlike={handleUnlike}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

interface FavoriteProjectCardProps {
  project: Project;
  index: number;
  onUnlike: (e: React.MouseEvent, projectId: string) => void;
}

function FavoriteProjectCard({
  project,
  index,
  onUnlike,
}: FavoriteProjectCardProps) {
  const fundingPercentage =
    (project.amountCollected / project.fundingTarget) * 100;

  return (
    <motion.div
      initial={{ y: 20, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ delay: index * 0.05 }}
    >
      <Link href={`/projects/${project.id}`}>
        <div className="group h-full bg-white rounded-xl overflow-hidden hover:shadow-lg transition cursor-pointer">
          {/* Image */}
          <div className="relative h-40 bg-gray-200 overflow-hidden">
            {project.imageUrl && (
              <img
                src={getImageUrl(project.imageUrl)}
                alt={project.title}
                className="w-full h-full object-cover group-hover:scale-105 transition"
              />
            )}
            <button
              onClick={(e) => onUnlike(e, project.id)}
              className="absolute top-4 right-4 bg-white rounded-full p-2 shadow-md hover:bg-red-50 transition group-hover:scale-110"
            >
              <Heart
                size={20}
                className="text-red-500"
                fill="currentColor"
              />
            </button>
          </div>

          {/* Content */}
          <div className="p-5">
            <div className="flex items-start justify-between mb-3">
              <h3 className="font-bold text-lg group-hover:text-primary transition line-clamp-2">
                {project.title}
              </h3>
              <RiskIndicator level={project.riskLevel} size="sm" />
            </div>

            {/* Category */}
            <p className="text-sm text-gray-600 mb-3 capitalize">{project.category}</p>

            {/* Stats */}
            <div className="grid grid-cols-2 gap-3 mb-4 pb-4 border-b">
              <div>
                <p className="text-xs text-gray-600">Taux</p>
                <p className="font-semibold">
                  {(project.interestRate || 0).toFixed(2)}%
                </p>
              </div>
              <div>
                <p className="text-xs text-gray-600">Durée</p>
                <p className="font-semibold">{project.durationMonths}m</p>
              </div>
              <div>
                <p className="text-xs text-gray-600">Min. inv.</p>
                <p className="font-semibold">
                  {(project.minimumInvestment / 1000).toFixed(0)}k TND
                </p>
              </div>
              <div>
                <p className="text-xs text-gray-600">Progression</p>
                <p className="font-semibold">{Math.round(fundingPercentage)}%</p>
              </div>
            </div>

            {/* Progress Bar */}
            <div className="w-full bg-gray-200 rounded-full h-2 overflow-hidden">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${fundingPercentage}%` }}
                transition={{ duration: 0.8, ease: 'easeOut' }}
                className="bg-primary h-full rounded-full"
              />
            </div>
          </div>
        </div>
      </Link>
    </motion.div>
  );
}
