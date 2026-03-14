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
      alert(error?.response?.data?.error || error?.message || 'Failed to approve KYC');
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
      alert(error?.response?.data?.error || error?.message || 'Failed to reject KYC');
    },
  });

  const handleApprove = async (userId: string) => {
    approveMutation.mutate(userId);
  };

  const handleReject = async () => {
    if (!rejectionReason.trim()) {
      alert('Please provide a rejection reason');
      return;
    }
    rejectMutation.mutate(selectedKyc.userId);
  };

  const columns = [
    {
      header: 'User',
      accessor: (row: any) => `${row.user?.firstName} ${row.user?.lastName}`,
    },
    {
      header: 'Email',
      accessor: (row: any) => row.user?.email,
    },
    {
      header: 'Status',
      cell: (value: string) => <Badge status={value}>{value}</Badge>,
      accessor: 'status',
    },
    {
      header: 'Submitted',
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
          <Eye size={16} /> Review
        </button>
      ),
    },
  ];

  return (
    <div className="page">
      <h1 className="page-title">KYC Management</h1>
      <p className="page-subtitle">Review and approve user KYC documents.</p>

      <Card>
        {isError && (
          <div className="alert-banner alert-banner--error">
            {(error as any)?.response?.status === 404
              ? 'Backend Missing: GET /admin/kyc (pending list)'
              : getErrorMessage(error as any, 'Failed to load KYC requests')}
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
        title="Review KYC Application"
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
              <h3>User Information</h3>
              <p><strong>Name:</strong> {selectedKyc.user?.firstName} {selectedKyc.user?.lastName}</p>
              <p><strong>Email:</strong> {selectedKyc.user?.email}</p>
              <p><strong>Phone:</strong> {selectedKyc.user?.phone || 'N/A'}</p>
              <p><strong>Submitted:</strong> {formatDate(selectedKyc.createdAt)}</p>
            </div>

            <div className="modal-section">
              <h3>KYC Documents</h3>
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
                <p>No documents available.</p>
              )}
            </div>

            <div className="modal-section">
              <h3>Decision</h3>
              <div style={{ marginBottom: '15px' }}>
                <label>Rejection Reason (if applicable)</label>
                <textarea
                  value={rejectionReason}
                  onChange={(e) => setRejectionReason(e.target.value)}
                  placeholder="Enter reason for rejection..."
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
                  Approve KYC
                </Button>
                <Button
                  variant="danger"
                  onClick={() => {
                    if (!rejectionReason.trim()) {
                      alert('Please provide a rejection reason');
                      return;
                    }
                    setIsRejectConfirmOpen(true);
                  }}
                  loading={rejectMutation.isPending}
                >
                  Reject KYC
                </Button>
              </div>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        isOpen={isApproveConfirmOpen}
        title="Approve KYC"
        description="This will approve the user's KYC status."
        confirmLabel="Approve"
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
        title="Reject KYC"
        description="This will reject the user's KYC and record the reason."
        confirmLabel="Reject"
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
