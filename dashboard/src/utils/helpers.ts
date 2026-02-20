export const formatCurrency = (amount: number, currency: string = 'TND') => {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
  }).format(amount);
};

export const formatDate = (date: string) => {
  return new Date(date).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

export const getStatusColor = (status: string) => {
  const colors: Record<string, string> = {
    ACTIVE: '#10b981',
    APPROVED: '#10b981',
    PENDING: '#f59e0b',
    PENDING_APPROVAL: '#f59e0b',
    REJECTED: '#ef4444',
    DEFAULTED: '#ef4444',
    SUSPENDED: '#ef4444',
    DRAFT: '#6b7280',
    FUNDED: '#06b6d4',
    CLOSED: '#6b7280',
    REPAID: '#10b981',
    LATE: '#f59e0b',
    CANCELLED: '#6b7280',
  };
  return colors[status] || '#6b7280';
};

export const getStatusBgColor = (status: string) => {
  const colors: Record<string, string> = {
    ACTIVE: '#d1fae5',
    APPROVED: '#d1fae5',
    PENDING: '#fef3c7',
    PENDING_APPROVAL: '#fef3c7',
    REJECTED: '#fee2e2',
    DEFAULTED: '#fee2e2',
    SUSPENDED: '#f3f4f6',
    DRAFT: '#f3f4f6',
    FUNDED: '#cffafe',
    CLOSED: '#f3f4f6',
    REPAID: '#d1fae5',
    LATE: '#fef3c7',
    CANCELLED: '#f3f4f6',
  };
  return colors[status] || '#f3f4f6';
};

export const calculateProgress = (collected: number, target: number) => {
  return Math.round((collected / target) * 100);
};

export const getErrorMessage = (error: any, fallback: string) => {
  return error?.response?.data?.error || error?.message || fallback;
};
