import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@services/api';
import { DataTable } from '@components/DataTable';
import { Button } from '@components/Button';
import { Badge } from '@components/Badge';
import { Modal } from '@components/Modal';
import { ConfirmDialog } from '@components/ConfirmDialog';
import { Card } from '@components/Card';
import { formatDate, getErrorMessage } from '@utils/helpers';
import { Eye } from 'lucide-react';

export const KycManagementPage = () => {
  const [selectedKyc, setSelectedKyc] = useState<any>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [rejectionReason, setRejectionReason] = useState('');
  const [isApproveConfirmOpen, setIsApproveConfirmOpen] = useState(false);
  const [isRejectConfirmOpen, setIsRejectConfirmOpen] = useState(false);
  const queryClient = useQueryClient();

  const { data: kycList, isLoading, isError, error } = useQuery({
    queryKey: ['pending-kyc'],
    queryFn: () => api.getPendingKyc(1, 20),
  });

  const approveMutation = useMutation({
    mutationFn: (userId: string) => api.approveKyc(userId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['pending-kyc'] });
      setIsModalOpen(false);
      setSelectedKyc(null);
      setIsApproveConfirmOpen(false);
    },
    onError: (error: any) => {
      alert(error?.response?.data?.error || error?.message || 'Echec de validation KYC');
    },
  });

  const rejectMutation = useMutation({
    mutationFn: (userId: string) => api.rejectKyc(userId, rejectionReason),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['pending-kyc'] });
      setIsModalOpen(false);
      setSelectedKyc(null);
      setRejectionReason('');
      setIsRejectConfirmOpen(false);
    },
    onError: (error: any) => {
      alert(error?.response?.data?.error || error?.message || 'Echec de rejet KYC');
    },
  });

  const handleApprove = async (userId: string) => {
    approveMutation.mutate(userId);
  };

  const handleReject = async () => {
    if (!rejectionReason.trim()) {
      alert('Veuillez saisir un motif de rejet');
      return;
    }
    rejectMutation.mutate(selectedKyc.userId);
  };

  const columns = [
    {
      header: 'Utilisateur',
      accessor: (row: any) => `${row.user?.firstName} ${row.user?.lastName}`,
    },
    {
      header: 'Email',
      accessor: (row: any) => row.user?.email,
    },
    {
      header: 'Statut',
      cell: (value: string) => <Badge status={value}>{value}</Badge>,
      accessor: 'status',
    },
    {
      header: 'Soumis le',
      accessor: (row: any) => formatDate(row.createdAt),
    },
    {
      header: 'Actions',
      accessor: 'id',
      cell: (_value: any, row: any) => (
        <button
          className="action-link"
          onClick={() => {
            setSelectedKyc(row);
            setIsModalOpen(true);
          }}
        >
          <Eye size={16} /> Examiner
        </button>
      ),
    },
  ];

  return (
    <div className="page">
      <h1 className="page-title">Gestion KYC</h1>
      <p className="page-subtitle">Examiner et approuver les dossiers KYC des utilisateurs.</p>

      <Card>
        {isError && (
          <div className="alert-banner alert-banner--error">
            {(error as any)?.response?.status === 404
              ? 'Back-end manquant: GET /admin/kyc (liste en attente)'
              : getErrorMessage(error as any, 'Echec du chargement des demandes KYC')}
          </div>
        )}
        <DataTable
          columns={columns}
          data={kycList?.data || []}
          keyExtractor={(row, idx) => row.id || idx}
          isLoading={isLoading}
        />
      </Card>

      <Modal
        isOpen={isModalOpen}
        title="Examiner la demande KYC"
        onClose={() => {
          setIsModalOpen(false);
          setSelectedKyc(null);
          setRejectionReason('');
        }}
        size="md"
      >
        {selectedKyc && (
          <div className="kyc-modal">
            <div className="modal-section">
              <h3>Informations utilisateur</h3>
              <p><strong>Nom:</strong> {selectedKyc.user?.firstName} {selectedKyc.user?.lastName}</p>
              <p><strong>Email:</strong> {selectedKyc.user?.email}</p>
              <p><strong>Telephone:</strong> {selectedKyc.user?.phone || 'N/A'}</p>
              <p><strong>Soumis le:</strong> {formatDate(selectedKyc.createdAt)}</p>
            </div>

            <div className="modal-section">
              <h3>Documents KYC</h3>
              {selectedKyc.documents?.length ? (
                <div>
                  {selectedKyc.documents.map((doc: any) => (
                    <div key={doc.id} style={{ marginBottom: '8px' }}>
                      <a href={doc.url} target="_blank" rel="noopener noreferrer" className="document-link">
                        {doc.type} - {doc.fileName}
                      </a>
                    </div>
                  ))}
                </div>
              ) : (
                <p>Aucun document disponible.</p>
              )}
            </div>

            <div className="modal-section">
              <h3>Decision</h3>
              <div style={{ marginBottom: '15px' }}>
                <label>Motif du rejet (si applicable)</label>
                <textarea
                  value={rejectionReason}
                  onChange={(e) => setRejectionReason(e.target.value)}
                  placeholder="Saisissez le motif de rejet..."
                  rows={3}
                  className="filter-input"
                  style={{ width: '100%', minWidth: 'unset' }}
                />
              </div>

              <div className="modal-actions">
                <Button
                  variant="success"
                  onClick={() => setIsApproveConfirmOpen(true)}
                  loading={approveMutation.isPending}
                >
                  Approuver KYC
                </Button>
                <Button
                  variant="danger"
                  onClick={() => {
                    if (!rejectionReason.trim()) {
                      alert('Veuillez saisir un motif de rejet');
                      return;
                    }
                    setIsRejectConfirmOpen(true);
                  }}
                  loading={rejectMutation.isPending}
                >
                  Rejeter KYC
                </Button>
              </div>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        isOpen={isApproveConfirmOpen}
        title="Approuver KYC"
        description="Cette action va approuver le statut KYC de l'utilisateur."
        confirmLabel="Approuver"
        confirmVariant="success"
        onConfirm={() => {
          setIsApproveConfirmOpen(false);
          handleApprove(selectedKyc.userId);
        }}
        onCancel={() => setIsApproveConfirmOpen(false)}
        loading={approveMutation.isPending}
      />

      <ConfirmDialog
        isOpen={isRejectConfirmOpen}
        title="Rejeter KYC"
        description="Cette action va rejeter le KYC et enregistrer le motif."
        confirmLabel="Rejeter"
        confirmVariant="danger"
        onConfirm={() => {
          setIsRejectConfirmOpen(false);
          handleReject();
        }}
        onCancel={() => setIsRejectConfirmOpen(false)}
        loading={rejectMutation.isPending}
      />
    </div>
  );
};
