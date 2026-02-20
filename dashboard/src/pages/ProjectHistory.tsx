import { useQuery } from '@tanstack/react-query';
import api from '@services/api';
import { DataTable } from '@components/DataTable';
import { Badge } from '@components/Badge';
import { Card } from '@components/Card';
import { formatDate, formatCurrency, getErrorMessage } from '@utils/helpers';

export const ProjectHistoryPage = () => {
  const { data: archivedProjects, isLoading, isError, error } = useQuery({
    queryKey: ['archived-projects'],
    queryFn: () => api.getArchivedProjects(),
  });

  const columns = [
    {
      header: 'Project Name',
      accessor: 'title',
    },
    {
      header: 'Porteur',
      accessor: (row: any) => `${row.porteur?.firstName || 'N/A'} ${row.porteur?.lastName || ''}`,
    },
    {
      header: 'Target Amount',
      accessor: 'fundingTarget',
      cell: (value: number) => formatCurrency(value),
    },
    {
      header: 'Amount Collected',
      accessor: 'amountCollected',
      cell: (value: number) => formatCurrency(value),
    },
    {
      header: 'Created',
      accessor: 'createdAt',
      cell: (value: string) => formatDate(value),
    },
    {
      header: 'Archived',
      accessor: 'updatedAt',
      cell: (value: string) => formatDate(value),
    },
    {
      header: 'Status',
      cell: (value: string) => <Badge status={value}>{value}</Badge>,
      accessor: 'status',
    },
  ];

  return (
    <div className="page">
      <div>
        <h1 className="page-title">Project History</h1>
        <p className="page-subtitle">View archived and closed projects.</p>
      </div>

      <Card>
        {isError && (
          <div className="alert-banner alert-banner--error">
            {getErrorMessage(error as any, 'Failed to load archived projects')}
          </div>
        )}
        <DataTable
          columns={columns}
          data={archivedProjects?.data || []}
          keyExtractor={(row: any, idx: number) => row.id || idx}
          isLoading={isLoading}
        />
      </Card>
    </div>
  );
};
