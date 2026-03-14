'use client';

import React from 'react';
import { motion } from 'framer-motion';

type RiskLevel = 'VERY_LOW' | 'LOW' | 'MODERATE' | 'HIGH' | 'VERY_HIGH';
type Size = 'sm' | 'md' | 'lg';

interface RiskIndicatorProps {
  level?: RiskLevel | null;
  showLabel?: boolean;
  size?: Size;
}

const riskConfig: Record<
  RiskLevel,
  { label: string; color: string; bgColor: string; textColor: string; borderColor: string }
> = {
  VERY_LOW: {
    label: 'Très faible risque',
    color: 'text-green-700',
    bgColor: 'bg-green-100',
    textColor: 'text-green-700',
    borderColor: 'border-green-300',
  },
  LOW: {
    label: 'Risque faible',
    color: 'text-emerald-600',
    bgColor: 'bg-emerald-100',
    textColor: 'text-emerald-600',
    borderColor: 'border-emerald-300',
  },
  MODERATE: {
    label: 'Risque moyen',
    color: 'text-yellow-600',
    bgColor: 'bg-yellow-100',
    textColor: 'text-yellow-600',
    borderColor: 'border-yellow-300',
  },
  HIGH: {
    label: 'Risque élevé',
    color: 'text-orange-600',
    bgColor: 'bg-orange-100',
    textColor: 'text-orange-600',
    borderColor: 'border-orange-300',
  },
  VERY_HIGH: {
    label: 'Très haut risque',
    color: 'text-red-700',
    bgColor: 'bg-red-100',
    textColor: 'text-red-700',
    borderColor: 'border-red-300',
  },
};

const sizeConfig: Record<Size, { badge: string; text: string }> = {
  sm: {
    badge: 'w-6 h-6 text-xs',
    text: 'text-xs',
  },
  md: {
    badge: 'w-8 h-8 text-sm',
    text: 'text-sm',
  },
  lg: {
    badge: 'w-12 h-12 text-base',
    text: 'text-base',
  },
};

const getIcon = (level: RiskLevel): string => {
  switch (level) {
    case 'VERY_LOW':
    case 'LOW':
      return '↓';
    case 'MODERATE':
      return '→';
    case 'HIGH':
    case 'VERY_HIGH':
      return '↑';
    default:
      return '?';
  }
};

export function RiskIndicator({
  level = 'MODERATE',
  showLabel = false,
  size = 'md',
}: RiskIndicatorProps) {
  if (!level) return null;

  const config = riskConfig[level] || riskConfig.MODERATE;
  const sizes = sizeConfig[size];

  return (
    <motion.div
      initial={{ scale: 0.8, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ duration: 0.3 }}
      className="flex items-center gap-2"
    >
      <div
        className={`${sizes.badge} ${config.bgColor} rounded-full flex items-center justify-center font-bold ${config.textColor} border-2 ${config.borderColor} flex-shrink-0`}
        title={config.label}
      >
        {getIcon(level)}
      </div>
      {showLabel && (
        <span className={`font-semibold ${config.textColor} ${sizes.text}`}>
          {config.label}
        </span>
      )}
    </motion.div>
  );
}
