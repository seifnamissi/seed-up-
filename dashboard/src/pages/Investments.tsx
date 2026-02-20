import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@services/api';
import { DataTable } from '@components/DataTable';
import { Badge } from '@components/Badge';
import { Modal } from '@components/Modal';
import { Card } from '@components/Card';
import { ConfirmDialog } from '@components/ConfirmDialog';
import { formatDate, formatCurrency, getErrorMessage } from '@utils/helpers';
import { Button } from '@components/Button';
import { Eye } from 'lucide-react';

export const InvestmentsPage = () => {
  const [selectedInvestment, setSelectedInvestment] = useState<any>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [filterStatus, setFilterStatus] = useState('');
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const queryClient = useQueryClient();

  const { data: investmentsList, isLoading, isError, error } = useQuery({
    queryKey: ['investments', filterStatus],
    queryFn: () => api.getInvestments(filterStatus || undefined, 1, 20),
  });

  const confirmMutation = useMutation({
    mutationFn: (investmentId: string) => api.confirmInvestment(investmentId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['investments'] });
      setIsModalOpen(false);
      setSelectedInvestment(null);
      setIsConfirmOpen(false);
    },
    onError: (error: any) => {
      alert(error?.response?.data?.error || error?.message || 'Failed to confirm investment');
    },
  });

  const columns = [
    {
      header: 'Investor',
      accessor: (row: any) => `${row.investor?.firstName} ${row.investor?.lastName}`,
    },
    {
      header: 'Project',
      accessor: (row: any) => row.project?.title,
    },
    {
      header: 'Amount',
      accessor: (row: any) => formatCurrency(row.amount),
    },
    {
      header: 'Status',
      cell: (value: string) => <Badge status={value}>{value}</Badge>,
      accessor: 'status',
    },
    {
      header: 'Date',
      accessor: (row: any) => formatDate(row.createdAt),
    },
    {
      header: 'Actions',
      accessor: 'id',
      cell: (_value: any, row: any) => (
        <button
          className="action-link"
          onClick={() => {
            setSelectedInvestment(row);
            setIsModalOpen(true);
          }}
        >
          <Eye size={16} /> View
        </button>
      ),
    },
  ];

  return (
    <div className="page">
      <h1 className="page-title">Investments</h1>
      <p className="page-subtitle">Monitor all platform investments.</p>

      <Card>
        {isError && (
          <div className="alert-banner alert-banner--error">
            {getErrorMessage(error as any, 'Failed to load investments')}
          </div>
        )}
        <div className="filter-group">
          <select
            className="select-input"
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
          >
            <option value="">All Statuses</option>
            <option value="PENDING">Pending</option>
            <option value="ACTIVE">Active</option>
            <option value="REPAID">Repaid</option>
            <option value="LATE">Late</option>
            <option value="DEFAULTED">Defaulted</option>
          </select>
        </div>

        <DataTable
          columns={columns}
          data={investmentsList?.data || []}
          keyExtractor={(row, idx) => row.id || idx}
          isLoading={isLoading}
        />
      </Card>

      <Modal
        isOpen={isModalOpen}
        title="Investment Details"
        onClose={() => {
          setIsModalOpen(false);
          setSelectedInvestment(null);
        }}
        size="md"
      >
        {selectedInvestment && (
          <div className="investment-modal">
            <div className="modal-section">
              <h3>Investment Information</h3>
              <p><strong>Investor:</strong> {selectedInvestment.investor?.firstName} {selectedInvestment.investor?.lastName}</p>
              <p><strong>Email:</strong> {selectedInvestment.investor?.email}</p>
            </div>

            <div className="modal-section">
              <h3>Project Details</h3>
              <p><strong>Project:</strong> {selectedInvestment.project?.title}</p>
              <p><strong>Category:</strong> {selectedInvestment.project?.category}</p>
            </div>

            <div className="modal-section">
              <h3>Investment Details</h3>
              <p><strong>Amount:</strong> {formatCurrency(selectedInvestment.amount)}</p>
              <p><strong>Status:</strong> <Badge status={selectedInvestment.status}>{selectedInvestment.status}</Badge></p>
              <p><strong>Date:</strong> {formatDate(selectedInvestment.createdAt)}</p>
              <p><strong>Payment Intent:</strong> <code style={{ fontSize: '12px', color: '#666' }}>{selectedInvestment.paymentIntentId}</code></p>
            </div>

            {selectedInvestment.status === 'PENDING' && (
              <div className="modal-actions">
                <Button
                  variant="success"
                  onClick={() => setIsConfirmOpen(true)}
                  loading={confirmMutation.isPending}
                >
                  Confirm Investment
                </Button>
              </div>
            )}
          </div>
        )}
      </Modal>

      <ConfirmDialog
        isOpen={isConfirmOpen}
        title="Confirm Investment"
        description="This will mark the investment as ACTIVE and update project funding totals."
        confirmLabel="Confirm"
        confirmVariant="success"
        onConfirm={() => selectedInvestment && confirmMutation.mutate(selectedInvestment.id)}
        onCancel={() => setIsConfirmOpen(false)}
        loading={confirmMutation.isPending}
      />
    </div>
  );
};
