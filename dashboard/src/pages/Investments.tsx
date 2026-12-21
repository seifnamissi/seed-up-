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
      alert(error?.response?.data?.error || error?.message || 'Echec de confirmation de l\'investissement');
    },
  });

  const columns = [
    {
      header: 'Investisseur',
      accessor: (row: any) => `${row.investor?.firstName} ${row.investor?.lastName}`,
    },
    {
      header: 'Projet',
      accessor: (row: any) => row.project?.title,
    },
    {
      header: 'Montant',
      accessor: (row: any) => formatCurrency(row.amount),
    },
    {
      header: 'Statut',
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
          <Eye size={16} /> Voir
        </button>
      ),
    },
  ];

  return (
    <div className="page">
      <h1 className="page-title">Investissements</h1>
      <p className="page-subtitle">Suivre l'ensemble des investissements de la plateforme.</p>

      <Card>
        {isError && (
          <div className="alert-banner alert-banner--error">
            {getErrorMessage(error as any, 'Echec du chargement des investissements')}
          </div>
        )}
        <div className="filter-group">
          <select
            className="select-input"
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
          >
            <option value="">Tous les statuts</option>
            <option value="PENDING">En attente</option>
            <option value="ACTIVE">Actif</option>
            <option value="REPAID">Rembourse</option>
            <option value="LATE">En retard</option>
            <option value="DEFAULTED">En defaut</option>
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
        title="Details de l'investissement"
        onClose={() => {
          setIsModalOpen(false);
          setSelectedInvestment(null);
        }}
        size="md"
      >
        {selectedInvestment && (
          <div className="investment-modal">
            <div className="modal-section">
              <h3>Informations d'investissement</h3>
              <p><strong>Investisseur:</strong> {selectedInvestment.investor?.firstName} {selectedInvestment.investor?.lastName}</p>
              <p><strong>Email:</strong> {selectedInvestment.investor?.email}</p>
            </div>

            <div className="modal-section">
              <h3>Details du projet</h3>
              <p><strong>Projet:</strong> {selectedInvestment.project?.title}</p>
              <p><strong>Categorie:</strong> {selectedInvestment.project?.category}</p>
            </div>

            <div className="modal-section">
              <h3>Resume investissement</h3>
              <p><strong>Montant:</strong> {formatCurrency(selectedInvestment.amount)}</p>
              <p><strong>Statut:</strong> <Badge status={selectedInvestment.status}>{selectedInvestment.status}</Badge></p>
              <p><strong>Date:</strong> {formatDate(selectedInvestment.createdAt)}</p>
              <p><strong>Intention de paiement:</strong> <code style={{ fontSize: '12px', color: '#666' }}>{selectedInvestment.paymentIntentId}</code></p>
            </div>

            {selectedInvestment.status === 'PENDING' && (
              <div className="modal-actions">
                <Button
                  variant="success"
                  onClick={() => setIsConfirmOpen(true)}
                  loading={confirmMutation.isPending}
                >
                  Confirmer l'investissement
                </Button>
              </div>
            )}
          </div>
        )}
      </Modal>

      <ConfirmDialog
        isOpen={isConfirmOpen}
        title="Confirmer l'investissement"
        description="Cette action passera l'investissement en ACTIF et mettra a jour les totaux de financement du projet."
        confirmLabel="Confirmer"
        confirmVariant="success"
        onConfirm={() => selectedInvestment && confirmMutation.mutate(selectedInvestment.id)}
        onCancel={() => setIsConfirmOpen(false)}
        loading={confirmMutation.isPending}
      />
    </div>
  );
};
