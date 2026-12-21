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

export const UsersManagementPage = () => {
  const [selectedUser, setSelectedUser] = useState<any>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [confirmAction, setConfirmAction] = useState<'suspend' | 'activate' | null>(null);
  const [financialError, setFinancialError] = useState('');
  const [financialForm, setFinancialForm] = useState({
    balance: '',
    pendingBalance: '',
    currency: 'TND',
    isFrozen: false,
  });
  const queryClient = useQueryClient();

  const { data: usersList, isLoading, isError, error } = useQuery({
    queryKey: ['users'],
    queryFn: () => api.getUsers(1, 20),
  });

  const { data: walletsList } = useQuery({
    queryKey: ['wallets', 'user-status'],
    queryFn: () => api.getWallets(1, 200),
    retry: false,
  });

  const walletMap = new Map<string, any>(
    (walletsList?.data || []).map((wallet: any) => [wallet.userId, wallet] as [string, any])
  );

  const suspendMutation = useMutation({
    mutationFn: (userId: string) => api.suspendUser(userId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
      setIsModalOpen(false);
      setSelectedUser(null);
      setConfirmAction(null);
    },
    onError: (error: any) => {
      alert(error?.response?.data?.error || error?.message || 'Failed to suspend user');
    },
  });

  const activateMutation = useMutation({
    mutationFn: (userId: string) => api.activateUser(userId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
      setIsModalOpen(false);
      setSelectedUser(null);
      setConfirmAction(null);
    },
    onError: (error: any) => {
      alert(error?.response?.data?.error || error?.message || 'Failed to activate user');
    },
  });

  const updateFinancialsMutation = useMutation({
    mutationFn: (payload: { id: string; balance: number; pendingBalance: number; currency: string; isFrozen: boolean }) =>
      api.updateUserFinancials(payload.id, {
        balance: payload.balance,
        pendingBalance: payload.pendingBalance,
        currency: payload.currency,
        isFrozen: payload.isFrozen,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['wallets'] });
      queryClient.invalidateQueries({ queryKey: ['users'] });
      setFinancialError('');
    },
    onError: (error: any) => {
      setFinancialError(error?.response?.data?.error || error?.message || 'Failed to update user financials');
    },
  });

  const openUserModal = (user: any) => {
    const wallet = walletMap.get(user.id);
    setSelectedUser(user);
    setFinancialForm({
      balance: String(wallet?.balance ?? 0),
      pendingBalance: String(wallet?.pendingBalance ?? 0),
      currency: wallet?.currency || 'TND',
      isFrozen: Boolean(wallet?.isFrozen),
    });
    setFinancialError('');
    setIsModalOpen(true);
  };

  const handleSaveFinancials = () => {
    if (!selectedUser) return;

    const balance = Number(financialForm.balance);
    const pendingBalance = Number(financialForm.pendingBalance);
    if (!Number.isFinite(balance) || balance < 0) {
      setFinancialError('Balance invalide');
      return;
    }
    if (!Number.isFinite(pendingBalance) || pendingBalance < 0) {
      setFinancialError('Pending balance invalide');
      return;
    }

    updateFinancialsMutation.mutate({
      id: selectedUser.id,
      balance,
      pendingBalance,
      currency: (financialForm.currency || 'TND').toUpperCase(),
      isFrozen: financialForm.isFrozen,
    });
  };

  const columns = [
    {
      header: 'Name',
      accessor: (row: any) => `${row.firstName} ${row.lastName}`,
    },
    {
      header: 'Email',
      accessor: 'email',
    },
    {
      header: 'Phone',
      accessor: 'phone',
    },
    {
      header: 'Roles',
      accessor: 'roles',
      cell: (_value: any, row: any) => (
        <div style={{ display: 'flex', gap: '5px', flexWrap: 'wrap' }}>
          {row.roles?.map((role: string) => (
            <Badge key={role} status="active">{role}</Badge>
          ))}
        </div>
      ),
    },
    {
      header: 'Account Status',
      cell: (value: string) => <Badge status={value}>{value}</Badge>,
      accessor: 'accountStatus',
    },
    {
      header: 'Wallet',
      accessor: 'id',
      cell: (_value: any, row: any) => {
        const wallet = walletMap.get(row.id);
        if (!wallet) return <Badge status="draft">Unknown</Badge>;
        return wallet.isFrozen ? <Badge status="suspended">Frozen</Badge> : <Badge status="active">Active</Badge>;
      },
    },
    {
      header: 'Actions',
      accessor: 'id',
      cell: (_value: any, row: any) => (
        <button
          className="action-link"
          onClick={() => openUserModal(row)}
        >
          <Eye size={16} /> Manage
        </button>
      ),
    },
  ];

  return (
    <div className="page">
      <h1 className="page-title">Users Management</h1>
      <p className="page-subtitle">Manage platform users and their accounts.</p>

      <Card>
        {isError && (
          <div className="alert-banner alert-banner--error">
            {getErrorMessage(error as any, 'Failed to load users')}
          </div>
        )}
        <DataTable
          columns={columns}
          data={usersList?.data || []}
          keyExtractor={(row, idx) => row.id || idx}
          isLoading={isLoading}
        />
      </Card>

      <Modal
        isOpen={isModalOpen}
        title="User Management"
        onClose={() => {
          setIsModalOpen(false);
          setSelectedUser(null);
        }}
        size="md"
      >
        {selectedUser && (
          <div className="user-modal">
            <div className="modal-section">
              <h3>{selectedUser.firstName} {selectedUser.lastName}</h3>
              <p><strong>Email:</strong> {selectedUser.email}</p>
              <p><strong>Phone:</strong> {selectedUser.phone || 'N/A'}</p>
            </div>

            <div className="modal-section">
              <h3>Account Information</h3>
              <p><strong>Status:</strong> <Badge status={selectedUser.accountStatus}>{selectedUser.accountStatus}</Badge></p>
              <p><strong>KYC Status:</strong> <Badge status={selectedUser.kycStatus}>{selectedUser.kycStatus}</Badge></p>
              <p><strong>Roles:</strong> {selectedUser.roles?.join(', ')}</p>
              <p><strong>Joined:</strong> {formatDate(selectedUser.createdAt)}</p>
            </div>

            <div className="modal-section">
              <h3>Financial Management</h3>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div>
                  <label style={{ fontSize: '13px', fontWeight: 600 }}>Balance</label>
                  <input
                    className="form-input"
                    type="number"
                    min="0"
                    step="0.01"
                    value={financialForm.balance}
                    onChange={(e) => setFinancialForm((prev) => ({ ...prev, balance: e.target.value }))}
                  />
                </div>
                <div>
                  <label style={{ fontSize: '13px', fontWeight: 600 }}>Pending Balance</label>
                  <input
                    className="form-input"
                    type="number"
                    min="0"
                    step="0.01"
                    value={financialForm.pendingBalance}
                    onChange={(e) => setFinancialForm((prev) => ({ ...prev, pendingBalance: e.target.value }))}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginTop: '10px' }}>
                <div>
                  <label style={{ fontSize: '13px', fontWeight: 600 }}>Currency</label>
                  <input
                    className="form-input"
                    type="text"
                    maxLength={3}
                    value={financialForm.currency}
                    onChange={(e) => setFinancialForm((prev) => ({ ...prev, currency: e.target.value.toUpperCase() }))}
                  />
                </div>
                <div style={{ display: 'flex', alignItems: 'end' }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', fontWeight: 600 }}>
                    <input
                      type="checkbox"
                      checked={financialForm.isFrozen}
                      onChange={(e) => setFinancialForm((prev) => ({ ...prev, isFrozen: e.target.checked }))}
                    />
                    Wallet frozen
                  </label>
                </div>
              </div>

              {financialError && (
                <div className="alert-banner alert-banner--error" style={{ marginTop: '10px', marginBottom: 0 }}>
                  {financialError}
                </div>
              )}

              <div style={{ marginTop: '12px' }}>
                <Button
                  variant="primary"
                  onClick={handleSaveFinancials}
                  loading={updateFinancialsMutation.isPending}
                >
                  Save financial changes
                </Button>
              </div>
            </div>

            <div className="modal-actions">
              {selectedUser.accountStatus === 'ACTIVE' ? (
                <Button
                  variant="danger"
                  onClick={() => setConfirmAction('suspend')}
                  loading={suspendMutation.isPending}
                >
                  Suspend User
                </Button>
              ) : (
                <Button
                  variant="success"
                  onClick={() => setConfirmAction('activate')}
                  loading={activateMutation.isPending}
                >
                  Activate User
                </Button>
              )}
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        isOpen={confirmAction === 'suspend'}
        title="Suspend User"
        description="This will suspend the user account and restrict access."
        confirmLabel="Suspend"
        confirmVariant="danger"
        onConfirm={() => selectedUser && suspendMutation.mutate(selectedUser.id)}
        onCancel={() => setConfirmAction(null)}
        loading={suspendMutation.isPending}
      />

      <ConfirmDialog
        isOpen={confirmAction === 'activate'}
        title="Activate User"
        description="This will reactivate the user account."
        confirmLabel="Activate"
        confirmVariant="success"
        onConfirm={() => selectedUser && activateMutation.mutate(selectedUser.id)}
        onCancel={() => setConfirmAction(null)}
        loading={activateMutation.isPending}
      />
    </div>
  );
};
