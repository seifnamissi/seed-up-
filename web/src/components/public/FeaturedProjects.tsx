'use client';

import { useQuery } from '@tanstack/react-query';
import { projectsAPI } from '@/lib/api';
import { Gallery4, type Gallery4Item } from '@/components/ui/gallery4';
import { getImageUrl } from '@/lib/utils/helpers';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';

export function FeaturedProjects() {
  const { data: projects, isLoading } = useQuery({
    queryKey: ['featured-projects'],
    queryFn: () => projectsAPI.getAllProjects({ status: 'ACTIVE' }),
  });

  const featuredProjects = projects?.slice(0, 3) || [];
  const galleryItems: Gallery4Item[] = featuredProjects.map((project) => ({
    id: project.id,
    title: project.title,
    description: project.description,
    href: `/projects/${project.id}`,
    image:
      getImageUrl(project.imageUrl) ||
      'https://images.unsplash.com/photo-1520607162513-77705c0f0d4a?auto=format&fit=crop&w=1400&q=80',
  }));

  return (
    <section className="section-padding relative overflow-hidden bg-gradient-to-b from-slate-950 via-[#03121d] to-slate-950">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_15%_10%,rgba(16,185,129,0.18),transparent_35%),radial-gradient(circle_at_82%_20%,rgba(6,182,212,0.16),transparent_35%)]" />
      <div className="container-custom">
        <div className="flex justify-between items-end mb-12 relative">
          <div>
            <h2 className="text-3xl md:text-4xl font-semibold mb-4 text-white">
              Projets en vedette
            </h2>
            <p className="text-slate-300">
              Découvrez les opportunités d'investissement du moment
            </p>
          </div>
          <Link
            href="/projects"
            className="hidden md:flex items-center text-emerald-300 font-medium hover:text-emerald-200 transition-colors"
          >
            Voir tous les projets
            <ArrowRight size={20} className="ml-2" />
          </Link>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="bg-white rounded-2xl p-6 skeleton h-96"></div>
            ))}
          </div>
        ) : (
          <Gallery4
            title="Sélection premium"
            description="Une sélection resserrée de projets actifs, pensés pour des investisseurs exigeants."
            items={galleryItems}
          />
        )}

        <div className="text-center mt-8 md:hidden">
          <Link
            href="/projects"
            className="inline-flex items-center text-emerald-300 font-medium hover:text-emerald-200 transition-colors"
          >
            Voir tous les projets
            <ArrowRight size={20} className="ml-2" />
          </Link>
        </div>
      </div>
    </section>
  );
}
