import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@services/api';
import { DataTable } from '@components/DataTable';
import { Button } from '@components/Button';
import { Badge } from '@components/Badge';
import { Modal } from '@components/Modal';
import { ConfirmDialog } from '@components/ConfirmDialog';
import { Card } from '@components/Card';
import { formatCurrency, getErrorMessage } from '@utils/helpers';
import { Lock, Unlock } from 'lucide-react';

export const WalletsPage = () => {
  const [selectedWallet, setSelectedWallet] = useState<any>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [confirmAction, setConfirmAction] = useState<'freeze' | 'unfreeze' | null>(null);
  const queryClient = useQueryClient();

  const { data: walletsList, isLoading, isError, error } = useQuery({
    queryKey: ['wallets'],
    queryFn: () => api.getWallets(1, 20),
  });

  const freezeMutation = useMutation({
    mutationFn: (walletId: string) => api.freezeWallet(walletId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['wallets'] });
      setIsModalOpen(false);
      setSelectedWallet(null);
      setConfirmAction(null);
    },
    onError: (error: any) => {
      alert(error?.response?.data?.error || error?.message || 'Failed to freeze wallet');
    },
  });

  const unfreezeMutation = useMutation({
    mutationFn: (walletId: string) => api.unfreezeWallet(walletId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['wallets'] });
      setIsModalOpen(false);
      setSelectedWallet(null);
      setConfirmAction(null);
    },
    onError: (error: any) => {
      alert(error?.response?.data?.error || error?.message || 'Failed to unfreeze wallet');
    },
  });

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
      header: 'Balance',
      accessor: (row: any) => formatCurrency(Number(row.balance || 0)),
    },
    {
      header: 'Pending',
      accessor: (row: any) => formatCurrency(Number(row.pendingBalance || 0)),
    },
    {
      header: 'Status',
      cell: (value: boolean) => (
        <Badge status={value ? 'suspended' : 'active'}>
          {value ? 'Frozen' : 'Active'}
        </Badge>
      ),
      accessor: 'isFrozen',
    },
    {
      header: 'Actions',
      accessor: 'id',
      cell: (_value: any, row: any) => (
        <button
          className="action-link"
          onClick={() => {
            setSelectedWallet(row);
            setIsModalOpen(true);
          }}
        >
          {row.isFrozen ? <Unlock size={16} /> : <Lock size={16} />}
          {row.isFrozen ? 'Unfreeze' : 'Freeze'}
        </button>
      ),
    },
  ];

  return (
    <div className="page">
      <h1 className="page-title">Wallets Management</h1>
      <p className="page-subtitle">Monitor and manage user wallets.</p>

      <Card>
        {isError && (
          <div className="alert-banner alert-banner--error">
            {getErrorMessage(error as any, 'Failed to load wallets')}
          </div>
        )}
        <DataTable
          columns={columns}
          data={walletsList?.data || []}
          keyExtractor={(row, idx) => row.id || idx}
          isLoading={isLoading}
        />
      </Card>

      <Modal
        isOpen={isModalOpen}
        title="Wallet Management"
        onClose={() => {
          setIsModalOpen(false);
          setSelectedWallet(null);
        }}
        size="sm"
      >
        {selectedWallet && (
          <div className="wallet-modal">
            <div className="modal-section">
              <h3>{selectedWallet.user?.firstName} {selectedWallet.user?.lastName}</h3>
              <p><strong>Email:</strong> {selectedWallet.user?.email}</p>
              <p><strong>Balance:</strong> {formatCurrency(Number(selectedWallet.balance || 0))}</p>
              <p><strong>Pending Balance:</strong> {formatCurrency(Number(selectedWallet.pendingBalance || 0))}</p>
              <p><strong>Status:</strong> <Badge status={selectedWallet.isFrozen ? 'suspended' : 'active'}>{selectedWallet.isFrozen ? 'Frozen' : 'Active'}</Badge></p>
              {selectedWallet.isFrozen && (
                <p style={{ color: '#b45309' }}>
                  Frozen wallets block investments and withdrawals until reactivated.
                </p>
              )}
            </div>

            <div className="modal-actions">
              {selectedWallet.isFrozen ? (
                <Button
                  variant="success"
                  onClick={() => setConfirmAction('unfreeze')}
                  loading={unfreezeMutation.isPending}
                >
                  Unfreeze Wallet
                </Button>
              ) : (
                <Button
                  variant="warning"
                  onClick={() => setConfirmAction('freeze')}
                  loading={freezeMutation.isPending}
                >
                  Freeze Wallet
                </Button>
              )}
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        isOpen={confirmAction === 'freeze'}
        title="Freeze Wallet"
        description="This will block investments and withdrawals for this user."
        confirmLabel="Freeze"
        confirmVariant="warning"
        onConfirm={() => selectedWallet && freezeMutation.mutate(selectedWallet.id)}
        onCancel={() => setConfirmAction(null)}
        loading={freezeMutation.isPending}
      />

      <ConfirmDialog
        isOpen={confirmAction === 'unfreeze'}
        title="Unfreeze Wallet"
        description="This will restore wallet operations for the user."
        confirmLabel="Unfreeze"
        confirmVariant="success"
        onConfirm={() => selectedWallet && unfreezeMutation.mutate(selectedWallet.id)}
        onCancel={() => setConfirmAction(null)}
        loading={unfreezeMutation.isPending}
      />
    </div>
  );
};
