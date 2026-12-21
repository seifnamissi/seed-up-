'use client';

import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { adminAPI } from '@/lib/api';
import { AccountDeletionRequest } from '@/types';
import { CheckCircle2, Clock3, ShieldAlert, XCircle } from 'lucide-react';
import { toast } from 'sonner';

export default function AdminAccountDeletionRequestsPage() {
  const [statusFilter, setStatusFilter] = useState<'PENDING' | 'APPROVED' | 'REJECTED' | 'ALL'>('PENDING');
  const queryClient = useQueryClient();

  const { data: requests = [], isLoading } = useQuery<AccountDeletionRequest[]>({
    queryKey: ['admin-account-deletion-requests', statusFilter],
    queryFn: () => adminAPI.getAccountDeletionRequests(statusFilter === 'ALL' ? undefined : statusFilter),
  });

  const approveMutation = useMutation({
    mutationFn: (requestId: string) => adminAPI.approveAccountDeletionRequest(requestId),
    onSuccess: () => {
      toast.success('Suppression de compte approuvee');
      queryClient.invalidateQueries({ queryKey: ['admin-account-deletion-requests'] });
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Impossible d\'approuver la suppression');
    },
  });

  const rejectMutation = useMutation({
    mutationFn: (requestId: string) => adminAPI.rejectAccountDeletionRequest(requestId),
    onSuccess: () => {
      toast.success('Demande de suppression rejetee');
      queryClient.invalidateQueries({ queryKey: ['admin-account-deletion-requests'] });
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Impossible de rejeter la demande');
    },
  });

  const pendingCount = useMemo(
    () => requests.filter((request) => request.status === 'PENDING').length,
    [requests]
  );

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-3xl font-bold">Demandes de suppression de compte</h1>
          <p className="text-gray-600 mt-1">
            Les comptes approuves passent en statut DELETED mais les donnees restent en base.
          </p>
        </div>

        <div className="flex items-center gap-2 rounded-xl bg-amber-50 border border-amber-200 px-4 py-2 text-amber-700">
          <ShieldAlert size={18} />
          <span className="text-sm font-medium">{pendingCount} demande(s) en attente</span>
        </div>
      </div>

      <div className="mb-6 flex flex-wrap gap-2">
        {(['PENDING', 'APPROVED', 'REJECTED', 'ALL'] as const).map((status) => (
          <button
            key={status}
            onClick={() => setStatusFilter(status)}
            className={`px-4 py-2 rounded-lg border text-sm font-medium transition-colors ${
              statusFilter === status
                ? 'bg-primary text-white border-primary'
                : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'
            }`}
          >
            {status === 'ALL' ? 'Tous' : status}
          </button>
        ))}
      </div>

      {requests.length === 0 ? (
        <div className="bg-white rounded-xl border border-gray-200 p-8 text-center text-gray-600">
          Aucune demande de suppression pour ce filtre.
        </div>
      ) : (
        <div className="space-y-4">
          {requests.map((request) => {
            const fullName = `${request.user?.firstName || ''} ${request.user?.lastName || ''}`.trim() || 'Utilisateur';
            const isPending = request.status === 'PENDING';

            return (
              <div key={request.id} className="bg-white rounded-xl border border-gray-200 p-5 shadow-sm">
                <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      {request.status === 'PENDING' && <Clock3 size={16} className="text-amber-600" />}
                      {request.status === 'APPROVED' && <CheckCircle2 size={16} className="text-green-600" />}
                      {request.status === 'REJECTED' && <XCircle size={16} className="text-red-600" />}
                      <span className="text-sm font-semibold">{request.status}</span>
                    </div>

                    <h3 className="text-lg font-semibold">{fullName}</h3>
                    <p className="text-sm text-gray-600">{request.user?.email}</p>
                    <p className="text-xs text-gray-500">Demande le {new Date(request.requestedAt).toLocaleString('fr-FR')}</p>

                    {request.reason && (
                      <div className="mt-3 rounded-lg bg-gray-50 border border-gray-200 p-3">
                        <p className="text-xs uppercase text-gray-500 mb-1">Motif utilisateur</p>
                        <p className="text-sm text-gray-700">{request.reason}</p>
                      </div>
                    )}

                    {request.adminComment && (
                      <div className="mt-2 rounded-lg bg-blue-50 border border-blue-200 p-3">
                        <p className="text-xs uppercase text-blue-500 mb-1">Commentaire admin</p>
                        <p className="text-sm text-blue-800">{request.adminComment}</p>
                      </div>
                    )}
                  </div>

                  {isPending && (
                    <div className="flex gap-2">
                      <button
                        onClick={() => approveMutation.mutate(request.id)}
                        disabled={approveMutation.isPending || rejectMutation.isPending}
                        className="px-4 py-2 rounded-lg bg-green-600 text-white hover:bg-green-700 disabled:opacity-50"
                      >
                        Accepter
                      </button>
                      <button
                        onClick={() => rejectMutation.mutate(request.id)}
                        disabled={approveMutation.isPending || rejectMutation.isPending}
                        className="px-4 py-2 rounded-lg bg-red-600 text-white hover:bg-red-700 disabled:opacity-50"
                      >
                        Refuser
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
