
export interface Project {
  id: string;
  title: string;
  description: string;
  category: ProjectCategory;
  location: string;
  imageUrl?: string;
  goalAmount: number;
  currentAmount: number;
  investorCount: number;
  estimatedReturn: number;
  deadline: string;
  status: 'active' | 'completed' | 'pending';
  owner: ProjectOwner;
  risks: string[];
  minimumInvestment: number;
  riskLevel?: RiskLevel;
  isLiked?: boolean;
  isSpecial?: boolean;
  minRate?: number;
  maxRate?: number;
}

export type RiskLevel = 'VERY_LOW' | 'LOW' | 'MODERATE' | 'HIGH' | 'VERY_HIGH';

export interface ProjectOwner {
  name: string;
  avatar: string;
  bio: string;
  cin: string;
}

export type ProjectCategory = 
  | 'immobilier'
  | 'innovation'
  | 'agriculture'
  | 'energie'
  | 'commerce'
  | 'sante';

export interface Investment {
  id: string;
  projectId: string;
  projectTitle: string;
  amount: number;
  date: string;
  status: 'active' | 'completed' | 'pending';
  currentValue: number;
  estimatedReturn: number;
}

export interface UserProfile {
  name: string;
  email: string;
  avatar: string;
  cin: string;
  balance: number;
  totalInvested: number;
  totalGains: number;
  activeProjects: number;
  likedProjects?: string[];
}
