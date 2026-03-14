'use client';

import { useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowLeft, Heart, Share2, Users, Loader2, AlertCircle } from 'lucide-react';
import { projectsAPI, investmentsAPI, usersAPI, walletAPI } from '@/lib/api';
import { formatCurrency, getImageUrl } from '@/lib/utils/helpers';
import { useAuthStore } from '@/lib/stores/authStore';
import { RiskIndicator } from '@/components/RiskIndicator';
import { InvestmentModal } from '@/components/InvestmentModal';
import { motion } from 'framer-motion';
import { toast } from 'sonner';

const formatPercentage = (value?: number): string => {
  if (!value) return '0%';
  return `${value.toFixed(2)}%`;
};

export default function ProjectDetailPage() {
  const params = useParams();
  const router = useRouter();
  const projectId = params.id as string;
  const { isAuthenticated, user } = useAuthStore();
  const queryClient = useQueryClient();
  const [isInvestModalOpen, setIsInvestModalOpen] = useState(false);
  const [isFavLoading, setIsFavLoading] = useState(false);

  const { data: project, isLoading, error, isError } = useQuery({
    queryKey: ['project', projectId],
    queryFn: () => projectsAPI.getProjectById(projectId),
    enabled: !!projectId,
    retry: 2,
  });

  const { data: likedProjects = [] } = useQuery({
    queryKey: ['user-liked-projects'],
    queryFn: () => projectsAPI.getLikedProjects(),
    enabled: isAuthenticated,
  });

  const { data: profile } = useQuery({
    queryKey: ['user-profile'],
    queryFn: () => usersAPI.getProfile(),
    enabled: isAuthenticated,
  });

  const { data: wallet } = useQuery({
    queryKey: ['wallet'],
    queryFn: () => walletAPI.getWallet(),
    enabled: isAuthenticated,
  });

  const likeMutation = useMutation({
    mutationFn: async (shouldLike: boolean) => {
      if (shouldLike) {
        return projectsAPI.likeProject(projectId);
      } else {
        return projectsAPI.unlikeProject(projectId);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['user-liked-projects'] });
      queryClient.invalidateQueries({ queryKey: ['project', projectId] });
      toast.success(isFavorite ? 'Retiré des favoris' : 'Ajouté aux favoris');
    },
    onError: () => {
      toast.error('Erreur lors de la mise à jour');
    },
  });

  const investMutation = useMutation({
    mutationFn: (amount: number) =>
      investmentsAPI.createInvestment({ projectId, amount }),
    onSuccess: () => {
      toast.success('Investissement créé avec succès!');
      queryClient.invalidateQueries({ queryKey: ['investments'] });
      queryClient.invalidateQueries({ queryKey: ['project', projectId] });
      queryClient.invalidateQueries({ queryKey: ['wallet'] });
      setIsInvestModalOpen(false);
    },
    onError: (error: any) => {
      toast.error(error.message || 'Erreur lors de l\'investissement');
    },
  });

  const { data: similarProjects = [] } = useQuery({
    queryKey: ['similar-projects', project?.category],
    queryFn: () =>
      projectsAPI.getAllProjects({
        status: 'ACTIVE',
        category: project?.category,
      }),
    enabled: !!project?.category,
  });

  if (isLoading) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-12 h-12 animate-spin mx-auto text-primary mb-4" />
          <p className="text-gray-600">Chargement du projet...</p>
        </div>
      </div>
    );
  }

  if (isError || !project) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center px-4">
        <div className="text-center max-w-md">
          <AlertCircle className="w-12 h-12 mx-auto text-red-600 mb-4" />
          <h1 className="text-2xl font-bold mb-2">Projet non trouvé</h1>
          <p className="text-gray-600 mb-6">
            Le projet que vous recherchez n'existe pas ou a été supprimé.
          </p>
          <Link
            href="/projects"
            className="inline-block bg-primary text-white px-6 py-2 rounded-lg hover:bg-primary/90 transition"
          >
            Retour aux projets
          </Link>
        </div>
      </div>
    );
  }

  const isFavorite = likedProjects.some((p: any) => p.id === projectId);
  const fundingPercentage = project
    ? (project.amountCollected / project.fundingTarget) * 100
    : 0;
  const daysLeft = project?.endDate
    ? Math.ceil(
        (new Date(project.endDate).getTime() - new Date().getTime()) /
          (1000 * 60 * 60 * 24)
      )
    : 0;

  const handleLike = () => {
    if (!isAuthenticated) {
      toast.error('Veuillez vous connecter pour ajouter aux favoris');
      router.push('/login');
      return;
    }
    setIsFavLoading(true);
    likeMutation.mutate(!isFavorite, {
      onSettled: () => setIsFavLoading(false),
    });
  };

  const handleInvest = () => {
    if (!isAuthenticated) {
      toast.error('Veuillez vous connecter pour investir');
      router.push('/login');
      return;
    }
    if (!user?.roles.includes('INVESTOR')) {
      toast.error('Seuls les investisseurs peuvent investir dans des projets');
      return;
    }
    setIsInvestModalOpen(true);
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b sticky top-0 z-40">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <Link
            href="/projects"
            className="flex items-center text-gray-600 hover:text-gray-900 transition"
          >
            <ArrowLeft size={20} className="mr-2" />
            Retour
          </Link>
          <div className="flex items-center gap-4">
            <button
              onClick={handleLike}
              disabled={isFavLoading || likeMutation.isPending}
              className="p-2 hover:bg-gray-100 rounded-lg transition disabled:opacity-50"
            >
              <Heart
                size={24}
                className={`transition ${
                  isFavorite ? 'fill-red-500 text-red-500' : 'text-gray-600'
                }`}
              />
            </button>
            <button className="p-2 hover:bg-gray-100 rounded-lg transition">
              <Share2 size={24} className="text-gray-600" />
            </button>
          </div>
        </div>
      </div>

      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8"
      >
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Content */}
          <div className="lg:col-span-2">
            {/* Project Image */}
            <motion.div
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              className="relative w-full h-96 rounded-xl overflow-hidden bg-gray-200 mb-8"
            >
              <Image
                src={getImageUrl(project.imageUrl)}
                alt={project.title}
                fill
                className="object-cover"
                priority
              />
              {project.isSpecial && (
                <div className="absolute top-4 right-4 bg-amber-500 text-white px-4 py-2 rounded-lg text-sm font-semibold">
                  Enchère de taux
                </div>
              )}
            </motion.div>

            {/* Project Info */}
            <motion.div
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.1 }}
              className="bg-white rounded-xl p-8 mb-8"
            >
              <div className="flex items-start justify-between mb-6">
                <div className="flex-1">
                  <h1 className="text-4xl font-bold mb-2">{project.title}</h1>
                  <p className="text-gray-600 flex items-center gap-2">
                    <span className="bg-primary/10 text-primary px-3 py-1 rounded-full text-sm">
                      {project.category || 'Sans catégorie'}
                    </span>
                  </p>
                </div>
                <RiskIndicator
                  level={project.riskLevel as any}
                  showLabel
                  size="lg"
                />
              </div>

              <div className="grid grid-cols-3 gap-4 py-6 border-y">
                <div>
                  <p className="text-gray-600 text-sm">Taux d'intérêt</p>
                  <p className="font-semibold text-lg">
                    {formatPercentage(project.interestRate)}
                  </p>
                </div>
                <div>
                  <p className="text-gray-600 text-sm">Durée</p>
                  <p className="font-semibold text-lg">
                    {project.durationMonths || '—'} mois
                  </p>
                </div>
                <div>
                  <p className="text-gray-600 text-sm">Investisseurs</p>
                  <p className="font-semibold text-lg flex items-center">
                    <Users size={16} className="mr-1" />
                    {project.investorCount || 0}
                  </p>
                </div>
              </div>

              {/* Funding Progress */}
              <div className="mt-8">
                <div className="flex justify-between mb-4">
                  <h3 className="font-semibold">Progression du financement</h3>
                  <span className="text-primary font-bold">
                    {Math.round(fundingPercentage)}%
                  </span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-3 overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${fundingPercentage}%` }}
                    transition={{ duration: 1, ease: 'easeOut' }}
                    className="bg-primary h-full rounded-full"
                  />
                </div>

                <div className="grid grid-cols-3 gap-4 mt-6">
                  <div>
                    <p className="text-gray-600 text-sm">Collecté</p>
                    <p className="font-bold text-lg">
                      {formatCurrency(project.amountCollected)}
                    </p>
                  </div>
                  <div>
                    <p className="text-gray-600 text-sm">Objectif</p>
                    <p className="font-bold text-lg">
                      {formatCurrency(project.fundingTarget)}
                    </p>
                  </div>
                  <div>
                    <p className="text-gray-600 text-sm">Jours restants</p>
                    <p className={`font-bold text-lg ${
                      daysLeft <= 7 && daysLeft > 0
                        ? 'text-red-600'
                        : daysLeft <= 0
                          ? 'text-red-600'
                          : 'text-green-600'
                    }`}>
                      {daysLeft > 0 ? `${daysLeft}j` : 'Terminé'}
                    </p>
                  </div>
                </div>
              </div>

              {/* Description */}
              <div className="mt-8">
                <h2 className="text-2xl font-bold mb-4">À propos du projet</h2>
                <p className="text-gray-700 leading-relaxed whitespace-pre-wrap">
                  {project.description}
                </p>
              </div>

              {/* Key Information */}
              <div className="mt-8 bg-gray-50 rounded-lg p-6">
                <h3 className="font-semibold mb-4">Informations clés</h3>
                <div className="space-y-3">
                  <div className="flex justify-between">
                    <span className="text-gray-600">Montant minimum</span>
                    <span className="font-semibold">
                      {formatCurrency(project.minimumInvestment)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Gain brut estimé</span>
                    <span className="font-semibold text-green-600">
                      +{formatCurrency(
                        (project.fundingTarget * (project.interestRate || 0)) / 100
                      )}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Commission SeedUp</span>
                    <span className="font-semibold">5%</span>
                  </div>
                </div>
              </div>
            </motion.div>

            {/* Similar Projects */}
            {similarProjects.length > 1 && (
              <motion.div
                initial={{ y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.2 }}
                className="bg-white rounded-xl p-8"
              >
                <h2 className="text-2xl font-bold mb-6">Projets similaires</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {similarProjects
                    .filter((p: any) => p.id !== projectId)
                    .slice(0, 4)
                    .map((p: any) => (
                      <Link
                        key={p.id}
                        href={`/projects/${p.id}`}
                        className="group bg-gray-50 rounded-lg overflow-hidden hover:shadow-lg transition"
                      >
                        <div className="relative h-40 bg-gray-200 overflow-hidden">
                          <Image
                            src={getImageUrl(p.imageUrl)}
                            alt={p.title}
                            fill
                            className="object-cover group-hover:scale-105 transition"
                          />
                        </div>
                        <div className="p-4">
                          <p className="font-semibold group-hover:text-primary transition line-clamp-2">
                            {p.title}
                          </p>
                          <p className="text-sm text-gray-600">
                            {formatPercentage(p.interestRate)} • {p.durationMonths} mois
                          </p>
                        </div>
                      </Link>
                    ))}
                </div>
              </motion.div>
            )}
          </div>

          {/* Sidebar - CTA */}
          <motion.div
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.15 }}
            className="lg:col-span-1"
          >
            <div className="sticky top-20 bg-white rounded-xl p-8 shadow-lg space-y-4">
              {/* KYC Check */}
              {isAuthenticated && profile?.kycStatus !== 'APPROVED' && (
                <motion.div
                  initial={{ y: -10, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  className="bg-red-50 border border-red-200 rounded-lg p-4"
                >
                  <p className="text-sm text-red-800 font-semibold mb-2">
                    KYC requis
                  </p>
                  <p className="text-xs text-red-700 mb-3">
                    Vous devez compléter votre vérification d'identité avant d'investir.
                  </p>
                  <Link
                    href="/investor/settings"
                    className="text-xs bg-red-600 text-white px-3 py-1 rounded inline-block hover:bg-red-700 transition font-semibold"
                  >
                    Compléter KYC
                  </Link>
                </motion.div>
              )}

              {/* Balance Info */}
              {isAuthenticated && wallet && (
                <div className="bg-blue-50 rounded-lg p-4">
                  <p className="text-sm text-blue-700 mb-1">Solde disponible</p>
                  <p className="text-2xl font-bold text-blue-900">
                    {formatCurrency(wallet.balance)}
                  </p>
                </div>
              )}

              {/* Main CTA Button */}
              <button
                onClick={handleInvest}
                disabled={investMutation.isPending || fundingPercentage >= 100 || (isAuthenticated && profile?.kycStatus !== 'APPROVED')}
                className={`w-full py-4 rounded-lg font-bold text-lg transition ${
                  fundingPercentage >= 100
                    ? 'bg-gray-300 text-gray-600 cursor-not-allowed'
                    : !isAuthenticated || (isAuthenticated && profile?.kycStatus !== 'APPROVED')
                      ? 'bg-gray-300 text-gray-600 cursor-not-allowed'
                      : 'bg-primary text-white hover:bg-primary/90'
                }`}
              >
                {investMutation.isPending ? (
                  <span className="flex items-center justify-center">
                    <Loader2 className="animate-spin mr-2" size={20} />
                    Traitement...
                  </span>
                ) : fundingPercentage >= 100 ? (
                  'Financement complet'
                ) : !isAuthenticated ? (
                  'Se connecter pour investir'
                ) : profile?.kycStatus !== 'APPROVED' ? (
                  'Compléter KYC pour investir'
                ) : (
                  'Investir maintenant'
                )}
              </button>

              {/* Like Button */}
              <button
                onClick={handleLike}
                disabled={isFavLoading}
                className="w-full py-3 rounded-lg border-2 border-gray-300 font-semibold hover:border-primary hover:text-primary transition flex items-center justify-center gap-2"
              >
                <Heart
                  size={20}
                  className={isFavorite ? 'fill-red-500 text-red-500' : ''}
                />
                {isFavorite ? 'Retirer des favoris' : 'Ajouter aux favoris'}
              </button>

              {/* Info Box */}
              {project.isSpecial && (
                <div className="p-4 bg-amber-50 rounded-lg border border-amber-200">
                  <p className="text-sm text-amber-900">
                    Ce projet a une <strong>enchère de taux</strong>. Vous pouvez proposer le taux que vous souhaitez.
                  </p>
                </div>
              )}

              <div className="p-4 bg-blue-50 rounded-lg border border-blue-200">
                <p className="text-xs text-blue-900">
                  ℹ️ Les investissements via SeedUp sont sujets à risque. Veuillez lire les conditions légales.
                </p>
              </div>
            </div>
          </motion.div>
        </div>
      </motion.div>

      {/* Investment Modal */}
      {isInvestModalOpen && (
        <InvestmentModal
          project={project}
          onClose={() => setIsInvestModalOpen(false)}
          onInvest={(amount) => investMutation.mutate(amount)}
          isLoading={investMutation.isPending}
        />
      )}
    </div>
  );
}
