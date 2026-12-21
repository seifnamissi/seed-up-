// User Types
export interface User {
  id: string;
  email: string;
  firstName?: string;
  lastName?: string;
  name?: string;
  phone?: string;
  accountStatus: 'ACTIVE' | 'SUSPENDED' | 'DELETED';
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
  progressMetrics?: ProjectProgressMetrics;
  rewards?: ProjectReward[];
  rejectionReason?: string | null;
  fundingHistory?: Array<{
    date: string;
    amount: number;
    cumulativeAmount: number;
  }>;
  progressUpdates?: ProjectProgressUpdate[];
  documents?: ProjectDocument[];
  score?: ProjectScore;
  createdAt: string;
  updatedAt: string;
}

export interface ProjectProgressMetrics {
  collected: number;
  target: number;
  percentageReached: number;
  barFillPercentage: number;
  contributorsCount: number;
  daysRemaining: number | null;
}

export interface ProjectReward {
  id: string;
  projectId: string;
  title: string;
  description: string;
  minimumAmount: number;
  stock: number | null;
  claimedCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface ProjectContributor {
  id: string;
  amount: number;
  createdAt: string;
  investor: {
    id: string;
    firstName?: string | null;
    lastName?: string | null;
    displayName: string;
  };
  reward: ProjectReward | null;
}

export interface ProjectComment {
  id: string;
  projectId: string;
  parentCommentId?: string | null;
  content: string;
  createdAt: string;
  updatedAt: string;
  author: {
    id: string;
    displayName: string;
  };
  replies: ProjectComment[];
}

export interface ProjectScore {
  id?: string;
  projectId: string;
  score: number;
  solvencyScore: number | null;
  capacityScore: number | null;
  entity_type?: 'PERSONNE_PHYSIQUE' | 'PERSONNE_MORALE';
  ca_n_1?: number | null;
  ca_dernier_trimestre?: number | null;
  dettes_contractees?: number | null;
  fonds_propres_totaux?: number | null;
  marge_brute?: number | null;
  marge_nette?: number | null;
  compte_client?: number | null;
  stocks?: number | null;
  dettes_fournisseurs?: number | null;
  immobilisations_nettes?: number | null;
  resultat_net?: number | null;
  nb_salaries?: number | null;
  frais_personnel?: number | null;
  total_bilan?: number | null;
  tresorerie_nette?: number | null;
  dettes_financieres?: number | null;
  verdict: 'ELIMINATED' | 'RISKY' | 'ELIGIBLE';
  logs?: Record<string, any>;
  createdAt?: string;
  updatedAt?: string;
}

export interface ScoringInput {
  entityType: 'PERSONNE_PHYSIQUE' | 'PERSONNE_MORALE';
  ca_n_1: number;
  ca_dernier_trimestre: number;
  dettes_contractees: number;
  fonds_propres_totaux: number;
  marge_brute: number;
  marge_nette: number;
  compte_client: number;
  stocks: number;
  dettes_fournisseurs: number;
  immobilisations_nettes: number;
  resultat_net: number;
  nb_salaries: number;
  frais_personnel: number;
  total_bilan: number;
  tresorerie_nette: number;
  dettes_financieres: number;
}

export interface ProjectDocument {
  id: string;
  projectId: string;
  type: 'BUSINESS_PLAN' | 'FINANCIALS' | 'LICENSES' | 'GUARANTEES' | 'OTHER';
  url: string;
  fileName: string;
  mimeType: string;
  size: number;
  uploadedBy: string;
  createdAt: string;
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

export interface AdminProjectComment {
  id: string;
  projectId: string;
  project: {
    id: string;
    title: string;
    status: ProjectStatus;
  };
  parentCommentId?: string | null;
  parentComment?: {
    id: string;
    content: string;
  } | null;
  content: string;
  repliesCount: number;
  createdAt: string;
  updatedAt: string;
  author: {
    id: string;
    email: string;
    displayName: string;
  };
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
  reward?: ProjectReward | null;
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

export interface AccountDeletionRequest {
  id: string;
  userId: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  reason?: string | null;
  requestedAt: string;
  processedAt?: string | null;
  processedBy?: string | null;
  adminComment?: string | null;
  userSnapshot?: any;
  user?: {
    id: string;
    email: string;
    firstName?: string | null;
    lastName?: string | null;
    phone?: string | null;
    accountStatus: 'ACTIVE' | 'SUSPENDED' | 'DELETED';
    createdAt: string;
  };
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
