'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { ArrowLeft, Zap, Loader2, AlertCircle } from 'lucide-react';
import { projectsAPI } from '@/lib/api';
import { Project } from '@/types';
import { formatCurrency, getImageUrl } from '@/lib/utils/helpers';
import { RiskIndicator } from '@/components/RiskIndicator';
import { motion } from 'framer-motion';

const formatPercentage = (value?: number): string => {
  if (!value) return '0%';
  return `${value.toFixed(2)}%`;
};

export default function SpecialProjectsPage() {
  const { data: projects = [], isLoading } = useQuery({
    queryKey: ['special-projects'],
    queryFn: () => projectsAPI.getSpecialProjects(),
    retry: 2,
  });

  const filteredProjects = projects.filter((p: Project) => p.isSpecial);

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b sticky top-0 z-40">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center">
          <Link
            href="/projects"
            className="flex items-center text-gray-600 hover:text-gray-900 transition"
          >
            <ArrowLeft size={20} className="mr-2" />
            Tous les projets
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
          <div className="inline-flex items-center gap-2 bg-amber-100 text-amber-800 px-4 py-2 rounded-full mb-4">
            <Zap size={18} />
            <span className="font-semibold">Projets Spéciaux</span>
          </div>
          <h1 className="text-4xl md:text-5xl font-bold mb-4">
            Enchères de taux
          </h1>
          <p className="text-xl text-gray-600 max-w-2xl">
            Participez aux enchères de taux et proposez le rendement que vous
            souhaitez. Le porteur du projet choisira les meilleures offres.
          </p>
        </motion.div>

        {/* Info Box */}
        <motion.div
          initial={{ y: 10, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.1 }}
          className="bg-blue-50 border border-blue-200 rounded-lg p-6 mb-12"
        >
          <h3 className="font-semibold text-blue-900 mb-2">
            Comment fonctionne l'enchère de taux ?
          </h3>
          <ol className="text-blue-800 space-y-2 ml-4 list-decimal text-sm">
            <li>
              Consultez la fourchette de taux proposée par le porteur du projet
            </li>
            <li>Soumettez votre enchère de taux dans cette fourchette</li>
            <li>Le porteur sélectionne les meilleures offres</li>
            <li>Si votre enchère est acceptée, l'investissement est confirmé</li>
          </ol>
        </motion.div>

        {/* Projects Grid */}
        {isLoading ? (
          <div className="flex justify-center py-12">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
          </div>
        ) : filteredProjects.length === 0 ? (
          <motion.div
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            className="text-center py-12"
          >
            <AlertCircle className="w-12 h-12 mx-auto text-gray-400 mb-4" />
            <h3 className="text-xl font-semibold text-gray-900 mb-2">
              Aucun projet spécial actuellement
            </h3>
            <p className="text-gray-600 mb-6">
              Les projets spéciaux seront disponibles bientôt.
            </p>
            <Link
              href="/projects"
              className="inline-block bg-primary text-white px-6 py-2 rounded-lg hover:bg-primary/90 transition"
            >
              Voir les projets réguliers
            </Link>
          </motion.div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredProjects.map((project: Project, index: number) => (
              <SpecialProjectCard key={project.id} project={project} index={index} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

interface SpecialProjectCardProps {
  project: Project;
  index: number;
}

function SpecialProjectCard({ project, index }: SpecialProjectCardProps) {
  const fundingPercentage =
    (project.amountCollected / project.fundingTarget) * 100;

  return (
    <motion.div
      initial={{ y: 20, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ delay: index * 0.05 }}
    >
      <Link href={`/projects/${project.id}`}>
        <div className="group h-full bg-white rounded-xl overflow-hidden hover:shadow-lg transition cursor-pointer border-2 border-amber-200">
          {/* Image */}
          <div className="relative h-40 bg-gray-200 overflow-hidden">
            {project.imageUrl && (
              <img
                src={getImageUrl(project.imageUrl)}
                alt={project.title}
                className="w-full h-full object-cover group-hover:scale-105 transition"
              />
            )}
            <div className="absolute top-4 right-4 bg-amber-500 text-white px-3 py-1 rounded-full text-xs font-bold flex items-center gap-1">
              <Zap size={14} />
              Enchère
            </div>
          </div>

          {/* Content */}
          <div className="p-5">
            <div className="flex items-start justify-between mb-2">
              <h3 className="font-bold text-lg group-hover:text-primary transition line-clamp-2">
                {project.title}
              </h3>
              <RiskIndicator level={project.riskLevel} size="sm" />
            </div>

            {/* Rate Range */}
            <div className="bg-amber-50 rounded-lg p-3 mb-3">
              <p className="text-xs text-amber-700 mb-1">Fourchette de taux</p>
              <div className="flex items-center justify-between">
                <span className="font-bold text-amber-900">
                  {formatPercentage(project.minRate || project.interestRate! * 0.8)}
                </span>
                <span className="text-amber-700">à</span>
                <span className="font-bold text-amber-900">
                  {formatPercentage(project.maxRate || project.interestRate! * 1.2)}
                </span>
              </div>
            </div>

            {/* Stats */}
            <div className="space-y-2 mb-4 pb-4 border-b">
              <div className="flex justify-between text-sm">
                <span className="text-gray-600">Catégorie</span>
                <span className="font-semibold">{project.category}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-600">Durée</span>
                <span className="font-semibold">{project.durationMonths} mois</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-600">Progression</span>
                <span className="font-semibold">
                  {Math.round(fundingPercentage)}%
                </span>
              </div>
            </div>

            {/* Progress Bar */}
            <div className="w-full bg-gray-200 rounded-full h-2 mb-3 overflow-hidden">
              <div
                className="bg-primary h-full rounded-full"
                style={{ width: `${fundingPercentage}%` }}
              />
            </div>

            {/* CTA */}
            <button className="w-full bg-primary text-white py-2 rounded-lg font-semibold hover:bg-primary/90 transition">
              Participer à l'enchère
            </button>
          </div>
        </div>
      </Link>
    </motion.div>
  );
}
