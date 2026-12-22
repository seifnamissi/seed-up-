import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

/**
 * Merge Tailwind classes with proper precedence
 */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Format currency (TND)
 */
export function formatCurrency(amount: number, currency: string = 'TND'): string {
  return new Intl.NumberFormat('fr-TN', {
    style: 'currency',
    currency: currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

/**
 * Format number with separators
 */
export function formatNumber(num: number): string {
  return new Intl.NumberFormat('fr-TN').format(num);
}

/**
 * Format percentage
 */
export function formatPercentage(value: number, decimals: number = 1): string {
  return `${value.toFixed(decimals)}%`;
}

/**
 * Format date
 */
export function formatDate(date: string | Date, format: 'short' | 'long' | 'relative' = 'short'): string {
  const d = typeof date === 'string' ? new Date(date) : date;

  if (format === 'relative') {
    return getRelativeTime(d);
  }

  if (format === 'long') {
    return d.toLocaleDateString('fr-FR', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  }

  return d.toLocaleDateString('fr-FR');
}

/**
 * Get relative time (e.g., "2 hours ago")
 */
export function getRelativeTime(date: Date): string {
  const now = new Date();
  const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);

  if (diffInSeconds < 60) return 'À l\'instant';
  if (diffInSeconds < 3600) return `Il y a ${Math.floor(diffInSeconds / 60)} min`;
  if (diffInSeconds < 86400) return `Il y a ${Math.floor(diffInSeconds / 3600)} h`;
  if (diffInSeconds < 604800) return `Il y a ${Math.floor(diffInSeconds / 86400)} j`;
  
  return formatDate(date);
}

/**
 * Calculate days remaining
 */
export function getDaysRemaining(endDate: string | Date): number {
  const end = typeof endDate === 'string' ? new Date(endDate) : endDate;
  const now = new Date();
  const diffInMs = end.getTime() - now.getTime();
  return Math.ceil(diffInMs / (1000 * 60 * 60 * 24));
}

/**
 * Calculate funding progress percentage
 */
export function getFundingProgress(current: number, target: number): number {
  return Math.min((current / target) * 100, 100);
}

/**
 * Get risk level color
 */
export function getRiskColor(riskLevel: string): string {
  const colors: Record<string, string> = {
    VERY_LOW: 'text-green-600',
    LOW: 'text-green-500',
    MODERATE: 'text-yellow-500',
    HIGH: 'text-orange-500',
    VERY_HIGH: 'text-red-600',
  };
  return colors[riskLevel] || 'text-gray-500';
}

/**
 * Get risk level label
 */
export function getRiskLabel(riskLevel: string): string {
  const labels: Record<string, string> = {
    VERY_LOW: 'Très faible',
    LOW: 'Faible',
    MODERATE: 'Modéré',
    HIGH: 'Élevé',
    VERY_HIGH: 'Très élevé',
  };
  return labels[riskLevel] || riskLevel;
}

/**
 * Get status color
 */
export function getStatusColor(status: string): string {
  const colors: Record<string, string> = {
    ACTIVE: 'text-green-600 bg-green-50',
    PENDING: 'text-yellow-600 bg-yellow-50',
    PENDING_APPROVAL: 'text-yellow-600 bg-yellow-50',
    FUNDED: 'text-blue-600 bg-blue-50',
    CLOSED: 'text-gray-600 bg-gray-50',
    REJECTED: 'text-red-600 bg-red-50',
    DEFAULTED: 'text-red-700 bg-red-100',
  };
  return colors[status] || 'text-gray-600 bg-gray-50';
}

/**
 * Get status label
 */
export function getStatusLabel(status: string): string {
  const labels: Record<string, string> = {
    DRAFT: 'Brouillon',
    PENDING_APPROVAL: 'En attente',
    ACTIVE: 'Actif',
    FUNDED: 'Financé',
    CLOSED: 'Clôturé',
    REJECTED: 'Rejeté',
    DEFAULTED: 'Défaillant',
    PENDING: 'En attente',
    REPAID: 'Remboursé',
    LATE: 'En retard',
    CANCELLED: 'Annulé',
  };
  return labels[status] || status;
}

/**
 * Truncate text
 */
export function truncate(text: string, length: number = 100): string {
  if (text.length <= length) return text;
  return text.substring(0, length) + '...';
}

/**
 * Get initials from name
 */
export function getInitials(name: string): string {
  return name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .substring(0, 2);
}

/**
 * Validate email
 */
export function isValidEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

/**
 * Get error message from error object
 */
export function getErrorMessage(error: any, defaultMessage: string = 'Une erreur est survenue'): string {
  if (typeof error === 'string') return error;
  if (error?.message) return error.message;
  if (error?.error) return error.error;
  return defaultMessage;
}

/**
 * Debounce function
 */
export function debounce<T extends (...args: any[]) => any>(
  func: T,
  wait: number
): (...args: Parameters<T>) => void {
  let timeout: ReturnType<typeof setTimeout> | null = null;
  return function executedFunction(...args: Parameters<T>) {
    const later = () => {
      if (timeout) clearTimeout(timeout);
      func(...args);
    };
    if (timeout) clearTimeout(timeout);
    timeout = setTimeout(later, wait);
  };
}

/**
 * Calculate ROI
 */
export function calculateROI(investment: number, returns: number): number {
  return ((returns - investment) / investment) * 100;
}

/**
 * Check if project is eco-friendly (based on category or other criteria)
 */
export function isEcoFriendly(project: any): boolean {
  const ecoCategories = ['agriculture', 'energie', 'environnement', 'recyclage'];
  return ecoCategories.includes(project.category?.toLowerCase());
}

/**
 * Get full image URL for backend images
 */
export function getImageUrl(imageUrl?: string): string {
  if (!imageUrl) return '/placeholder-project.jpg';
  
  // If it's already a full URL, return as is
  if (imageUrl.startsWith('http')) {
    return imageUrl;
  }
  
  // Les anciennes images temporaires /uploads ne doivent plus produire de lien cassé.
  if (imageUrl.startsWith('/uploads/')) {
    return 'https://images.unsplash.com/photo-1497436072909-f5e4be0bb5e1?auto=format&fit=crop&w=1200&q=80';
  }
  
  // If it's a relative path, prepend the API URL
  if (imageUrl.startsWith('/')) {
    const apiUrl = process.env.NEXT_PUBLIC_API_URL || '/api';
    return `${apiUrl}${imageUrl}`;
  }
  
  return imageUrl;
}

