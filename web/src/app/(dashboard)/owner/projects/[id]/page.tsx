'use client';

import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import {
  ArrowLeft,
  Loader2,
  AlertCircle,
  Save,
  Send,
  CheckCircle2,
  XCircle,
  Clock3,
} from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { projectsAPI } from '@/lib/api';
import { Project, ProjectProgressUpdate } from '@/types';
import { formatCurrency } from '@/lib/utils/helpers';
import { toast } from 'sonner';

function statusBadge(status: string) {
  if (status === 'REJECTED') return 'bg-red-100 text-red-700';
  if (status === 'PENDING_APPROVAL') return 'bg-yellow-100 text-yellow-700';
  if (status === 'ACTIVE' || status === 'FUNDED') return 'bg-green-100 text-green-700';
  if (status === 'CLOSED') return 'bg-blue-100 text-blue-700';
  return 'bg-gray-100 text-gray-700';
}

function statusLabel(status: string) {
  switch (status) {
    case 'DRAFT':
      return 'Brouillon';
    case 'PENDING_APPROVAL':
      return 'En attente de validation';
    case 'ACTIVE':
      return 'Accepte';
    case 'FUNDED':
      return 'Finance';
    case 'CLOSED':
      return 'Cloture';
    case 'REJECTED':
      return 'Refuse';
    default:
      return status;
  }
}

export default function OwnerProjectDetailPage() {
  const params = useParams();
  const projectId = String(params.id);
  const queryClient = useQueryClient();

  const toIsoDateTimeOrNull = (value: string) => {
    if (!value) return null;
    return new Date(`${value}T00:00:00.000Z`).toISOString();
  };

  const [executionStatus, setExecutionStatus] = useState<'NOT_STARTED' | 'IN_PROGRESS' | 'COMPLETED' | 'BLOCKED'>('NOT_STARTED');
  const [progressPercent, setProgressPercent] = useState<number>(0);
  const [actualStartDate, setActualStartDate] = useState('');
  const [estimatedEndDate, setEstimatedEndDate] = useState('');
  const [internalComment, setInternalComment] = useState('');
  const [createdDraftId, setCreatedDraftId] = useState<string | null>(null);
  const [draftError, setDraftError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const { data: project, isLoading, error } = useQuery<Project>({
    queryKey: ['owner-project-detail', projectId],
    queryFn: () => projectsAPI.getMyProjectById(projectId),
  });

  const progressUpdates = useMemo(() => project?.progressUpdates || [], [project]);

  const latestUpdate = progressUpdates[0] as ProjectProgressUpdate | undefined;

  const canTrackProgress = Boolean(project && ['ACTIVE', 'FUNDED', 'CLOSED'].includes(project.status));

  const saveDraftMutation = useMutation({
    mutationFn: () =>
      projectsAPI.createMyProjectProgressDraft(projectId, {
        executionStatus,
        progressPercent,
        actualStartDate: toIsoDateTimeOrNull(actualStartDate),
        estimatedEndDate: toIsoDateTimeOrNull(estimatedEndDate),
        internalComment,
      }),
    onSuccess: (result) => {
      setCreatedDraftId(result.id);
      setDraftError(null);
      toast.success('✓ Brouillon sauvegarde. Cliquez sur "Soumettre" pour valider.');
      queryClient.invalidateQueries({ queryKey: ['owner-project-detail', projectId] });
    },
    onError: (err: any) => {
      const errorMsg = err?.response?.data?.error || err?.message || 'Impossible de sauvegarder le brouillon';
      setDraftError(errorMsg);
      toast.error(errorMsg);
    },
  });

  const submitDraftMutation = useMutation({
    mutationFn: (updateId: string) => projectsAPI.submitMyProjectProgressDraft(projectId, updateId),
    onSuccess: () => {
      toast.success('✓ Mise a jour soumise a l\'admin pour validation');
      setCreatedDraftId(null);
      setSubmitError(null);
      queryClient.invalidateQueries({ queryKey: ['owner-project-detail', projectId] });
    },
    onError: (err: any) => {
      const errorMsg = err?.response?.data?.error || err?.message || 'Impossible de soumettre la mise a jour';
      setSubmitError(errorMsg);
      toast.error(errorMsg);
    },
  });

  const hasSubmittableLatest = latestUpdate?.workflowStatus === 'DRAFT' || latestUpdate?.workflowStatus === 'REJECTED';
  const latestDraftId = createdDraftId || (hasSubmittableLatest ? latestUpdate?.id || null : null);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-full">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (error || !project) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-lg p-6">
        <div className="flex items-start gap-3">
          <AlertCircle className="text-red-600 mt-0.5" size={22} />
          <div>
            <h3 className="font-semibold text-red-900 mb-1">Erreur</h3>
            <p className="text-red-800">Impossible de charger le projet.</p>
          </div>
        </div>
      </div>
    );
  }

  const fundingRate = project.fundingTarget > 0 ? (project.amountCollected / project.fundingTarget) * 100 : 0;

  return (
    <div>
      <div className="mb-8 flex items-center justify-between">
        <div>
          <Link href="/owner" className="inline-flex items-center text-gray-600 hover:text-gray-900 mb-3">
            <ArrowLeft size={18} className="mr-2" /> Retour
          </Link>
          <h1 className="text-3xl font-bold mb-2">{project.title}</h1>
          <div className="flex items-center gap-3">
            <span className={`px-3 py-1 rounded-full text-xs font-semibold ${statusBadge(project.status)}`}>
              {statusLabel(project.status)}
            </span>
            <span className="text-sm text-gray-600">{project.category || 'Sans categorie'}</span>
          </div>
          {project.status === 'REJECTED' && project.rejectionReason && (
            <p className="text-sm text-red-700 mt-3">Motif du refus admin: {project.rejectionReason}</p>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
        <div className="bg-white p-5 rounded-xl shadow-sm">
          <p className="text-sm text-gray-600 mb-1">Montant collecte</p>
          <p className="text-2xl font-bold">{formatCurrency(project.amountCollected)}</p>
        </div>
        <div className="bg-white p-5 rounded-xl shadow-sm">
          <p className="text-sm text-gray-600 mb-1">Objectif</p>
          <p className="text-2xl font-bold">{formatCurrency(project.fundingTarget)}</p>
        </div>
        <div className="bg-white p-5 rounded-xl shadow-sm">
          <p className="text-sm text-gray-600 mb-1">Taux de financement</p>
          <p className="text-2xl font-bold">{fundingRate.toFixed(1)}%</p>
        </div>
      </div>

      <div className="bg-white p-6 rounded-xl shadow-sm mb-8">
        <h2 className="text-xl font-semibold mb-4">Evolution du financement</h2>
        {project.fundingHistory && project.fundingHistory.length > 0 ? (
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={project.fundingHistory.map((item) => ({
                date: new Date(item.date).toLocaleDateString('fr-FR'),
                cumulativeAmount: item.cumulativeAmount,
              }))}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="date" minTickGap={30} />
                <YAxis />
                <Tooltip formatter={(value: number) => formatCurrency(value)} />
                <Line type="monotone" dataKey="cumulativeAmount" stroke="#2563eb" strokeWidth={3} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <p className="text-gray-600">Pas encore d\'historique de financement pour ce projet.</p>
        )}
      </div>

      <div className="bg-white p-6 rounded-xl shadow-sm mb-8">
        <h2 className="text-xl font-semibold mb-4">Suivi d'avancement (apres financement)</h2>

        {!canTrackProgress ? (
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 flex items-start gap-3">
            <AlertCircle className="text-blue-600 mt-0.5 flex-shrink-0" size={20} />
            <div>
              <p className="text-blue-900 font-medium">Suivi non disponible</p>
              <p className="text-blue-800 text-sm">Le suivi d'avancement est disponible apres acceptation/financement du projet.</p>
              <p className="text-blue-700 text-xs mt-1">Statut actuel: <span className="font-semibold">{statusLabel(project.status)}</span></p>
            </div>
          </div>
        ) : (
          <>
            <div className="bg-green-50 border border-green-200 rounded-lg p-4 mb-6 flex items-start gap-3">
              <CheckCircle2 className="text-green-600 mt-0.5 flex-shrink-0" size={20} />
              <div className="text-sm">
                <p className="text-green-900 font-medium">Suivi d'avancement activé</p>
                <p className="text-green-800">Votre projet est en cours. Mettez a jour sa progression ci-dessous.</p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
              <div>
                <label className="block text-sm font-medium mb-2">Statut d'execution</label>
                <select
                  value={executionStatus}
                  onChange={(e) => setExecutionStatus(e.target.value as any)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg"
                >
                  <option value="NOT_STARTED">Non demarre</option>
                  <option value="IN_PROGRESS">En cours</option>
                  <option value="COMPLETED">Termine</option>
                  <option value="BLOCKED">Bloque</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">% d'avancement</label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={progressPercent}
                  onChange={(e) => setProgressPercent(Number(e.target.value))}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">Date de debut reelle</label>
                <input
                  type="date"
                  value={actualStartDate}
                  onChange={(e) => setActualStartDate(e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">Date de fin estimee</label>
                <input
                  type="date"
                  value={estimatedEndDate}
                  onChange={(e) => setEstimatedEndDate(e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg"
                />
              </div>
            </div>

            <div className="mb-4">
              <label className="block text-sm font-medium mb-2">Commentaire d'avancement interne</label>
              <textarea
                rows={4}
                value={internalComment}
                onChange={(e) => setInternalComment(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg"
                placeholder="Detaillez l'avancement, les points de blocage, les prochaines etapes..."
              />
            </div>

            {draftError && (
              <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-4 flex items-start gap-3">
                <AlertCircle className="text-red-600 mt-0.5 flex-shrink-0" size={18} />
                <div>
                  <p className="text-red-900 font-medium text-sm">Erreur lors de la sauvegarde</p>
                  <p className="text-red-800 text-sm">{draftError}</p>
                </div>
              </div>
            )}

            {submitError && (
              <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-4 flex items-start gap-3">
                <AlertCircle className="text-red-600 mt-0.5 flex-shrink-0" size={18} />
                <div>
                  <p className="text-red-900 font-medium text-sm">Erreur lors de la soumission</p>
                  <p className="text-red-800 text-sm">{submitError}</p>
                </div>
              </div>
            )}

            <div className="space-y-3 border-t pt-4">
              <div>
                <p className="text-sm font-medium text-gray-700 mb-2">Étape 1: Sauvegarder votre avancement</p>
                <button
                  onClick={() => saveDraftMutation.mutate()}
                  disabled={saveDraftMutation.isPending}
                  className="px-4 py-2 border border-gray-300 rounded-lg font-medium hover:bg-gray-50 disabled:opacity-50 inline-flex items-center gap-2 transition-all"
                >
                  {saveDraftMutation.isPending ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
                  {saveDraftMutation.isPending ? 'Sauvegarde en cours...' : 'Sauvegarder brouillon'}
                </button>
              </div>

              <div>
                <p className="text-sm font-medium text-gray-700 mb-2">Étape 2: Soumettre pour validation</p>
                <button
                  onClick={() => latestDraftId && submitDraftMutation.mutate(latestDraftId)}
                  disabled={!latestDraftId || submitDraftMutation.isPending}
                  title={!latestDraftId ? "Sauvegardez d'abord un brouillon" : "Soumettre cette mise a jour pour validation"}
                  className="px-4 py-2 bg-primary text-white rounded-lg font-medium hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed inline-flex items-center gap-2 transition-all"
                >
                  {submitDraftMutation.isPending ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />}
                  {submitDraftMutation.isPending ? 'Soumission en cours...' : 'Soumettre a validation admin'}
                </button>
                {!latestDraftId && !createdDraftId && progressUpdates.length === 0 && (
                  <p className="text-xs text-gray-500 mt-2">Complétez et sauvegardez le formulaire ci-dessus pour activer cette option.</p>
                )}
              </div>
            </div>

            <div className="mt-6">
              <h3 className="font-semibold mb-3">Historique des mises a jour</h3>
              {progressUpdates.length === 0 ? (
                <p className="text-sm text-gray-600">Aucune mise a jour d'avancement pour le moment.</p>
              ) : (
                <div className="space-y-3">
                  {progressUpdates.map((update) => (
                    <div key={update.id} className="border rounded-lg p-4">
                      <div className="flex items-center justify-between mb-2">
                        <div className="text-sm text-gray-600">{new Date(update.createdAt).toLocaleString('fr-FR')}</div>
                        <div className="flex items-center gap-2">
                          {update.workflowStatus === 'APPROVED' && <CheckCircle2 size={16} className="text-green-600" />}
                          {update.workflowStatus === 'REJECTED' && <XCircle size={16} className="text-red-600" />}
                          {update.workflowStatus === 'SUBMITTED' && <Clock3 size={16} className="text-yellow-600" />}
                          <span className="text-xs font-semibold">{update.workflowStatus}</span>
                        </div>
                      </div>
                      <div className="text-sm text-gray-800">Execution: {update.executionStatus}</div>
                      <div className="text-sm text-gray-800">Avancement: {update.progressPercent}%</div>
                      {update.internalComment && (
                        <div className="text-sm text-gray-700 mt-1">Commentaire: {update.internalComment}</div>
                      )}
                      {update.workflowStatus === 'REJECTED' && update.rejectionReason && (
                        <div className="text-sm text-red-700 mt-1">Motif rejet admin: {update.rejectionReason}</div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
