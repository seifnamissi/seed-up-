'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import Image from 'next/image';
import { AlertCircle, ArrowLeft, Heart, Loader2, Share2, Users, Edit2, Trash2, X } from 'lucide-react';
import { motion } from 'framer-motion';
import { toast } from 'sonner';
import { projectsAPI, investmentsAPI, usersAPI, walletAPI } from '@/lib/api';
import { formatCurrency, getImageUrl } from '@/lib/utils/helpers';
import { useAuthStore } from '@/lib/stores/authStore';
import { RiskIndicator } from '@/components/RiskIndicator';
import { InvestmentModal } from '@/components/InvestmentModal';
import { ProjectComment, ProjectContributor, ProjectProgressUpdate } from '@/types';

const tabs = [
  { key: 'projet', label: 'Le Projet', targetId: 'projet' },
  { key: 'actualites', label: 'Actualités', targetId: 'actualites' },
  { key: 'commentaires', label: 'Commentaires', targetId: 'commentaires' },
  { key: 'contributeurs', label: 'Investisseurs', targetId: 'contributeurs' },
] as const;

const formatPercentage = (value?: number): string => {
  if (value === null || value === undefined) return '0%';
  return `${value.toFixed(2)}%`;
};

export default function ProjectDetailPage() {
  const params = useParams();
  const router = useRouter();
  const queryClient = useQueryClient();
  const projectId = params.id as string;
  const { isAuthenticated, user } = useAuthStore();

  const [isInvestModalOpen, setIsInvestModalOpen] = useState(false);
  const [isFavLoading, setIsFavLoading] = useState(false);
  const [bidRate, setBidRate] = useState('');
  const [activeTab, setActiveTab] = useState<(typeof tabs)[number]['key']>('projet');
  const [commentInput, setCommentInput] = useState('');
  const [editingCommentId, setEditingCommentId] = useState<string | null>(null);
  const [editingCommentContent, setEditingCommentContent] = useState('');

  const { data: project, isLoading, isError } = useQuery({
    queryKey: ['project', projectId],
    queryFn: () => projectsAPI.getProjectById(projectId),
    enabled: !!projectId,
    retry: 2,
  });

  const { data: progressMetrics } = useQuery({
    queryKey: ['project-progress', projectId],
    queryFn: () => projectsAPI.getProjectProgress(projectId),
    enabled: !!projectId,
  });

  const { data: comments = [] } = useQuery<ProjectComment[]>({
    queryKey: ['project-comments', projectId],
    queryFn: () => projectsAPI.getProjectComments(projectId),
    enabled: !!projectId,
  });

  const { data: contributors = [] } = useQuery<ProjectContributor[]>({
    queryKey: ['project-contributors', projectId],
    queryFn: () => projectsAPI.getProjectContributors(projectId),
    enabled: !!projectId,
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
    mutationFn: async (shouldLike: boolean) => shouldLike ? projectsAPI.likeProject(projectId) : projectsAPI.unlikeProject(projectId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['user-liked-projects'] });
      queryClient.invalidateQueries({ queryKey: ['project', projectId] });
      toast.success(isFavorite ? 'Retiré des favoris' : 'Ajouté aux favoris');
    },
    onError: () => {
      toast.error('Erreur lors de la mise à jour des favoris');
    },
  });

  const investMutation = useMutation({
    mutationFn: (amount: number) => investmentsAPI.createInvestment({ projectId, amount }),
    onSuccess: () => {
      toast.success('Investissement enregistré avec succès');
      queryClient.invalidateQueries({ queryKey: ['project', projectId] });
      queryClient.invalidateQueries({ queryKey: ['project-progress', projectId] });
      queryClient.invalidateQueries({ queryKey: ['project-contributors', projectId] });
      queryClient.invalidateQueries({ queryKey: ['wallet'] });
      setIsInvestModalOpen(false);
    },
    onError: (error: any) => {
      toast.error(error.message || 'Erreur lors de l\'investissement');
    },
  });

  const commentMutation = useMutation({
    mutationFn: (payload: { content: string }) => projectsAPI.createProjectComment(projectId, payload),
    onSuccess: () => {
      setCommentInput('');
      queryClient.invalidateQueries({ queryKey: ['project-comments', projectId] });
      toast.success('Commentaire publié');
    },
    onError: (error: any) => {
      toast.error(error.message || 'Impossible de publier le commentaire');
    },
  });

  const updateCommentMutation = useMutation({
    mutationFn: ({ commentId, content }: { commentId: string; content: string }) =>
      projectsAPI.updateProjectComment(projectId, commentId, { content }),
    onSuccess: () => {
      setEditingCommentId(null);
      setEditingCommentContent('');
      queryClient.invalidateQueries({ queryKey: ['project-comments', projectId] });
      toast.success('Commentaire modifié');
    },
    onError: (error: any) => {
      toast.error(error.message || 'Impossible de modifier le commentaire');
    },
  });

  const deleteCommentMutation = useMutation({
    mutationFn: (commentId: string) => projectsAPI.deleteProjectComment(projectId, commentId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['project-comments', projectId] });
      toast.success('Commentaire supprimé');
    },
    onError: (error: any) => {
      toast.error(error.message || 'Impossible de supprimer le commentaire');
    },
  });

  const submitBidMutation = useMutation({
    mutationFn: (rate: number) => projectsAPI.submitRateBid(projectId, rate),
    onSuccess: () => {
      toast.success('Enchère soumise avec succès');
      setBidRate('');
    },
    onError: (error: any) => {
      toast.error(error.message || 'Erreur lors de la soumission du taux');
    },
  });

  useEffect(() => {
    const onScroll = () => {
      const offset = 150;
      let current: (typeof tabs)[number]['key'] = 'projet';

      tabs.forEach((tab) => {
        const section = document.getElementById(tab.targetId);
        if (!section) return;
        const rect = section.getBoundingClientRect();
        if (rect.top <= offset && rect.bottom >= offset) {
          current = tab.key;
        }
      });

      setActiveTab(current);
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const goToSection = (targetId: string, tabKey: (typeof tabs)[number]['key']) => {
    const section = document.getElementById(targetId);
    if (!section) return;
    section.scrollIntoView({ behavior: 'smooth', block: 'start' });
    setActiveTab(tabKey);
    if (window.history.replaceState) {
      window.history.replaceState(null, '', `#${targetId}`);
    }
  };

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
          <p className="text-gray-600 mb-6">Le projet que vous recherchez n'existe pas ou n'est pas accessible.</p>
          <Link href="/projects" className="inline-block bg-primary text-white px-6 py-2 rounded-lg hover:bg-primary/90 transition">
            Retour aux projets
          </Link>
        </div>
      </div>
    );
  }

  const specialMinRate = project?.minRate ?? null;
  const specialMaxRate = project?.maxRate ?? null;
  const isFavorite = likedProjects.some((p: any) => p.id === projectId);
  const publishedProgressUpdates: ProjectProgressUpdate[] = Array.isArray(project.progressUpdates)
    ? project.progressUpdates.filter((update) => update.workflowStatus === 'APPROVED')
    : [];
  const fallbackPercent = project.fundingTarget > 0 ? (project.amountCollected / project.fundingTarget) * 100 : 0;
  const uiProgress = {
    collected: progressMetrics?.collected ?? project.amountCollected,
    target: progressMetrics?.target ?? project.fundingTarget,
    percentageReached: progressMetrics?.percentageReached ?? Math.min(100, Math.round(fallbackPercent * 100) / 100),
    barFillPercentage: progressMetrics?.barFillPercentage ?? (fallbackPercent >= 99.5 ? 100 : Math.min(100, Math.floor(fallbackPercent))),
    contributorsCount: progressMetrics?.contributorsCount ?? contributors.length ?? project.investorCount ?? 0,
    daysRemaining: progressMetrics?.daysRemaining ?? (project.endDate ? Math.max(0, Math.ceil((new Date(project.endDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24))) : null),
  };

  const impactSummary = project.description
    ? `${project.description.slice(0, 180)}${project.description.length > 180 ? '...' : ''}`
    : '';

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
      toast.error('Veuillez vous connecter pour contribuer');
      router.push('/login');
      return;
    }
    if (!user?.roles.includes('INVESTOR')) {
      toast.error('Seuls les investisseurs peuvent contribuer');
      return;
    }
    if (profile?.kycStatus !== 'APPROVED') {
      toast.error('Veuillez compléter votre KYC avant de contribuer');
      router.push('/investor/settings');
      return;
    }
    setIsInvestModalOpen(true);
  };

  const handleSubmitBid = () => {
    if (!project?.isSpecial) return;

    if (!isAuthenticated) {
      toast.error('Veuillez vous connecter pour soumettre une enchère');
      router.push('/login');
      return;
    }
    if (!user?.roles.includes('INVESTOR')) {
      toast.error('Seuls les investisseurs peuvent soumettre une enchère');
      return;
    }
    if (profile?.kycStatus !== 'APPROVED') {
      toast.error('Veuillez compléter votre KYC avant de soumettre une enchère');
      router.push('/investor/settings');
      return;
    }

    const rate = Number(bidRate);
    if (!Number.isFinite(rate) || rate <= 0) {
      toast.error('Veuillez entrer un taux valide');
      return;
    }

    if (specialMinRate !== null && rate < specialMinRate) {
      toast.error(`Le taux doit être supérieur ou égal à ${formatPercentage(specialMinRate)}`);
      return;
    }

    if (specialMaxRate !== null && rate > specialMaxRate) {
      toast.error(`Le taux doit être inférieur ou égal à ${formatPercentage(specialMaxRate)}`);
      return;
    }

    submitBidMutation.mutate(rate);
  };

  const handlePublishComment = () => {
    if (!isAuthenticated) {
      toast.error('Connectez-vous pour commenter');
      router.push('/login');
      return;
    }

    const content = commentInput.trim();
    if (content.length < 2) {
      toast.error('Le commentaire est trop court');
      return;
    }

    commentMutation.mutate({ content });
  };

  const handleEditComment = (commentId: string, currentContent: string) => {
    setEditingCommentId(commentId);
    setEditingCommentContent(currentContent);
  };

  const handleSaveEditedComment = () => {
    const content = editingCommentContent.trim();
    if (content.length < 2) {
      toast.error('Le commentaire est trop court');
      return;
    }

    updateCommentMutation.mutate({
      commentId: editingCommentId!,
      content,
    });
  };

  const handleDeleteComment = (commentId: string) => {
    if (window.confirm('Êtes-vous sûr de vouloir supprimer ce commentaire ?')) {
      deleteCommentMutation.mutate(commentId);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-white border-b sticky top-0 z-40">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <Link href="/projects" className="flex items-center text-gray-600 hover:text-gray-900 transition">
            <ArrowLeft size={20} className="mr-2" />
            Retour
          </Link>
          <div className="flex items-center gap-4">
            <button onClick={handleLike} disabled={isFavLoading || likeMutation.isPending} className="p-2 hover:bg-gray-100 rounded-lg transition disabled:opacity-50">
              <Heart size={22} className={isFavorite ? 'fill-red-500 text-red-500' : 'text-gray-600'} />
            </button>
            <button className="p-2 hover:bg-gray-100 rounded-lg transition">
              <Share2 size={22} className="text-gray-600" />
            </button>
          </div>
        </div>
      </div>

      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="bg-white rounded-2xl p-6 md:p-8 shadow-sm border border-gray-100 mb-6">
          <div className="flex flex-col gap-6">
            <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-6">
              <div>
                <p className="inline-flex items-center rounded-full bg-primary/10 text-primary px-3 py-1 text-sm font-semibold mb-3">
                  {project.category || 'Projet participatif'}
                </p>
                <h1 className="text-3xl md:text-4xl font-extrabold text-gray-900 leading-tight">{project.title}</h1>
                <p className="mt-3 text-gray-600 max-w-3xl">{impactSummary}</p>
              </div>
              <RiskIndicator level={project.riskLevel as any} showLabel size="lg" />
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <p className="font-semibold text-gray-900">Progression</p>
                <p className="text-lg font-extrabold text-primary">{uiProgress.percentageReached.toFixed(2)}%</p>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-3 overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${uiProgress.barFillPercentage}%` }}
                  transition={{ duration: 0.9, ease: 'easeOut' }}
                  className="bg-primary h-full rounded-full"
                />
              </div>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-5">
                <div className="rounded-xl bg-gray-50 p-4">
                  <p className="text-xs text-gray-500 uppercase tracking-wide">Montant collecté</p>
                  <p className="text-lg font-bold text-gray-900">{formatCurrency(uiProgress.collected)}</p>
                </div>
                <div className="rounded-xl bg-gray-50 p-4">
                  <p className="text-xs text-gray-500 uppercase tracking-wide">Objectif atteint</p>
                  <p className="text-lg font-bold text-gray-900">{uiProgress.percentageReached.toFixed(2)}%</p>
                </div>
                <div className="rounded-xl bg-gray-50 p-4">
                  <p className="text-xs text-gray-500 uppercase tracking-wide">Investisseurs</p>
                  <p className="text-lg font-bold text-gray-900 flex items-center gap-2"><Users size={16} />{uiProgress.contributorsCount}</p>
                </div>
                <div className="rounded-xl bg-gray-50 p-4">
                  <p className="text-xs text-gray-500 uppercase tracking-wide">Temps restant</p>
                  <p className="text-lg font-bold text-gray-900">{uiProgress.daysRemaining === null ? 'N/A' : uiProgress.daysRemaining > 0 ? `${uiProgress.daysRemaining} jours` : 'Terminé'}</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="sticky top-16 z-30 bg-gray-50/95 backdrop-blur border-y border-gray-200 mb-6">
          <div className="max-w-6xl mx-auto overflow-x-auto">
            <div className="flex min-w-max gap-2 px-2 py-2">
              {tabs.map((tab) => (
                <button
                  key={tab.key}
                  onClick={() => goToSection(tab.targetId, tab.key)}
                  className={`px-4 py-2 rounded-lg text-sm font-semibold transition ${activeTab === tab.key ? 'bg-primary text-white' : 'text-gray-700 hover:bg-gray-200'}`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <main className="lg:col-span-2 space-y-8">
            <section id="projet" className="bg-white rounded-2xl p-6 md:p-8 shadow-sm border border-gray-100 scroll-mt-40">
              <div className="relative w-full h-80 rounded-xl overflow-hidden bg-gray-200 mb-6">
                <Image src={getImageUrl(project.imageUrl)} alt={project.title} fill className="object-cover" priority />
              </div>
              <h2 className="text-2xl font-bold mb-4">Le Projet</h2>
              <p className="text-gray-700 leading-relaxed whitespace-pre-wrap mb-6">{project.description}</p>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="p-4 rounded-xl bg-gray-50">
                  <p className="text-sm text-gray-500">Objectif</p>
                  <p className="font-bold text-gray-900">{formatCurrency(project.fundingTarget)}</p>
                </div>
                <div className="p-4 rounded-xl bg-gray-50">
                  <p className="text-sm text-gray-500">Investissement min.</p>
                  <p className="font-bold text-gray-900">{formatCurrency(project.minimumInvestment)}</p>
                </div>
                <div className="p-4 rounded-xl bg-gray-50">
                  <p className="text-sm text-gray-500">Durée</p>
                  <p className="font-bold text-gray-900">{project.durationMonths || '-'} mois</p>
                </div>
                <div className="p-4 rounded-xl bg-gray-50">
                  <p className="text-sm text-gray-500">Taux</p>
                  <p className="font-bold text-gray-900">{project.isSpecial ? `${formatPercentage(specialMinRate || 0)} - ${formatPercentage(specialMaxRate || 0)}` : formatPercentage(project.interestRate)}</p>
                </div>
              </div>
            </section>

            <section id="actualites" className="bg-white rounded-2xl p-6 md:p-8 shadow-sm border border-gray-100 scroll-mt-40">
              <h2 className="text-2xl font-bold mb-4">Actualités</h2>
              {publishedProgressUpdates.length === 0 ? (
                <p className="text-gray-600">Aucune actualité publiée pour le moment.</p>
              ) : (
                <div className="space-y-4">
                  {publishedProgressUpdates.map((update) => (
                    <article key={update.id} className="border border-gray-200 rounded-xl p-4">
                      <div className="flex items-center justify-between gap-4 mb-2">
                        <p className="text-sm text-gray-500">Publié le {new Date(update.createdAt).toLocaleDateString('fr-FR')}</p>
                        <p className="text-sm font-semibold text-primary">{update.progressPercent}%</p>
                      </div>
                      <div className="w-full bg-gray-100 rounded-full h-2 mb-3 overflow-hidden">
                        <div className="bg-primary h-full rounded-full" style={{ width: `${Math.max(0, Math.min(100, update.progressPercent))}%` }} />
                      </div>
                      {update.internalComment && <p className="text-gray-700 whitespace-pre-wrap">{update.internalComment}</p>}
                    </article>
                  ))}
                </div>
              )}
            </section>

            <section id="commentaires" className="bg-white rounded-2xl p-6 md:p-8 shadow-sm border border-gray-100 scroll-mt-40">
              <h2 className="text-2xl font-bold mb-4">Commentaires</h2>
              <div className="mb-5">
                <textarea
                  value={commentInput}
                  onChange={(e) => setCommentInput(e.target.value)}
                  placeholder={isAuthenticated ? 'Partagez votre avis...' : 'Connectez-vous pour commenter'}
                  disabled={!isAuthenticated || commentMutation.isPending}
                  className="w-full min-h-24 rounded-xl border border-gray-300 px-4 py-3 text-gray-900 focus:outline-none focus:ring-2 focus:ring-primary disabled:bg-gray-100"
                />
                <div className="flex justify-end mt-3">
                  <button
                    onClick={handlePublishComment}
                    disabled={!isAuthenticated || commentMutation.isPending}
                    className="px-5 py-2 rounded-lg bg-primary text-white font-semibold disabled:bg-gray-300"
                  >
                    {commentMutation.isPending ? 'Publication...' : 'Publier'}
                  </button>
                </div>
              </div>

              <div className="space-y-4">
                {comments.length === 0 ? (
                  <p className="text-gray-600">Aucun commentaire pour le moment.</p>
                ) : (
                  comments.map((comment) => (
                    <article key={comment.id} className={`border rounded-xl p-4 ${editingCommentId === comment.id ? 'bg-blue-50 border-blue-200' : 'border-gray-200'}`}>
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex-1">
                          <p className="text-sm font-semibold text-gray-900">{comment.author.displayName}</p>
                          <p className="text-xs text-gray-500 mb-2">{new Date(comment.createdAt).toLocaleString('fr-FR')}</p>
                        </div>
                        {isAuthenticated && user?.id === comment.author.id && (
                          <div className="flex gap-2">
                            <button
                              onClick={() => handleEditComment(comment.id, comment.content)}
                              disabled={editingCommentId !== null}
                              className="p-1.5 text-gray-500 hover:text-primary hover:bg-gray-100 rounded transition disabled:opacity-50"
                              title="Modifier"
                            >
                              <Edit2 size={16} />
                            </button>
                            <button
                              onClick={() => handleDeleteComment(comment.id)}
                              disabled={deleteCommentMutation.isPending}
                              className="p-1.5 text-gray-500 hover:text-red-600 hover:bg-red-50 rounded transition disabled:opacity-50"
                              title="Supprimer"
                            >
                              <Trash2 size={16} />
                            </button>
                          </div>
                        )}
                      </div>

                      {editingCommentId === comment.id ? (
                        <div className="mt-3">
                          <textarea
                            value={editingCommentContent}
                            onChange={(e) => setEditingCommentContent(e.target.value)}
                            className="w-full min-h-20 rounded-lg border border-blue-300 px-3 py-2 text-gray-900 focus:outline-none focus:ring-2 focus:ring-primary"
                          />
                          <div className="flex gap-2 justify-end mt-3">
                            <button
                              onClick={() => {
                                setEditingCommentId(null);
                                setEditingCommentContent('');
                              }}
                              className="px-3 py-1 text-sm rounded-lg border border-gray-300 text-gray-700 hover:bg-gray-100 transition"
                            >
                              Annuler
                            </button>
                            <button
                              onClick={handleSaveEditedComment}
                              disabled={updateCommentMutation.isPending}
                              className="px-3 py-1 text-sm rounded-lg bg-primary text-white hover:bg-primary/90 transition disabled:bg-gray-300"
                            >
                              {updateCommentMutation.isPending ? 'Sauvegarde...' : 'Enregistrer'}
                            </button>
                          </div>
                        </div>
                      ) : (
                        <p className="text-gray-700 whitespace-pre-wrap mt-3">{comment.content}</p>
                      )}

                      {comment.replies.length > 0 && (
                        <div className="mt-4 pl-4 border-l-2 border-gray-200 space-y-3">
                          {comment.replies.map((reply) => (
                            <div key={reply.id}>
                              <p className="text-sm font-semibold text-gray-900">{reply.author.displayName}</p>
                              <p className="text-xs text-gray-500 mb-1">{new Date(reply.createdAt).toLocaleString('fr-FR')}</p>
                              <p className="text-gray-700 whitespace-pre-wrap">{reply.content}</p>
                            </div>
                          ))}
                        </div>
                      )}
                    </article>
                  ))
                )}
              </div>
            </section>

            <section id="contributeurs" className="bg-white rounded-2xl p-6 md:p-8 shadow-sm border border-gray-100 scroll-mt-40">
              <h2 className="text-2xl font-bold mb-4">Investisseurs</h2>
              {contributors.length === 0 ? (
                <p className="text-gray-600">Aucun investisseur pour le moment.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="min-w-full text-sm">
                    <thead>
                      <tr className="border-b border-gray-200 text-left text-gray-500">
                        <th className="py-3 pr-3 font-semibold">Investisseur</th>
                        <th className="py-3 pr-3 font-semibold">Montant</th>
                        <th className="py-3 font-semibold">Date</th>
                      </tr>
                    </thead>
                    <tbody>
                      {contributors.map((item) => (
                        <tr key={item.id} className="border-b border-gray-100">
                          <td className="py-3 pr-3 font-medium text-gray-900">{item.investor.displayName}</td>
                          <td className="py-3 pr-3 text-gray-700">{formatCurrency(item.amount)}</td>
                          <td className="py-3 text-gray-700">{new Date(item.createdAt).toLocaleDateString('fr-FR')}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </main>

          <aside className="lg:col-span-1">
            <div className="sticky top-32 space-y-4">
              <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 space-y-4">
                {isAuthenticated && profile?.kycStatus !== 'APPROVED' && (
                  <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                    <p className="text-sm text-red-800 font-semibold mb-2">KYC requis</p>
                    <p className="text-xs text-red-700 mb-3">Vous devez compléter votre vérification d'identité avant de contribuer.</p>
                    <Link href="/investor/settings" className="text-xs bg-red-600 text-white px-3 py-1 rounded inline-block hover:bg-red-700 transition font-semibold">
                      Compléter KYC
                    </Link>
                  </div>
                )}

                {isAuthenticated && wallet && (
                  <div className="bg-blue-50 rounded-lg p-4">
                    <p className="text-sm text-blue-700 mb-1">Solde disponible</p>
                    <p className="text-2xl font-bold text-blue-900">{formatCurrency(wallet.balance)}</p>
                  </div>
                )}

                {project.isSpecial && (
                  <div className="space-y-2">
                    <label className="block text-sm font-semibold text-gray-700">Votre taux proposé (%)</label>
                    <input
                      type="number"
                      min={specialMinRate ?? undefined}
                      max={specialMaxRate ?? undefined}
                      step="0.01"
                      value={bidRate}
                      onChange={(e) => setBidRate(e.target.value)}
                      className="w-full rounded-lg border border-gray-300 px-4 py-3 text-gray-900 focus:outline-none focus:ring-2 focus:ring-primary"
                    />
                    {specialMinRate !== null && specialMaxRate !== null && (
                      <p className="text-xs text-amber-700">Fourchette autorisée: {formatPercentage(specialMinRate)} à {formatPercentage(specialMaxRate)}</p>
                    )}
                  </div>
                )}

                <button
                  onClick={project.isSpecial ? handleSubmitBid : handleInvest}
                  disabled={project.isSpecial ? submitBidMutation.isPending || uiProgress.barFillPercentage >= 100 : investMutation.isPending || uiProgress.barFillPercentage >= 100}
                  className={`w-full py-4 rounded-lg font-bold text-lg transition ${
                    uiProgress.barFillPercentage >= 100
                      ? 'bg-gray-300 text-gray-600 cursor-not-allowed'
                      : !isAuthenticated || profile?.kycStatus !== 'APPROVED'
                        ? 'bg-gray-300 text-gray-600 cursor-not-allowed'
                        : 'bg-primary text-white hover:bg-primary/90'
                  }`}
                >
                  {project.isSpecial && submitBidMutation.isPending ? 'Envoi de l\'enchère...' : investMutation.isPending ? 'Traitement...' : uiProgress.barFillPercentage >= 100 ? 'Objectif atteint' : !isAuthenticated ? 'Se connecter pour contribuer' : project.isSpecial ? 'Soumettre mon taux' : 'Contribuer'}
                </button>
              </div>

            </div>
          </aside>
        </div>
      </motion.div>

      {isInvestModalOpen && (
        <InvestmentModal
          project={project}
          isOpen={isInvestModalOpen}
          walletBalance={Number(wallet?.balance || 0)}
          onClose={() => setIsInvestModalOpen(false)}
          onInvest={(amount) => investMutation.mutate(amount)}
        />
      )}
    </div>
  );
}
