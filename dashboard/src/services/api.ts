/// <reference types="vite/client" />
import axios, { AxiosInstance, AxiosError } from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

// Helper to get token from Zustand persist storage
const getAuthToken = (): string | null => {
  try {
    const storage = localStorage.getItem('admin-auth-storage');
    if (storage) {
      const parsed = JSON.parse(storage);
      return parsed.state?.token || null;
    }
    return null;
  } catch {
    return null;
  }
};

class ApiService {
  private client: AxiosInstance;

  constructor() {
    this.client = axios.create({
      baseURL: API_URL,
    });

    // Request interceptor to add auth token and set Content-Type
    this.client.interceptors.request.use((config) => {
      const token = getAuthToken();
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
      
      // Only set Content-Type if not already set and not FormData
      if (!config.headers['Content-Type'] && !(config.data instanceof FormData)) {
        config.headers['Content-Type'] = 'application/json';
      }
      
      return config;
    });

    // Response interceptor to handle auth errors
    this.client.interceptors.response.use(
      (response) => response,
      (error: AxiosError) => {
        if (error.response?.status === 401) {
          localStorage.removeItem('admin-auth-storage');
          window.location.href = '/login';
        }
        return Promise.reject(error);
      }
    );
  }

  // Health check
  health() {
    return this.client.get('/health');
  }

  // Admin Reports
  getDashboardStats() {
    return this.client.get('/admin/reports/summary');
  }

  // KYC Management
  getPendingKyc(page: number = 1, limit: number = 10) {
    return this.client.get('/admin/kyc', { params: { page, limit, status: 'PENDING' } });
  }

  getKycProfile(userId: string) {
    return this.client.get(`/kyc/${userId}`);
  }

  approveKyc(userId: string) {
    return this.client.post(`/kyc/${userId}/approve`);
  }

  rejectKyc(userId: string, reason: string) {
    return this.client.post(`/kyc/${userId}/reject`, { reason });
  }

  // Project Management
  getProjects(status?: string, page: number = 1, limit: number = 10) {
    return this.client.get('/projects', { params: { status, page, limit } });
  }

  getSpecialProjects(status?: string, page: number = 1, limit: number = 10) {
    return this.client.get('/projects/special', { params: { status, page, limit } });
  }

  getProjectById(id: string) {
    return this.client.get(`/projects/${id}`);
  }

  getProjectProgressUpdates(projectId: string) {
    return this.client.get(`/projects/admin/projects/${projectId}/progress-updates`);
  }

  publishProjectProgressUpdate(projectId: string, payload: {
    executionStatus: 'NOT_STARTED' | 'IN_PROGRESS' | 'COMPLETED' | 'BLOCKED';
    progressPercent: number;
    actualStartDate?: string | null;
    estimatedEndDate?: string | null;
    internalComment?: string;
  }) {
    return this.client.post(`/projects/admin/projects/${projectId}/progress-updates/publish`, payload);
  }

  approveProgressUpdate(updateId: string) {
    return this.client.post(`/projects/admin/progress-updates/${updateId}/approve`);
  }

  rejectProgressUpdate(updateId: string, reason?: string) {
    return this.client.post(`/projects/admin/progress-updates/${updateId}/reject`, { reason });
  }

  approveProject(id: string) {
    return this.client.post(`/projects/${id}/approve`);
  }

  updateProjectStatus(id: string, status: string, force?: boolean) {
    return this.client.patch(`/projects/${id}/status`, { status, force });
  }

  updateProjectDetails(id: string, payload: any) {
    return this.client.patch(`/projects/${id}`, payload);
  }

  updateProjectImage(id: string, imageFile: File) {
    const formData = new FormData();
    formData.append('image', imageFile);
    return this.client.patch(`/projects/${id}/image`, formData);
  }

  rejectProject(id: string, rejectionReason: string) {
    return this.client.post(`/projects/${id}/reject`, { rejectionReason });
  }

  disburseProject(id: string) {
    return this.client.post(`/projects/${id}/disburse`);
  }

  createProject(data: any) {
    // If data is FormData, let axios handle the Content-Type header automatically
    if (data instanceof FormData) {
      return this.client.post('/projects/admin/create', data);
    }
    return this.client.post('/projects/admin/create', data);
  }

  createSpecialProject(data: any) {
    if (data instanceof FormData) {
      return this.client.post('/projects/admin/special/create', data);
    }
    return this.client.post('/projects/admin/special/create', data);
  }

  deleteProject(projectId: string) {
    return this.client.delete(`/projects/${projectId}`);
  }

  getArchivedProjects() {
    return this.client.get('/projects/archived/list');
  }

  getSpecialRateSummary(projectId: string) {
    return this.client.get(`/projects/${projectId}/rates/summary`);
  }

  finalizeSpecialRate(projectId: string, finalRate: number) {
    return this.client.post(`/projects/${projectId}/rates/finalize`, { finalRate });
  }

  // Investment Management
  getInvestments(status?: string, page: number = 1, limit: number = 10) {
    return this.client.get('/investments', { params: { status, page, limit } });
  }

  getInvestmentById(id: string) {
    return this.client.get(`/investments/${id}`);
  }

  confirmInvestment(id: string) {
    return this.client.post(`/investments/${id}/confirm`);
  }

  // Wallet Management
  getWallets(page: number = 1, limit: number = 10) {
    return this.client.get('/wallets', { params: { page, limit } });
  }

  getWalletById(userId: string) {
    return this.client.get(`/wallets/${userId}`);
  }

  freezeWallet(userId: string) {
    return this.client.post(`/wallets/${userId}/freeze`);
  }

  unfreezeWallet(userId: string) {
    return this.client.post(`/wallets/${userId}/unfreeze`);
  }

  // Admin Action Logs
  getAdminLogs(page: number = 1, limit: number = 20) {
    return this.client.get('/admin/actions', { params: { page, limit } });
  }

  // User Management
  getUsers(page: number = 1, limit: number = 10) {
    return this.client.get('/users', { params: { page, limit } });
  }

  getUserById(id: string) {
    return this.client.get(`/users/${id}`);
  }

  suspendUser(id: string) {
    return this.client.post(`/users/${id}/suspend`);
  }

  activateUser(id: string) {
    return this.client.post(`/users/${id}/activate`);
  }

  updateUserFinancials(id: string, payload: { balance?: number; pendingBalance?: number; isFrozen?: boolean; currency?: string }) {
    return this.client.patch(`/users/${id}/financials`, payload);
  }

  // Notifications
  getNotifications(page: number = 1, limit: number = 10) {
    return this.client.get('/notifications', { params: { page, limit } });
  }

  // Comment Moderation
  getAdminComments(params?: { projectId?: string; search?: string }) {
    return this.client.get('/admin/comments', { params });
  }

  setCommentVisibility(commentId: string, payload: { isVisible: boolean; notifyAuthor?: boolean; reason?: string }) {
    return this.client.patch(`/admin/comments/${commentId}/visibility`, payload);
  }

  deleteAdminComment(commentId: string) {
    return this.client.delete(`/admin/comments/${commentId}`);
  }

  blockUserComments(userId: string, payload?: { notifyUser?: boolean; reason?: string }) {
    return this.client.post(`/admin/comments/users/${userId}/block`, payload || {});
  }

  unblockUserComments(userId: string, payload?: { notifyUser?: boolean }) {
    return this.client.post(`/admin/comments/users/${userId}/unblock`, payload || {});
  }

  createNotification(data: any) {
    return this.client.post('/notifications/admin/create', data);
  }

  deleteNotification(id: string) {
    return this.client.delete(`/notifications/${id}`);
  }

  markNotificationAsRead(id: string) {
    return this.client.post(`/notifications/${id}/read`);
  }
}

export default new ApiService();
