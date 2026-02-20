export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  phone?: string;
  roles: UserRole[];
  accountStatus: 'ACTIVE' | 'SUSPENDED';
  kycStatus: 'PENDING' | 'APPROVED' | 'REJECTED';
  createdAt: string;
  updatedAt: string;
}

export type UserRole = 'ADMIN_SUPER' | 'ADMIN_COMPLIANCE' | 'ADMIN_FINANCIAL' | 'PORTEUR' | 'INVESTOR';

export interface KycProfile {
  id: string;
  userId: string;
  user?: User;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  documentUrl?: string;
  rejectionReason?: string;
  createdAt: string;
  updatedAt: string;
}

export type RiskLevel = 'VERY_LOW' | 'LOW' | 'MODERATE' | 'HIGH' | 'VERY_HIGH';

export interface Project {
  id: string;
  title: string;
  description: string;
  category: string;
  targetAmount?: number;
  fundingTarget?: number;
  amountCollected: number;
  porteurId: string;
  porteur?: User;
  status: 'DRAFT' | 'PENDING_APPROVAL' | 'ACTIVE' | 'FUNDED' | 'CLOSED' | 'DEFAULTED' | 'REJECTED';
  fundingDeadline?: string;
  riskLevel?: RiskLevel;
  minimumInvestment?: number;
  interestRate?: number;
  durationMonths?: number;
  location?: string;
  imageUrl?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Investment {
  id: string;
  investorId: string;
  investor?: User;
  projectId: string;
  project?: Project;
  amount: number;
  status: 'PENDING' | 'ACTIVE' | 'REPAID' | 'LATE' | 'DEFAULTED' | 'CANCELLED';
  paymentIntentId: string;
  createdAt: string;
  updatedAt: string;
}

export interface Wallet {
  id: string;
  userId: string;
  user?: User;
  balance: number;
  pendingBalance: number;
  isFrozen: boolean;
  currency: string;
  createdAt: string;
  updatedAt: string;
}

export interface AdminActionLog {
  id: string;
  adminId: string;
  action: string;
  targetType: string;
  targetId: string;
  changes?: Record<string, any>;
  metadata?: Record<string, any>;
  createdAt: string;
}

export interface DashboardStats {
  totalUsers: number;
  totalProjects: number;
  activeProjects: number;
  totalFunded: number;
  totalInvestments: number;
  pendingKyc: number;
  totalCommission: number;
  suspendedUsers: number;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  pageSize: number;
}

export interface ApiError {
  statusCode: number;
  message: string;
  details?: Record<string, any>;
}
