'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { adminAPI, kycAPI } from '../../../../lib/api';
import { KycProfile, KycDocument } from '../../../../types';
import { formatDate } from '../../../../lib/utils/helpers';
import Link from 'next/link';
import { ArrowLeft, CheckCircle, Clock, XCircle, FileText, ChevronDown, ChevronUp, Loader2 } from 'lucide-react';
import { toast } from 'sonner';

const DOC_LABELS: Record<string, string> = {
  IDENTITY: "Pièce d'identité",
  ADDRESS: 'Justificatif de domicile',
  SELFIE: 'Selfie',
  OTHER: 'Autre',
};

function getStatusBadge(status: string) {
  switch (status) {
    case 'APPROVED':
      return (
        <span className="flex items-center gap-1 px-3 py-1 bg-green-100 text-green-800 rounded-full text-sm font-medium">
          <CheckCircle size={15} /> Approuvé
        </span>
      );
    case 'PENDING':
      return (
        <span className="flex items-center gap-1 px-3 py-1 bg-yellow-100 text-yellow-800 rounded-full text-sm font-medium">
          <Clock size={15} /> En attente
        </span>
      );
    case 'REJECTED':
      return (
        <span className="flex items-center gap-1 px-3 py-1 bg-red-100 text-red-800 rounded-full text-sm font-medium">
          <XCircle size={15} /> Rejeté
        </span>
      );
    default:
      return null;
  }
}

function KycCard({ kyc, onAction }: { kyc: KycProfile; onAction: () => void }) {
  const [expanded, setExpanded] = useState(false);
  const [rejectReason, setRejectReason] = useState('');
  const [showRejectInput, setShowRejectInput] = useState(false);

  const approveMutation = useMutation({
    mutationFn: () => kycAPI.approveKyc(kyc.userId),
    onSuccess: () => {
      toast.success('KYC approuvé');
      onAction();
    },
    onError: (error: Error) => toast.error(error.message || 'Erreur lors de la validation'),
  });

  const rejectMutation = useMutation({
    mutationFn: () => kycAPI.rejectKyc(kyc.userId, rejectReason),
    onSuccess: () => {
      toast.success('KYC rejeté');
      setShowRejectInput(false);
      setRejectReason('');
      onAction();
    },
    onError: (error: Error) => toast.error(error.message || 'Erreur lors du rejet'),
  });

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
      <div className="flex items-start justify-between p-5 gap-4">
        <div>
          <p className="font-semibold text-gray-900">
            {kyc.user ? `${kyc.user.firstName} ${kyc.user.lastName}` : `Utilisateur #${kyc.userId.slice(0, 8)}`}
          </p>
          {kyc.user && <p className="text-sm text-gray-500">{kyc.user.email}</p>}
          <p className="text-xs text-gray-400 mt-1">Soumis le {formatDate(kyc.createdAt)}</p>
          {kyc.validatedAt && <p className="text-xs text-gray-400">Validé le {formatDate(kyc.validatedAt)}</p>}
          {kyc.rejectionReason && <p className="text-xs text-red-600 mt-1">Motif de rejet : {kyc.rejectionReason}</p>}
        </div>

        <div className="flex flex-col items-end gap-3">
          {getStatusBadge(kyc.status)}
          <button
            onClick={() => setExpanded((v) => !v)}
            className="flex items-center gap-1 text-xs text-primary hover:underline"
          >
            {expanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
            {expanded ? 'Masquer' : `Voir documents (${kyc.documents?.length ?? 0})`}
          </button>
        </div>
      </div>

      {expanded && (
        <div className="border-t border-gray-100 p-5 bg-gray-50">
          <p className="text-sm font-medium text-gray-700 mb-3">Documents soumis</p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {(kyc.documents ?? []).map((doc: KycDocument) => (
              <div key={doc.id} className="bg-white border border-gray-200 rounded-lg overflow-hidden">
                {doc.mimeType.startsWith('image/') ? (
                  <a href={doc.url} target="_blank" rel="noopener noreferrer">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={doc.url} alt={doc.fileName} className="w-full h-32 object-cover hover:opacity-90 transition-opacity" />
                  </a>
                ) : (
                  <a
                    href={doc.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex flex-col items-center justify-center h-32 gap-2 text-gray-500 hover:text-primary transition-colors"
                  >
                    <FileText size={36} />
                    <span className="text-xs">Ouvrir document</span>
                  </a>
                )}
                <div className="p-2 border-t border-gray-100">
                  <p className="text-xs font-medium text-gray-700">{DOC_LABELS[doc.type] || doc.type}</p>
                  <p className="text-xs text-gray-400 truncate">{doc.fileName}</p>
                </div>
              </div>
            ))}
            {(!kyc.documents || kyc.documents.length === 0) && (
              <p className="text-sm text-gray-400 col-span-3">Aucun document disponible</p>
            )}
          </div>
        </div>
      )}

      {kyc.status === 'PENDING' && (
        <div className="border-t border-gray-100 p-4 bg-white flex flex-col gap-3">
          {!showRejectInput ? (
            <div className="flex gap-2">
              <button
                onClick={() => approveMutation.mutate()}
                disabled={approveMutation.isPending || rejectMutation.isPending}
                className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 text-sm font-medium disabled:opacity-50 transition-colors"
              >
                {approveMutation.isPending && <Loader2 size={14} className="animate-spin" />}
                <CheckCircle size={16} /> Approuver
              </button>
              <button
                onClick={() => setShowRejectInput(true)}
                disabled={approveMutation.isPending}
                className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 text-sm font-medium disabled:opacity-50 transition-colors"
              >
                <XCircle size={16} /> Rejeter
              </button>
            </div>
          ) : (
            <div className="space-y-2">
              <textarea
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                placeholder="Motif de rejet (optionnel)..."
                rows={2}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm resize-none focus:outline-none focus:ring-2 focus:ring-red-400"
              />
              <div className="flex gap-2">
                <button
                  onClick={() => rejectMutation.mutate()}
                  disabled={rejectMutation.isPending}
                  className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 text-sm font-medium disabled:opacity-50"
                >
                  {rejectMutation.isPending && <Loader2 size={14} className="animate-spin" />}
                  Confirmer le rejet
                </button>
                <button
                  onClick={() => {
                    setShowRejectInput(false);
                    setRejectReason('');
                  }}
                  className="px-4 py-2 border border-gray-300 rounded-lg text-sm hover:bg-gray-50"
                >
                  Annuler
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function KycManagement() {
  const queryClient = useQueryClient();
  const [filter, setFilter] = useState<'PENDING' | 'APPROVED' | 'REJECTED' | ''>('PENDING');

  const { data: kycProfiles = [], isLoading, error } = useQuery<KycProfile[]>({
    queryKey: ['admin-kyc', filter],
    queryFn: () => adminAPI.getKycProfiles(filter || undefined),
  });

  const refresh = () => queryClient.invalidateQueries({ queryKey: ['admin-kyc'] });

  return (
    <div>
      <div className="mb-6 flex items-center gap-4">
        <Link href="/admin" className="p-2 hover:bg-gray-100 rounded-lg">
          <ArrowLeft size={22} />
        </Link>
        <div>
          <h1 className="text-2xl font-bold">Gestion KYC</h1>
          <p className="text-gray-500 text-sm mt-0.5">Examinez et validez les vérifications d'identité</p>
        </div>
      </div>

      <div className="flex gap-2 mb-6 flex-wrap">
        {(['PENDING', 'APPROVED', 'REJECTED', ''] as const).map((status) => (
          <button
            key={status}
            onClick={() => setFilter(status)}
            className={`px-4 py-1.5 rounded-full text-sm font-medium border transition-colors ${
              filter === status
                ? 'bg-primary text-white border-primary'
                : 'bg-white text-gray-600 border-gray-300 hover:border-primary hover:text-primary'
            }`}
          >
            {status === '' ? 'Tous' : status === 'PENDING' ? 'En attente' : status === 'APPROVED' ? 'Approuvés' : 'Rejetés'}
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="flex justify-center py-20">
          <Loader2 size={32} className="animate-spin text-primary" />
        </div>
      ) : error ? (
        <div className="bg-red-50 border border-red-200 rounded-xl p-6 text-center text-red-600">
          Erreur lors du chargement des KYC.
        </div>
      ) : kycProfiles.length === 0 ? (
        <div className="bg-white p-12 rounded-xl shadow-sm text-center">
          <Clock size={48} className="mx-auto text-gray-300 mb-4" />
          <h3 className="text-lg font-semibold mb-1">Aucune vérification trouvée</h3>
          <p className="text-gray-500 text-sm">Aucun résultat pour ce filtre.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {kycProfiles.map((kyc) => (
            <KycCard key={kyc.id} kyc={kyc} onAction={refresh} />
          ))}
        </div>
      )}
    </div>
  );
}


