import { useQuery } from '@tanstack/react-query';
import api from '@services/api';
import { DataTable } from '@components/DataTable';
import { Card } from '@components/Card';
import { Modal } from '@components/Modal';
import { formatDate, getErrorMessage } from '@utils/helpers';
import { Eye } from 'lucide-react';
import { useState } from 'react';

export const AuditLogsPage = () => {
  const [selectedLog, setSelectedLog] = useState<any>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const { data: logsList, isLoading, isError, error } = useQuery({
    queryKey: ['audit-logs'],
    queryFn: () => api.getAdminLogs(1, 50),
  });

  const columns = [
    {
      header: 'Admin',
      accessor: (row: any) => row.adminId,
    },
    {
      header: 'Action',
      accessor: 'actionType',
    },
    {
      header: 'Target',
      accessor: (row: any) => `${row.targetEntity} (${row.targetId})`,
    },
    {
      header: 'Details',
      accessor: (row: any) => row.details ? JSON.stringify(row.details) : '-',
    },
    {
      header: 'Timestamp',
      accessor: (row: any) => formatDate(row.createdAt),
    },
    {
      header: 'Actions',
      accessor: 'id',
      cell: (_value: any, row: any) => (
        <button
          className="action-link"
          onClick={() => {
            setSelectedLog(row);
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
      <h1 className="page-title">Audit Logs</h1>
      <p className="page-subtitle">Track all administrative actions on the platform.</p>

      <Card>
        {isError && (
          <div className="alert-banner alert-banner--error">
            {getErrorMessage(error as any, 'Failed to load audit logs')}
          </div>
        )}
        <DataTable
          columns={columns}
          data={logsList?.data || []}
          keyExtractor={(row, idx) => row.id || idx}
          isLoading={isLoading}
        />
      </Card>

      <Modal
        isOpen={isModalOpen}
        title="Admin Action Details"
        onClose={() => {
          setIsModalOpen(false);
          setSelectedLog(null);
        }}
        size="md"
      >
        {selectedLog && (
          <div>
            <div className="modal-section">
              <p><strong>Admin:</strong> {selectedLog.adminId}</p>
              <p><strong>Action:</strong> {selectedLog.actionType}</p>
              <p><strong>Target:</strong> {selectedLog.targetEntity} ({selectedLog.targetId})</p>
              <p><strong>Timestamp:</strong> {formatDate(selectedLog.createdAt)}</p>
            </div>
            <div className="modal-section">
              <h4>Details</h4>
              <pre style={{ background: '#f8fafc', padding: '12px', borderRadius: '8px', overflowX: 'auto' }}>
                {selectedLog.details ? JSON.stringify(selectedLog.details, null, 2) : 'No details'}
              </pre>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
