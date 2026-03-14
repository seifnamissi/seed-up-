import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import type { RiskLevel } from '@types/project';

interface RiskIndicatorProps {
  riskLevel?: RiskLevel;
  showLabel?: boolean;
  size?: 'small' | 'medium' | 'large';
}

const getRiskColor = (level: string): { primary: string; light: string } => {
  switch (level) {
    case 'VERY_LOW':
      return { primary: '#10b981', light: '#d1fae5' };
    case 'LOW':
      return { primary: '#3b82f6', light: '#dbeafe' };
    case 'MODERATE':
      return { primary: '#f59e0b', light: '#fef3c7' };
    case 'HIGH':
      return { primary: '#ef4444', light: '#fee2e2' };
    case 'VERY_HIGH':
      return { primary: '#7f1d1d', light: '#fee2e2' };
    default:
      return { primary: '#6b7280', light: '#f3f4f6' };
  }
};

const getRiskLabel = (level: string): string => {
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

const getRiskPercentage = (level: string): number => {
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
    barHeight: 6,
    labelSize: 12,
    gap: 6,
  },
  medium: {
    barHeight: 8,
    labelSize: 14,
    gap: 8,
  },
  large: {
    barHeight: 10,
    labelSize: 16,
    gap: 10,
  },
};

export const RiskIndicator: React.FC<RiskIndicatorProps> = ({
  riskLevel = 'MODERATE',
  showLabel = true,
  size = 'medium',
}) => {
  const color = getRiskColor(riskLevel);
  const percentage = getRiskPercentage(riskLevel);
  const label = getRiskLabel(riskLevel);
  const styles = sizeStyles[size];

  return (
    <View style={[StyleSheet.create({
      container: {
        backgroundColor: 'transparent',
        borderRadius: 6,
        padding: 8,
      },
    }).container]}>
      {showLabel && (
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: styles.gap, alignItems: 'center' }}>
          <Text style={{ fontSize: styles.labelSize - 1, fontWeight: '500', color: '#6b7280' }}>
            Risque
          </Text>
          <Text style={{ fontSize: styles.labelSize - 1, fontWeight: '600', color: color.primary }}>
            {label}
          </Text>
        </View>
      )}
      <View style={{
        width: '100%',
        height: styles.barHeight - 2,
        backgroundColor: '#f3f4f6',
        borderRadius: styles.barHeight / 2,
        overflow: 'hidden',
      }}>
        <LinearGradient
          colors={[color.primary, color.primary]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={{
            width: `${percentage}%`,
            height: '100%',
          }}
        />
      </View>
    </View>
  );
};

export default RiskIndicator;
