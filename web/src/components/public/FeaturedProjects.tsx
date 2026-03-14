'use client';

import { useQuery } from '@tanstack/react-query';
import { projectsAPI } from '@/lib/api';
import { ProjectCard } from '@/components/dashboard/ProjectCard';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';

export function FeaturedProjects() {
  const { data: projects, isLoading } = useQuery({
    queryKey: ['featured-projects'],
    queryFn: () => projectsAPI.getAllProjects({ status: 'ACTIVE' }),
  });

  const featuredProjects = projects?.slice(0, 3) || [];

  return (
    <section className="section-padding bg-gray-50">
      <div className="container-custom">
        <div className="flex justify-between items-end mb-12">
          <div>
            <h2 className="text-3xl md:text-4xl font-bold mb-4">
              Projets en vedette
            </h2>
            <p className="text-gray-600">
              Découvrez les opportunités d'investissement du moment
            </p>
          </div>
          <Link
            href="/projects"
            className="hidden md:flex items-center text-primary font-medium hover:underline"
          >
            Voir tous les projets
            <ArrowRight size={20} className="ml-2" />
          </Link>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="bg-white rounded-xl p-6 skeleton h-96"></div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {featuredProjects.map((project) => (
              <ProjectCard key={project.id} project={project} />
            ))}
          </div>
        )}

        <div className="text-center mt-8 md:hidden">
          <Link
            href="/projects"
            className="inline-flex items-center text-primary font-medium hover:underline"
          >
            Voir tous les projets
            <ArrowRight size={20} className="ml-2" />
          </Link>
        </div>
      </div>
    </section>
  );
}
