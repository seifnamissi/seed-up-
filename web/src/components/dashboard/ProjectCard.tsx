import Link from 'next/link';
import Image from 'next/image';
import { MapPin, TrendingUp, Calendar, Leaf } from 'lucide-react';
import { formatCurrency, getFundingProgress, getDaysRemaining, isEcoFriendly, getImageUrl } from '@/lib/utils/helpers';
import type { Project } from '@/types';

interface ProjectCardProps {
  project: Project;
}

export function ProjectCard({ project }: ProjectCardProps) {
  const progress = getFundingProgress(project.amountCollected, project.fundingTarget);
  const daysLeft = project.endDate ? getDaysRemaining(project.endDate) : null;
  const isEco = isEcoFriendly(project);

  return (
    <Link href={`/projects/${project.id}`}>
      <div className="bg-white rounded-xl overflow-hidden shadow-sm hover:shadow-lg transition-all duration-200 hover:-translate-y-1 cursor-pointer h-full flex flex-col">
        {/* Image */}
        <div className="relative h-48 bg-gray-200">
          <Image
            src={getImageUrl(project.imageUrl)}
            alt={project.title}
            fill
            className="object-cover"
            unoptimized
          />
          {isEco && (
            <div className="absolute top-3 right-3 bg-eco text-white px-3 py-1 rounded-full text-xs font-medium flex items-center">
              <Leaf size={14} className="mr-1" />
              Éco-responsable
            </div>
          )}
          {project.status === 'FUNDED' && (
            <div className="absolute top-3 left-3 bg-blue-600 text-white px-3 py-1 rounded-full text-xs font-medium">
              Financé
            </div>
          )}
        </div>

        {/* Content */}
        <div className="p-6 flex-1 flex flex-col">
          {/* Category & Location */}
          <div className="flex items-center gap-2 text-sm text-gray-600 mb-3">
            <span className="px-2 py-1 bg-gray-100 rounded text-xs font-medium">
              {project.category}
            </span>
            {project.location && (
              <span className="flex items-center">
                <MapPin size={14} className="mr-1" />
                {project.location}
              </span>
            )}
          </div>

          {/* Title */}
          <h3 className="text-xl font-semibold mb-2 line-clamp-2">
            {project.title}
          </h3>

          {/* Description */}
          <p className="text-gray-600 text-sm mb-4 line-clamp-2 flex-1">
            {project.description}
          </p>

          {/* Progress Bar */}
          <div className="mb-4">
            <div className="flex justify-between text-sm mb-2">
              <span className="font-semibold text-gray-900">
                {formatCurrency(project.amountCollected)}
              </span>
              <span className="text-gray-600">
                {formatCurrency(project.fundingTarget)}
              </span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-2">
              <div
                className="bg-primary h-2 rounded-full transition-all duration-300"
                style={{ width: `${Math.min(progress, 100)}%` }}
              />
            </div>
            <div className="text-xs text-gray-500 mt-1">
              {progress.toFixed(0)}% financé
            </div>
          </div>

          {/* Stats */}
          <div className="flex items-center justify-between text-sm border-t pt-4">
            <div className="flex items-center text-primary">
              <TrendingUp size={16} className="mr-1" />
              <span className="font-semibold">{project.interestRate}% ROI</span>
            </div>
            {daysLeft !== null && (
              <div className="flex items-center text-gray-600">
                <Calendar size={16} className="mr-1" />
                <span>{daysLeft} jours restants</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </Link>
  );
}
