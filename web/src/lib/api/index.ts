import { api } from './client';
import type {
  User,
  Project,
  Investment,
  Wallet,
  Transaction,
  KycProfile,
  Notification,
  DashboardStats,
  ProjectFilters,
  ProjectScore,
  ScoringInput,
  LoginFormData,
  RegisterFormData,
  ProjectProgressUpdate,
  AdminProgressUpdate,
  AccountDeletionRequest,
  ProjectProgressMetrics,
  ProjectComment,
  ProjectContributor,
  ProjectReward,
  AdminProjectComment,
} from '@/types';

// Auth API
export const authAPI = {
  login: (data: LoginFormData) =>
    api.post<{ token?: string; user?: User; requiresTwoFactor?: boolean; twoFactorToken?: string }>('/auth/login', data),

  verifyTwoFactorLogin: (data: { twoFactorToken: string; code: string }) =>
    api.post<{ token: string; user: User }>('/auth/2fa/verify-login', data),
  
  register: (data: RegisterFormData) =>
    api.post<{ token: string; user: User }>('/auth/register', data),
  
  logout: () => api.post('/auth/logout'),
  
  getCurrentUser: () => api.get<User>('/users/me'),
};

// Users API
export const usersAPI = {
  getProfile: () => api.get<User>('/users/me'),
  
  updateProfile: (data: Partial<User>) =>
    api.put<User>('/users/me', data),

  changePassword: (data: { currentPassword: string; newPassword: string }) =>
    api.put<{ message: string }>('/users/me/password', data),

  setupTwoFactor: () =>
    api.post<{ secret: string; otpauthUrl: string; message: string }>('/users/me/2fa/setup'),

  enableTwoFactor: (code: string) =>
    api.post<{ message: string }>('/users/me/2fa/enable', { code }),

  disableTwoFactor: (data: { currentPassword: string; code: string }) =>
    api.post<{ message: string }>('/users/me/2fa/disable', data),
  
  getAllUsers: (params?: { page?: number; limit?: number }) =>
    api.get<User[]>('/users', { params }),
  
  getUserById: (id: string) => api.get<User>(`/users/${id}`),
  
  suspendUser: (id: string) => api.post<User>(`/users/${id}/suspend`),
  
  activateUser: (id: string) => api.post<User>(`/users/${id}/activate`),

  requestAccountDeletion: (reason?: string) =>
    api.post<AccountDeletionRequest>('/users/me/deletion-request', { reason }),

  getMyAccountDeletionRequest: () =>
    api.get<AccountDeletionRequest | null>('/users/me/deletion-request'),
};

// Projects API
export const projectsAPI = {
  getAllProjects: (filters?: ProjectFilters) =>
    api.get<Project[]>('/projects', { params: filters }),
  
  getProjectById: (id: string) => api.get<Project>(`/projects/${id}`),

  getProjectProgress: (id: string) =>
    api.get<ProjectProgressMetrics>(`/projects/${id}/progress`),

  getProjectComments: (id: string) =>
    api.get<ProjectComment[]>(`/projects/${id}/comments`),

  createProjectComment: (id: string, data: { content: string; parentCommentId?: string }) =>
    api.post<ProjectComment>(`/projects/${id}/comments`, data),

  updateProjectComment: (projectId: string, commentId: string, data: { content: string }) =>
    api.put<ProjectComment>(`/projects/${projectId}/comments/${commentId}`, data),

  deleteProjectComment: (projectId: string, commentId: string) =>
    api.delete(`/projects/${projectId}/comments/${commentId}`),

  getProjectContributors: (id: string) =>
    api.get<ProjectContributor[]>(`/projects/${id}/contributors`),

  getProjectRewards: (id: string) =>
    api.get<ProjectReward[]>(`/projects/${id}/rewards`),
  
  createProject: (data: Partial<Project> | FormData) => {
    if (typeof FormData !== 'undefined' && data instanceof FormData) {
      return api.upload<Project>('/projects', data);
    }
    return api.post<Project>('/projects', data);
  },

  uploadProjectDocument: (file: File) => {
    const formData = new FormData();
    formData.append('document', file);
    return api.upload<{ url: string; fileName: string; mimeType: string; size: number }>('/projects/upload-document', formData);
  },
  
  updateProject: (id: string, data: Partial<Project>) =>
    api.put<Project>(`/projects/${id}`, data),
  
  submitProject: (id: string, scoringInput: ScoringInput) =>
    api.post<Project>(`/projects/${id}/submit`, scoringInput),

  previewProjectScore: (id: string, scoringInput: ScoringInput) =>
    api.post<ProjectScore>(`/projects/${id}/score/preview`, scoringInput),

  getProjectScore: (id: string) =>
    api.get<ProjectScore>(`/projects/${id}/score`),
  
  approveProject: (id: string) =>
    api.post<Project>(`/projects/${id}/approve`),
  
  updateProjectStatus: (id: string, status: string) =>
    api.patch<Project>(`/projects/${id}/status`, { status }),
  
  deleteProject: (id: string) => api.delete(`/projects/${id}`),
  
  likeProject: (id: string) => api.post(`/projects/${id}/like`),
  
  unlikeProject: (id: string) => api.delete(`/projects/${id}/like`),
  
  getLikedProjects: () => api.get<Project[]>('/projects/likes/user'),
  
  getSpecialProjects: () => api.get<Project[]>('/projects/special'),
  
  submitRateBid: (id: string, rate: number) =>
    api.post(`/projects/${id}/rates`, { rate }),
  
  getRateSummary: (id: string) =>
    api.get(`/projects/${id}/rates/summary`),
  
  finalizeRate: (id: string, finalRate: number) =>
    api.post(`/projects/${id}/rates/finalize`, { finalRate }),
  
  getArchivedProjects: () =>
    api.get<Project[]>('/projects/archived/list'),

  getMyProjects: () =>
    api.get<Project[]>('/projects/mine'),

  getMyProjectById: (id: string) =>
    api.get<Project>(`/projects/mine/${id}`),

  getMyProjectProgressUpdates: (projectId: string) =>
    api.get<ProjectProgressUpdate[]>(`/projects/mine/${projectId}/progress-updates`),

  createMyProjectProgressDraft: (projectId: string, data: {
    executionStatus: 'NOT_STARTED' | 'IN_PROGRESS' | 'COMPLETED' | 'BLOCKED';
    progressPercent: number;
    actualStartDate?: string | null;
    estimatedEndDate?: string | null;
    internalComment?: string;
  }) =>
    api.post<{ id: string; workflowStatus: string }>(`/projects/mine/${projectId}/progress-updates`, data),

  submitMyProjectProgressDraft: (projectId: string, updateId: string) =>
    api.post<{ id: string; workflowStatus: string }>(`/projects/mine/${projectId}/progress-updates/${updateId}/submit`),

  getSubmittedProgressUpdatesForAdmin: () =>
    api.get<AdminProgressUpdate[]>('/projects/admin/progress-updates/submitted'),

  getProjectProgressUpdatesForAdmin: (projectId: string) =>
    api.get<AdminProgressUpdate[]>(`/projects/admin/projects/${projectId}/progress-updates`),

  approveProgressUpdateByAdmin: (updateId: string) =>
    api.post<{ id: string; workflowStatus: string }>(`/projects/admin/progress-updates/${updateId}/approve`),

  rejectProgressUpdateByAdmin: (updateId: string, reason?: string) =>
    api.post<{ id: string; workflowStatus: string }>(`/projects/admin/progress-updates/${updateId}/reject`, { reason }),
};

// Investments API
export const investmentsAPI = {
  getAllInvestments: () => api.get<Investment[]>('/investments'),
  
  getInvestmentById: (id: string) => api.get<Investment>(`/investments/${id}`),
  
  createInvestment: (data: { projectId: string; amount: number }) =>
    api.post<Investment>('/investments', data),
  
  confirmInvestment: (id: string) =>
    api.post<Investment>(`/investments/${id}/confirm`),
};

// Wallet API
export const walletAPI = {
  getWallet: () => api.get<Wallet>('/wallets/me'),
  
  getAllWallets: () => api.get<Wallet[]>('/wallets'),
  
  freezeWallet: (id: string) => api.post<Wallet>(`/wallets/${id}/freeze`),
  
  unfreezeWallet: (id: string) => api.post<Wallet>(`/wallets/${id}/unfreeze`),
  
  getTransactions: () => api.get<Transaction[]>('/wallets/transactions/me'),
  
  deposit: (data: { amount: number; method: 'card' | 'mobile' }) =>
    api.post('/wallets/deposit', data),
  
  withdraw: (data: { amount: number; method: 'bank' | 'mobile'; bankData?: any; mobileNumber?: string }) =>
    api.post('/wallets/withdraw', data),
};

// KYC API
export const kycAPI = {
  getMyKyc: () => api.get<KycProfile>('/kyc/me'),

  uploadDocument: (file: File) => {
    const formData = new FormData();
    formData.append('document', file);
    return api.upload<{ url: string; fileName: string; mimeType: string; size: number }>('/kyc/upload', formData);
  },

  submitKyc: (documents: any[]) =>
    api.post<KycProfile>('/kyc', { documents }),
  
  approveKyc: (userId: string) =>
    api.post<KycProfile>(`/kyc/${userId}/approve`),
  
  rejectKyc: (userId: string, reason: string) =>
    api.post<KycProfile>(`/kyc/${userId}/reject`, { reason }),
};

// Notifications API
export const notificationsAPI = {
  getNotifications: () => api.get<Notification[]>('/notifications'),
  
  markAsRead: (id: string) => api.post(`/notifications/${id}/read`),
  
  deleteNotification: (id: string) => api.delete(`/notifications/${id}`),
  
  createNotifications: (data: {
    title: string;
    message: string;
    type: string;
    recipientEmails?: string[];
    recipientType?: 'all' | 'investors' | 'porteurs' | 'pending_kyc' | 'active';
  }) => api.post('/notifications/admin/create', data),
};

// Payments API
export const paymentsAPI = {
  createPaymentIntent: (data: { amount: number; projectId: string }) =>
    api.post<{ clientSecret: string }>('/payments/create-payment-intent', data),
};

// Admin API
export const adminAPI = {
  getDashboardStats: () => api.get<{ data: DashboardStats }>('/admin/reports/summary'),

  getActionLogs: () => api.get('/admin/actions'),

  getKycProfiles: (status?: string) =>
    api.get<KycProfile[]>(`/admin/kyc${status ? `?status=${status}` : ''}`),

  getAccountDeletionRequests: (status?: 'PENDING' | 'APPROVED' | 'REJECTED') =>
    api.get<AccountDeletionRequest[]>(`/admin/account-deletion-requests${status ? `?status=${status}` : ''}`),

  approveAccountDeletionRequest: (id: string, comment?: string) =>
    api.post<AccountDeletionRequest>(`/admin/account-deletion-requests/${id}/approve`, { comment }),

  rejectAccountDeletionRequest: (id: string, comment?: string) =>
    api.post<AccountDeletionRequest>(`/admin/account-deletion-requests/${id}/reject`, { comment }),

  getProjectComments: (params?: { search?: string; projectId?: string }) =>
    api.get<AdminProjectComment[]>('/admin/comments', { params }),

  deleteProjectComment: (id: string) =>
    api.delete<{ success: boolean }>(`/admin/comments/${id}`),
};
