// User Types
export interface User {
  id: string;
  email: string;
  firstName?: string;
  lastName?: string;
  name?: string;
  phone?: string;
  accountStatus: 'ACTIVE' | 'SUSPENDED';
  roles: Role[];
  kycStatus: 'PENDING' | 'APPROVED' | 'REJECTED';
  twoFactorEnabled?: boolean;
  balance?: string;
  pendingBalance?: string;
  totalGains?: string;
  createdAt: string;
}

export type Role = 
  | 'ADMIN_SUPER'
  | 'ADMIN_COMPLIANCE'
  | 'ADMIN_FINANCIAL'
  | 'PORTEUR'
  | 'INVESTOR';

// Project Types
export interface Project {
  id: string;
  title: string;
  description: string;
  category?: string;
  location?: string;
  imageUrl?: string;
  fundingTarget: number;
  minimumInvestment: number;
  amountCollected: number;
  interestRate?: number;
  durationMonths?: number;
  riskLevel?: RiskLevel;
  status: ProjectStatus;
  startDate?: string;
  endDate?: string;
  porteurId: string;
  porteur?: User;
  isSpecial?: boolean;
  minRate?: number;
  maxRate?: number;
  isLiked?: boolean;
  investorCount?: number;
  rejectionReason?: string | null;
  fundingHistory?: Array<{
    date: string;
    amount: number;
    cumulativeAmount: number;
  }>;
  progressUpdates?: ProjectProgressUpdate[];
  createdAt: string;
  updatedAt: string;
}

export interface ProjectProgressUpdate {
  id: string;
  createdAt: string;
  updatedAt?: string;
  createdBy?: string;
  workflowStatus: 'DRAFT' | 'SUBMITTED' | 'APPROVED' | 'REJECTED';
  executionStatus: 'NOT_STARTED' | 'IN_PROGRESS' | 'COMPLETED' | 'BLOCKED';
  progressPercent: number;
  actualStartDate?: string | null;
  estimatedEndDate?: string | null;
  internalComment?: string;
  rejectionReason?: string | null;
  reviewedBy?: string | null;
  reviewedAt?: string | null;
}

export interface AdminProgressUpdate {
  id: string;
  createdAt: string;
  projectId: string;
  projectTitle: string;
  ownerId?: string | null;
  ownerEmail?: string | null;
  workflowStatus: 'SUBMITTED';
  executionStatus: 'NOT_STARTED' | 'IN_PROGRESS' | 'COMPLETED' | 'BLOCKED';
  progressPercent: number;
  actualStartDate?: string | null;
  estimatedEndDate?: string | null;
  internalComment?: string;
}

export type ProjectStatus = 
  | 'DRAFT'
  | 'PENDING_APPROVAL'
  | 'ACTIVE'
  | 'FUNDED'
  | 'CLOSED'
  | 'DEFAULTED'
  | 'REJECTED';

export type RiskLevel = 
  | 'VERY_LOW'
  | 'LOW'
  | 'MODERATE'
  | 'HIGH'
  | 'VERY_HIGH';

// Investment Types
export interface Investment {
  id: string;
  investorId: string;
  projectId: string;
  amount: number;
  expectedReturn?: number;
  status: InvestmentStatus;
  createdAt: string;
  updatedAt: string;
  project?: Project;
  investor?: User;
}

export type InvestmentStatus =
  | 'PENDING'
  | 'ACTIVE'
  | 'REPAID'
  | 'LATE'
  | 'DEFAULTED'
  | 'CANCELLED';

// Wallet Types
export interface Wallet {
  id: string;
  userId: string;
  balance: number;
  pendingBalance: number;
  currency: string;
  isFrozen: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Transaction {
  id: string;
  walletId: string;
  type: TransactionType;
  amount: number;
  status: TransactionStatus;
  reference?: string;
  createdAt: string;
  updatedAt: string;
}

export type TransactionType =
  | 'DEPOSIT'
  | 'WITHDRAWAL'
  | 'INVESTMENT'
  | 'REPAYMENT'
  | 'COMMISSION'
  | 'SUBSCRIPTION'
  | 'REFUND';

export type TransactionStatus = 'PENDING' | 'SUCCESS' | 'FAILED';

// KYC Types
export interface KycProfile {
  id: string;
  userId: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  validatedBy?: string;
  validatedAt?: string;
  rejectionReason?: string;
  createdAt: string;
  updatedAt: string;
  documents: KycDocument[];
  user?: { id: string; firstName: string; lastName: string; email: string };
}

export interface KycDocument {
  id: string;
  kycProfileId: string;
  type: 'IDENTITY' | 'ADDRESS' | 'SELFIE' | 'OTHER';
  url: string;
  fileName: string;
  mimeType: string;
  size: number;
  createdAt: string;
}

// Notification Types
export interface Notification {
  id: string;
  userId: string;
  type: 'IN_APP' | 'EMAIL' | 'PUSH';
  title: string;
  message: string;
  isRead: boolean;
  createdAt: string;
  user?: {
    id: string;
    email: string;
    firstName?: string;
    lastName?: string;
  };
}

// Admin Dashboard Stats
export interface DashboardStats {
  totalUsers: number;
  activeProjects: number;
  pendingApprovals: number;
  pendingKyc: number;
  suspendedUsers: number;
  activeInvestments: number;
  totalFundsCollected: number;
  usersByStatus: Array<{ accountStatus: string; _count: { _all: number } }>;
  projectsByStatus: Array<{ status: string; _count: { _all: number } }>;
}

// API Response Types
export interface ApiResponse<T = any> {
  data?: T;
  error?: string;
  message?: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

// Form Types
export interface LoginFormData {
  email: string;
  password: string;
}

export interface RegisterFormData {
  email: string;
  password: string;
  confirmPassword: string;
  firstName?: string;
  lastName?: string;
  role: 'INVESTOR' | 'PORTEUR';
}

export interface ProjectFormData {
  title: string;
  description: string;
  category: string;
  location?: string;
  fundingTarget: number;
  minimumInvestment: number;
  interestRate?: number;
  durationMonths?: number;
  riskLevel: RiskLevel;
  imageUrl?: string;
}

// Filter & Query Types
export interface ProjectFilters {
  category?: string;
  riskLevel?: RiskLevel;
  status?: ProjectStatus;
  isEcoFriendly?: boolean;
  search?: string;
  sortBy?: 'newest' | 'mostFunded' | 'closingSoon';
}

export interface InvestmentFilters {
  status?: InvestmentStatus;
  projectId?: string;
}
