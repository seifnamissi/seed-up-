'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { projectsAPI } from '@/lib/api';
import { ProjectCard } from '@/components/dashboard/ProjectCard';
import { Search, Filter, Loader2, AlertCircle } from 'lucide-react';

export default function ProjectsPage() {
  const [filters, setFilters] = useState({
    search: '',
    category: '',
    riskLevel: '',
    sortBy: 'newest' as 'newest' | 'mostFunded' | 'closingSoon',
  });

  const { data: projects, isLoading, error, isError } = useQuery({
    queryKey: ['projects', 'ACTIVE'],
    queryFn: () => projectsAPI.getAllProjects({ status: 'ACTIVE' }),
    retry: 2,
    retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 30000),
  });

  const normalizeText = (value: string | null | undefined) =>
    (value || '')
      .toLowerCase()
      .trim()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');

  const baseCategoryOptions = [
    { value: 'agriculture', label: 'Agriculture', aliases: ['agriculture'] },
    { value: 'technologie', label: 'Technologie', aliases: ['technologie', 'tech'] },
    { value: 'commerce', label: 'Commerce', aliases: ['commerce'] },
    { value: 'industrie', label: 'Industrie', aliases: ['industrie'] },
    { value: 'services', label: 'Services', aliases: ['services', 'service'] },
    { value: 'energie', label: 'Énergie', aliases: ['energie', 'énergie'] },
    { value: 'immobilier', label: 'Immobilier', aliases: ['immobilier'] },
    { value: 'sante', label: 'Santé', aliases: ['sante', 'santé'] },
  ];

  const projectCategories = (projects || [])
    .map((project) => project.category)
    .filter((category): category is string => Boolean(category && category.trim()));

  const dynamicCategoryOptions = Array.from(new Set(projectCategories))
    .filter((category) => {
      const normalizedCategory = normalizeText(category);
      return !baseCategoryOptions.some((option) =>
        option.aliases.some((alias) => normalizeText(alias) === normalizedCategory)
      );
    })
    .sort((a, b) => a.localeCompare(b, 'fr', { sensitivity: 'base' }))
    .map((category) => ({
      value: normalizeText(category),
      label: formatCategoryLabel(category),
      aliases: [category],
    }));

  const categoryOptions = [...baseCategoryOptions, ...dynamicCategoryOptions];

  function formatCategoryLabel(value: string) {
    return value
      .split(' ')
      .filter(Boolean)
      .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
      .join(' ');
  }

  const riskLevels = ['VERY_LOW', 'LOW', 'MODERATE', 'HIGH', 'VERY_HIGH'];

  // Filter and sort projects
  const filteredProjects = projects
    ?.filter((p) => {
      if (filters.search && !p.title.toLowerCase().includes(filters.search.toLowerCase())) {
        return false;
      }
      if (filters.category) {
        const selectedCategory = categoryOptions.find((option) => option.value === filters.category);
        const normalizedProjectCategory = normalizeText(p.category);

        if (selectedCategory) {
          const matchesSelectedCategory = selectedCategory.aliases.some(
            (alias) => normalizeText(alias) === normalizedProjectCategory
          );
          if (!matchesSelectedCategory) {
            return false;
          }
        } else if (normalizedProjectCategory !== normalizeText(filters.category)) {
          return false;
        }
      }
      if (filters.riskLevel && p.riskLevel !== filters.riskLevel) {
        return false;
      }
      return true;
    })
    .sort((a, b) => {
      if (filters.sortBy === 'mostFunded') {
        return (b.amountCollected || 0) - (a.amountCollected || 0);
      }
      if (filters.sortBy === 'closingSoon' && a.endDate && b.endDate) {
        return new Date(a.endDate).getTime() - new Date(b.endDate).getTime();
      }
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    }) || [];

  return (
    <div className="section-padding">
      <div className="container-custom">
        <div className="mb-12">
          <h1 className="text-4xl md:text-5xl font-semibold mb-4">
            Découvrez nos projets
          </h1>
          <p className="text-muted-foreground text-lg">
            {filteredProjects.length} projet(s) disponible(s) pour investissement
          </p>
          <div className="mt-4">
            <Link
              href="/projects/special"
              className="inline-flex items-center rounded-xl border border-amber-300 bg-amber-50 px-4 py-2 text-sm font-medium text-amber-800 hover:bg-amber-100 transition-colors"
            >
              Voir les projets spéciaux
            </Link>
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-border/70 shadow-sm mb-8">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
              <input
                type="text"
                placeholder="Rechercher un projet..."
                value={filters.search}
                onChange={(e) => setFilters({ ...filters, search: e.target.value })}
                className="pl-10 input-field"
              />
            </div>

            <select
              value={filters.category}
              onChange={(e) => setFilters({ ...filters, category: e.target.value })}
              className="input-field"
            >
              <option value="">Toutes les catégories</option>
              {categoryOptions.map((cat) => (
                <option key={cat.value} value={cat.value}>
                  {cat.label}
                </option>
              ))}
            </select>

            <select
              value={filters.riskLevel}
              onChange={(e) => setFilters({ ...filters, riskLevel: e.target.value })}
              className="input-field"
            >
              <option value="">Tous les niveaux de risque</option>
              {riskLevels.map((level) => (
                <option key={level} value={level}>
                  {level.replace('_', ' ')}
                </option>
              ))}
            </select>

            <select
              value={filters.sortBy}
              onChange={(e) => setFilters({ ...filters, sortBy: e.target.value as any })}
              className="input-field"
            >
              <option value="newest">Plus récents</option>
              <option value="mostFunded">Plus financés</option>
              <option value="closingSoon">Fin prochaine</option>
            </select>
          </div>
        </div>

        {isLoading ? (
          <div className="flex justify-center items-center py-20">
            <Loader2 className="animate-spin text-primary" size={40} />
          </div>
        ) : isError ? (
          <div className="bg-red-50 border border-red-200 rounded-xl p-6 text-center">
            <AlertCircle className="mx-auto text-red-600 mb-4" size={40} />
            <h3 className="text-lg font-semibold text-red-900 mb-2">Erreur de chargement</h3>
            <p className="text-red-700 mb-4">
              {error instanceof Error ? error.message : 'Une erreur est survenue lors du chargement des projets.'}
            </p>
            <button
              onClick={() => window.location.reload()}
              className="bg-red-600 hover:bg-red-700 text-white font-medium py-2 px-6 rounded-lg"
            >
              Réessayer
            </button>
          </div>
        ) : filteredProjects.length === 0 ? (
          <div className="text-center py-20">
            <Filter size={48} className="mx-auto text-gray-300 mb-4" />
            <h3 className="text-xl font-semibold mb-2">Aucun projet trouvé</h3>
            <p className="text-muted-foreground">
              {projects && projects.length === 0
                ? 'Aucun projet actif n\'est disponible pour le moment.'
                : 'Essayez d\'ajuster vos filtres de recherche'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredProjects.map((project) => (
              <ProjectCard key={project.id} project={project} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
