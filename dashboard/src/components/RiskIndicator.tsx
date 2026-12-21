import React from 'react';
import type { RiskLevel } from '../types/index';

interface RiskIndicatorProps {
  riskLevel?: RiskLevel;
  showLabel?: boolean;
  size?: 'small' | 'medium' | 'large';
}

export const RiskIndicator: React.FC<RiskIndicatorProps> = ({
  riskLevel = 'MODERATE',
  showLabel = true,
  size = 'medium',
}) => {
  const getRiskColor = (level: RiskLevel) => {
    switch (level) {
      case 'VERY_LOW':
        return '#10b981'; // Green
      case 'LOW':
        return '#3b82f6'; // Blue
      case 'MODERATE':
        return '#f59e0b'; // Amber
      case 'HIGH':
        return '#ef4444'; // Red
      case 'VERY_HIGH':
        return '#7f1d1d'; // Dark red
      default:
        return '#6b7280'; // Gray
    }
  };

  const getRiskLabel = (level: RiskLevel) => {
    switch (level) {
      case 'VERY_LOW':
        return 'Très Faible';
      case 'LOW':
        return 'Faible';
      case 'MODERATE':
        return 'Modéré';
      case 'HIGH':
        return 'Élevé';
      case 'VERY_HIGH':
        return 'Très Élevé';
      default:
        return 'Non défini';
    }
  };

  const getRiskPercentage = (level: RiskLevel): number => {
    switch (level) {
      case 'VERY_LOW':
        return 10;
      case 'LOW':
        return 25;
      case 'MODERATE':
        return 50;
      case 'HIGH':
        return 75;
      case 'VERY_HIGH':
        return 95;
      default:
        return 0;
    }
  };

  const sizeStyles = {
    small: {
      container: 'h-1.5',
      label: 'text-xs',
      wrapper: 'gap-1',
    },
    medium: {
      container: 'h-2',
      label: 'text-sm',
      wrapper: 'gap-2',
    },
    large: {
      container: 'h-3',
      label: 'text-base',
      wrapper: 'gap-2',
    },
  };

  const color = getRiskColor(riskLevel);
  const percentage = getRiskPercentage(riskLevel);
  const label = getRiskLabel(riskLevel);
  const styles = sizeStyles[size];

  return (
    <div className={`flex flex-col ${styles.wrapper}`}>
      {showLabel && (
        <div className="flex justify-between items-center">
          <span className={`font-medium text-gray-700 ${styles.label}`}>
            Niveau de Risque
          </span>
          <span className={`font-semibold ${styles.label}`} style={{ color }}>
            {label}
          </span>
        </div>
      )}
      <div className={`w-full bg-gray-200 rounded-full overflow-hidden ${styles.container}`}>
        <div
          className={`${styles.container} rounded-full transition-all duration-300 ease-out`}
          style={{
            width: `${percentage}%`,
            backgroundColor: color,
          }}
        />
      </div>
    </div>
  );
};

export default RiskIndicator;
