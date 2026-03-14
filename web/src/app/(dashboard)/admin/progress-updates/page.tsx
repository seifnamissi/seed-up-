'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { ArrowLeft, CheckCircle2, XCircle, Loader2 } from 'lucide-react';
import { projectsAPI } from '@/lib/api';
import { AdminProgressUpdate } from '@/types';
import { toast } from 'sonner';

export default function AdminProgressUpdatesPage() {
  const queryClient = useQueryClient();
  const [rejectReasonById, setRejectReasonById] = useState<Record<string, string>>({});

  const { data: updates = [], isLoading } = useQuery<AdminProgressUpdate[]>({
    queryKey: ['admin-submitted-progress-updates'],
    queryFn: () => projectsAPI.getSubmittedProgressUpdatesForAdmin(),
  });

  const approveMutation = useMutation({
    mutationFn: (updateId: string) => projectsAPI.approveProgressUpdateByAdmin(updateId),
    onSuccess: () => {
      toast.success('Mise à jour validée');
      queryClient.invalidateQueries({ queryKey: ['admin-submitted-progress-updates'] });
    },
    onError: (err: Error) => toast.error(err.message || 'Erreur de validation'),
  });

  const rejectMutation = useMutation({
    mutationFn: ({ updateId, reason }: { updateId: string; reason?: string }) =>
      projectsAPI.rejectProgressUpdateByAdmin(updateId, reason),
    onSuccess: () => {
      toast.success('Mise à jour rejetée');
      queryClient.invalidateQueries({ queryKey: ['admin-submitted-progress-updates'] });
    },
    onError: (err: Error) => toast.error(err.message || 'Erreur de rejet'),
  });

  return (
    <div>
      <div className="mb-8 flex items-center">
        <Link href="/admin" className="mr-4 p-2 hover:bg-gray-100 rounded-lg">
          <ArrowLeft size={24} />
        </Link>
        <div>
          <h1 className="text-3xl font-bold">Validation des avancements porteur</h1>
          <p className="text-gray-600 mt-1">Mises à jour soumises en attente de décision admin</p>
        </div>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-20">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      ) : updates.length === 0 ? (
        <div className="bg-white rounded-xl p-10 text-center text-gray-600">Aucune mise à jour en attente.</div>
      ) : (
        <div className="space-y-4">
          {updates.map((update) => (
            <div key={update.id} className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
              <div className="flex items-center justify-between mb-3">
                <div>
                  <p className="font-semibold text-lg">{update.projectTitle}</p>
                  <p className="text-sm text-gray-600">Porteur: {update.ownerEmail || 'N/A'}</p>
                </div>
                <p className="text-xs text-gray-500">{new Date(update.createdAt).toLocaleString('fr-FR')}</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm mb-4">
                <div>Statut exécution: <span className="font-semibold">{update.executionStatus}</span></div>
                <div>Avancement: <span className="font-semibold">{update.progressPercent}%</span></div>
                <div>Début réel: <span className="font-semibold">{update.actualStartDate ? new Date(update.actualStartDate).toLocaleDateString('fr-FR') : '-'}</span></div>
                <div>Fin estimée: <span className="font-semibold">{update.estimatedEndDate ? new Date(update.estimatedEndDate).toLocaleDateString('fr-FR') : '-'}</span></div>
              </div>

              {update.internalComment && (
                <div className="mb-4 text-sm text-gray-700 bg-gray-50 rounded-lg p-3">
                  {update.internalComment}
                </div>
              )}

              <div className="flex flex-col md:flex-row gap-3">
                <button
                  onClick={() => approveMutation.mutate(update.id)}
                  disabled={approveMutation.isPending || rejectMutation.isPending}
                  className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 inline-flex items-center gap-2"
                >
                  <CheckCircle2 size={16} /> Valider
                </button>

                <input
                  value={rejectReasonById[update.id] || ''}
                  onChange={(e) => setRejectReasonById((prev) => ({ ...prev, [update.id]: e.target.value }))}
                  placeholder="Motif du rejet (optionnel)"
                  className="flex-1 px-3 py-2 border border-gray-300 rounded-lg"
                />
                <button
                  onClick={() => rejectMutation.mutate({ updateId: update.id, reason: rejectReasonById[update.id] })}
                  disabled={approveMutation.isPending || rejectMutation.isPending}
                  className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50 inline-flex items-center gap-2"
                >
                  <XCircle size={16} /> Rejeter
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
