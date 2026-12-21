import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@services/api';
import { DataTable } from '@components/DataTable';
import { Button } from '@components/Button';
import { Badge } from '@components/Badge';
import { Modal } from '@components/Modal';
import { Card } from '@components/Card';
import { ConfirmDialog } from '@components/ConfirmDialog';
import { formatDate, getErrorMessage } from '@utils/helpers';
import { Eye, Trash2, Plus, Send } from 'lucide-react';

interface Notification {
  id: string;
  title: string;
  message: string;
  type: 'IN_APP' | 'EMAIL' | 'PUSH';
  status: 'SENT';
  scheduledFor?: string;
  sentAt?: string;
  recipientEmails: string[];
  createdAt: string;
}

interface DeliveryResult {
  createdCount?: number;
  recipients?: string[];
  recipientType?: string;
}

export const NotificationsManagementPage = () => {
  const [selectedNotification, setSelectedNotification] = useState<Notification | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [filterStatus, setFilterStatus] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [confirmSendOpen, setConfirmSendOpen] = useState(false);
  const [lastDelivery, setLastDelivery] = useState<DeliveryResult | null>(null);
  const queryClient = useQueryClient();

  // Form state for creating notifications
  const [formData, setFormData] = useState({
    title: '',
    message: '',
    type: 'EMAIL' as 'IN_APP' | 'EMAIL' | 'PUSH',
    recipientMode: 'emails' as 'emails' | 'audience',
    recipientType: 'all' as 'all' | 'investors' | 'porteurs' | 'pending_kyc' | 'active',
    recipientEmails: '',
  });

  const selectedEmails = formData.recipientEmails
    .split(',')
    .map((email) => email.trim())
    .filter((email) => email.length > 0);

  const { data: usersResponse } = useQuery({
    queryKey: ['notification-recipient-users'],
    queryFn: () => api.getUsers(1, 500),
  });

  const availableUsers = Array.isArray(usersResponse?.data) ? usersResponse.data : [];

  const toggleRecipientEmail = (email: string) => {
    const normalized = email.trim().toLowerCase();
    const currentSet = new Set(selectedEmails.map((e) => e.toLowerCase()));

    if (currentSet.has(normalized)) {
      const next = selectedEmails.filter((e) => e.toLowerCase() !== normalized);
      setFormData({ ...formData, recipientEmails: next.join(', ') });
      return;
    }

    const next = [...selectedEmails, email.trim()];
    setFormData({ ...formData, recipientEmails: next.join(', ') });
  };

  // Mock data - replace with actual API calls
  const { data: notificationsList, isLoading, isError, error } = useQuery({
    queryKey: ['notifications', filterStatus],
    queryFn: async () => {
      const response = await api.getNotifications(1, 50);
      const items = response.data || [];

      const mapped: Notification[] = items.map((n: any) => ({
        ...n,
        status: 'SENT',
        recipientEmails: n.user?.email ? [n.user.email] : [],
      }));

      const filtered = filterStatus
        ? mapped.filter((n) => n.status === filterStatus)
        : mapped;

      return { data: filtered };
    },
  });

  const createMutation = useMutation({
    mutationFn: async (data: any) => {
      return api.createNotification(data);
    },
    onSuccess: (response: any) => {
      setLastDelivery(response?.data || null);
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
      setIsCreateModalOpen(false);
      resetForm();
    },
    onError: (error: any) => {
      const errorMsg = error?.response?.data?.error || error?.message || 'Failed to create notification';
      alert(errorMsg);
      console.error('Create notification error:', error);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (notificationId: string) => {
      return api.deleteNotification(notificationId);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
      setIsModalOpen(false);
      setSelectedNotification(null);
      setConfirmDeleteId(null);
    },
    onError: (error: any) => {
      alert(error?.response?.data?.error || error?.message || 'Failed to delete notification');
    },
  });

  const resetForm = () => {
    setFormData({
      title: '',
      message: '',
      type: 'EMAIL',
      recipientMode: 'emails',
      recipientType: 'all',
      recipientEmails: '',
    });
  };

  const submitNotification = () => {
    const emailList = formData.recipientEmails
      .split(',')
      .map((email) => email.trim())
      .filter((email) => email);

    if (formData.recipientMode === 'audience') {
      createMutation.mutate({
        title: formData.title,
        message: formData.message,
        type: formData.type,
        recipientType: formData.recipientType,
      });
      return;
    }

    createMutation.mutate({
      title: formData.title,
      message: formData.message,
      type: formData.type,
      recipientEmails: emailList,
    });
  };

  const handleDelete = (notificationId: string) => {
    setConfirmDeleteId(notificationId);
  };

  const columns: Array<{
    header: string;
    accessor: keyof Notification | ((row: Notification) => string | number);
    cell?: (value: any, row: Notification) => React.ReactNode;
  }> = [
    {
      header: 'Title',
      accessor: 'title',
    },
    {
      header: 'Type',
      accessor: 'type',
      cell: (value: string) => <Badge status="info">{value}</Badge>,
    },
    {
      header: 'Status',
      accessor: 'status',
      cell: (value: string) => {
        const variant = value === 'SENT' ? 'success' : 
                       value === 'SCHEDULED' ? 'warning' : 
                       value === 'FAILED' ? 'danger' : 'default';
        return <Badge status={variant}>{value}</Badge>;
      },
    },
    {
      header: 'Recipients',
      accessor: (row: Notification) => row.recipientEmails.length,
      cell: (value: number) => `${value} email${value !== 1 ? 's' : ''}`,
    },
    {
      header: 'Scheduled For',
      accessor: (row: Notification) => row.scheduledFor ? formatDate(row.scheduledFor) : 'N/A',
    },
    {
      header: 'Created',
      accessor: (row: Notification) => formatDate(row.createdAt),
    },
    {
      header: 'Actions',
      accessor: 'id',
      cell: (_value: any, row: Notification) => (
        <div style={{ display: 'flex', gap: '8px' }}>
          <button
            className="action-link"
            onClick={() => {
              setSelectedNotification(row);
              setIsModalOpen(true);
            }}
          >
            <Eye size={16} /> View
          </button>
          <button
            className="action-link"
            style={{ color: '#ef4444' }}
            onClick={() => handleDelete(row.id)}
          >
            <Trash2 size={16} /> Delete
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="page">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
        <div>
          <h1 className="page-title">Notifications Management</h1>
          <p className="page-subtitle">Create, schedule, and manage email notifications.</p>
        </div>
        <Button
          variant="primary"
          onClick={() => setIsCreateModalOpen(true)}
          icon={<Plus size={20} />}
        >
          Create Notification
        </Button>
      </div>

      <Card>
        {lastDelivery && (
          <div className="alert-banner alert-banner--success" style={{ marginBottom: '12px' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <strong>
                Delivered: {lastDelivery.createdCount || 0} notification(s)
                {lastDelivery.recipientType ? ` to audience "${lastDelivery.recipientType}"` : ''}
              </strong>
              {Array.isArray(lastDelivery.recipients) && lastDelivery.recipients.length > 0 && (
                <div style={{ fontSize: '13px', wordBreak: 'break-word' }}>
                  Recipients: {lastDelivery.recipients.slice(0, 12).join(', ')}
                  {lastDelivery.recipients.length > 12 ? ` ... (+${lastDelivery.recipients.length - 12})` : ''}
                </div>
              )}
            </div>
          </div>
        )}

        {isError && (
          <div className="alert-banner alert-banner--error">
            {getErrorMessage(error as any, 'Failed to load notifications')}
          </div>
        )}
        <div className="filter-group">
          <select
            className="select-input"
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
          >
            <option value="">All Statuses</option>
            <option value="SENT">Sent</option>
          </select>
        </div>

        <DataTable
          columns={columns}
          data={notificationsList?.data || []}
          keyExtractor={(row, idx) => row.id || idx}
          isLoading={isLoading}
        />
      </Card>

      {/* View/Details Modal */}
      <Modal
        isOpen={isModalOpen}
        title="Notification Details"
        onClose={() => {
          setIsModalOpen(false);
          setSelectedNotification(null);
        }}
        size="md"
      >
        {selectedNotification && (
          <div className="notification-modal">
            <div className="modal-section">
              <h4>{selectedNotification.title}</h4>
              <Badge status={selectedNotification.status === 'SENT' ? 'success' : 'warning'}>
                {selectedNotification.status}
              </Badge>
            </div>

            <div className="modal-section">
              <p><strong>Type:</strong> {selectedNotification.type}</p>
              <p><strong>Message:</strong></p>
              <div style={{ padding: '10px', background: '#f5f5f5', borderRadius: '4px' }}>
                {selectedNotification.message}
              </div>
            </div>

            <div className="modal-section">
              <p><strong>Recipients ({selectedNotification.recipientEmails.length}):</strong></p>
              <div style={{ maxHeight: '150px', overflowY: 'auto', padding: '10px', background: '#f5f5f5', borderRadius: '4px' }}>
                {selectedNotification.recipientEmails.map((email, idx) => (
                  <div key={idx} style={{ padding: '4px 0' }}>{email}</div>
                ))}
              </div>
            </div>

            <div className="modal-section">
              <p><strong>Created:</strong> {formatDate(selectedNotification.createdAt)}</p>
              {selectedNotification.scheduledFor && (
                <p><strong>Scheduled For:</strong> {formatDate(selectedNotification.scheduledFor)}</p>
              )}
              {selectedNotification.sentAt && (
                <p><strong>Sent At:</strong> {formatDate(selectedNotification.sentAt)}</p>
              )}
            </div>

            {selectedNotification.status === 'SENT' && (
              <div className="modal-actions">
                <Button
                  variant="danger"
                  onClick={() => handleDelete(selectedNotification.id)}
                  loading={deleteMutation.isPending}
                  icon={<Trash2 size={16} />}
                >
                  Delete
                </Button>
              </div>
            )}
          </div>
        )}
      </Modal>

      {/* Create Notification Modal */}
      <Modal
        isOpen={isCreateModalOpen}
        title="Create New Notification"
        onClose={() => {
          setIsCreateModalOpen(false);
          resetForm();
        }}
        size="lg"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setConfirmSendOpen(true);
          }}
          className="notification-form"
        >
          <div className="form-group">
            <label>Notification Title *</label>
            <input
              type="text"
              className="form-input"
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              placeholder="e.g., Welcome Email"
              required
            />
          </div>

          <div className="form-group">
            <label>Message *</label>
            <textarea
              className="form-input"
              rows={5}
              value={formData.message}
              onChange={(e) => setFormData({ ...formData, message: e.target.value })}
              placeholder="Enter your notification message..."
              required
            />
          </div>

          <div className="form-group">
            <label>Notification Type *</label>
            <select
              className="select-input"
              value={formData.type}
              onChange={(e) => setFormData({ ...formData, type: e.target.value as any })}
              required
            >
              <option value="EMAIL">Email</option>
              <option value="IN_APP">In-App</option>
              <option value="PUSH">Push Notification</option>
            </select>
          </div>

          <div className="form-group">
            <label>Recipient Mode *</label>
            <select
              className="select-input"
              value={formData.recipientMode}
              onChange={(e) => setFormData({ ...formData, recipientMode: e.target.value as any })}
              required
            >
              <option value="emails">Specific Emails</option>
              <option value="audience">Audience Group</option>
            </select>
          </div>

          <div className="form-group">
            <label>Recipient Emails * (comma-separated)</label>
            {formData.recipientMode === 'emails' ? (
              <>
                <textarea
                  className="form-input"
                  rows={3}
                  value={formData.recipientEmails}
                  onChange={(e) => setFormData({ ...formData, recipientEmails: e.target.value })}
                  placeholder="user1@example.com, user2@example.com, user3@example.com"
                  required
                />
                <small style={{ color: '#666' }}>
                  Use exact account emails, separated by commas.
                </small>

                <div style={{ marginTop: '10px' }}>
                  <div style={{ fontWeight: 600, marginBottom: '6px' }}>Select Existing Users</div>
                  <div
                    style={{
                      maxHeight: '180px',
                      overflowY: 'auto',
                      border: '1px solid #e5e7eb',
                      borderRadius: '8px',
                      padding: '8px',
                      background: '#fafafa',
                    }}
                  >
                    {availableUsers.length === 0 ? (
                      <div style={{ color: '#666', fontSize: '13px' }}>No users loaded</div>
                    ) : (
                      availableUsers.map((user: any) => {
                        const email = String(user.email || '').trim();
                        const checked = selectedEmails.some((e) => e.toLowerCase() === email.toLowerCase());
                        return (
                          <label
                            key={user.id || email}
                            style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px', cursor: 'pointer' }}
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleRecipientEmail(email)}
                            />
                            <span style={{ fontSize: '13px' }}>{email}</span>
                          </label>
                        );
                      })
                    )}
                  </div>
                </div>
              </>
            ) : (
              <>
                <select
                  className="select-input"
                  value={formData.recipientType}
                  onChange={(e) => setFormData({ ...formData, recipientType: e.target.value as any })}
                  required
                >
                  <option value="all">All users</option>
                  <option value="investors">All investors</option>
                  <option value="porteurs">All project owners</option>
                  <option value="pending_kyc">Users with pending KYC</option>
                  <option value="active">Active users</option>
                </select>
                <small style={{ color: '#666' }}>
                  Recommended to ensure web and mobile users receive the notification.
                </small>
              </>
            )}
          </div>

          <div className="modal-actions" style={{ marginTop: '20px' }}>
            <Button
              type="submit"
              variant="primary"
              icon={<Send size={16} />}
            >
              Send Notification
            </Button>
            <Button
              type="button"
              variant="secondary"
              onClick={() => {
                setIsCreateModalOpen(false);
                resetForm();
              }}
            >
              Cancel
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={confirmSendOpen}
        title="Send Notification"
        description={formData.recipientMode === 'audience'
          ? 'This will send the notification to the selected audience group.'
          : 'This will send the notification to the listed recipient emails.'}
        confirmLabel="Send"
        confirmVariant="primary"
        onConfirm={() => {
          setConfirmSendOpen(false);
          submitNotification();
        }}
        onCancel={() => setConfirmSendOpen(false)}
        loading={createMutation.isPending}
      />

      <ConfirmDialog
        isOpen={!!confirmDeleteId}
        title="Delete Notification"
        description="This notification will be removed from the system."
        confirmLabel="Delete"
        confirmVariant="danger"
        onConfirm={() => confirmDeleteId && deleteMutation.mutate(confirmDeleteId)}
        onCancel={() => setConfirmDeleteId(null)}
        loading={deleteMutation.isPending}
      />
    </div>
  );
};
