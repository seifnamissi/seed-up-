
import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, Image, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { Project } from '@/types/project';
import { colors, radius, shadows, spacing } from '@/styles/commonStyles';
import { IconSymbol } from './IconSymbol';
import { api } from '@/utils/api';

interface ProjectCardProps {
  project: Project;
  isInitiallyLiked?: boolean;
  onLikeToggle?: (projectId: string, isLiked: boolean) => void;
}

export default function ProjectCard({ project, isInitiallyLiked, onLikeToggle }: ProjectCardProps) {
  const router = useRouter();
  const progress = (project.currentAmount / project.goalAmount) * 100;
  const [isLiked, setIsLiked] = useState(Boolean(project.isLiked ?? isInitiallyLiked));

  useEffect(() => {
    setIsLiked(Boolean(project.isLiked ?? isInitiallyLiked));
  }, [project.isLiked, isInitiallyLiked, project.id]);

  const handleLikePress = async (e: any) => {
    e.stopPropagation();
    const newLikedState = !isLiked;
    setIsLiked(newLikedState);

    try {
      if (newLikedState) {
        await api.post(`/projects/${project.id}/like`, {});
      } else {
        await api.delete(`/projects/${project.id}/like`);
      }
      onLikeToggle?.(project.id, newLikedState);
    } catch (error) {
      console.error('Failed to toggle like:', error);
      setIsLiked(!newLikedState);
    }
  };

  const getCategoryIcon = (category: string) => {
    const icons: Record<string, string> = {
      immobilier: '🏢',
      innovation: '💡',
      agriculture: '🌱',
      energie: '⚡',
      commerce: '🛍️',
      sante: '❤️',
    };
    return icons[category] || '🌍';
  };

  return (
    <TouchableOpacity
      style={styles.card}
      onPress={() => router.push(`/project/${project.id}`)}
      activeOpacity={0.8}
    >
      <View style={styles.mediaWrap}>
        <Image source={{ uri: project.imageUrl }} style={styles.image} />
        <TouchableOpacity style={styles.likeButton} onPress={handleLikePress}>
          <IconSymbol
            name={isLiked ? 'heart.fill' : 'heart'}
            size={20}
            color={isLiked ? colors.error : colors.card}
          />
        </TouchableOpacity>
      </View>

      <View style={styles.content}>
        <View style={styles.topRow}>
          <View style={[styles.badge, styles.categoryBadge]}>
            <Text style={styles.badgeText}>
              {getCategoryIcon(project.category)} {project.category}
            </Text>
          </View>
          <Text style={styles.roiText}>{project.estimatedReturn}% yield</Text>
        </View>

        <Text style={styles.title} numberOfLines={2}>
          {project.title}
        </Text>
        <Text style={styles.description} numberOfLines={2}>
          {project.description}
        </Text>

        <Text style={styles.locationText}>📍 {project.location ? project.location.split(',')[0] : 'Tunisie'}</Text>

        <View style={styles.stats}>
          <View style={styles.statItem}>
            <Text style={styles.statLabel}>Collecte</Text>
            <Text style={styles.statValue}>{Math.round(progress)}%</Text>
          </View>
          <View style={styles.statItemRight}>
            <Text style={styles.statLabel}>Montant</Text>
            <Text style={styles.statValue}>{project.goalAmount.toLocaleString()} TND</Text>
          </View>
        </View>

        <View style={styles.progressContainer}>
          <View style={styles.progressBar}>
            <View style={[styles.progressFill, { width: `${Math.min(progress, 100)}%` }]} />
          </View>
        </View>

        <View style={styles.footer}>
          <View style={styles.footerItem}>
            <IconSymbol name="person.2.fill" size={16} color={colors.textSecondary} />
            <Text style={styles.footerText}>{project.investorCount} investisseurs</Text>
          </View>
          {project.isSpecial ? (
            <View style={styles.footerItem}>
              <IconSymbol name="chart.bar.fill" size={16} color={colors.accent} />
              <Text style={[styles.footerText, { color: colors.accent }]}> 
                {project.minRate ?? 0}% - {project.maxRate ?? 0}% taux
              </Text>
            </View>
          ) : (
            <View style={styles.footerItem}>
              <IconSymbol name="chart.line.uptrend.xyaxis" size={16} color={colors.success} />
              <Text style={[styles.footerText, { color: colors.success }]}> 
                {project.currentAmount.toLocaleString()} TND
              </Text>
            </View>
          )}
        </View>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.xl,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.soft,
  },
  mediaWrap: {
    position: 'relative',
    margin: spacing.sm,
    borderRadius: radius.lg,
    overflow: 'hidden',
  },
  image: {
    width: '100%',
    height: 160,
    backgroundColor: colors.highlight,
  },
  likeButton: {
    position: 'absolute',
    top: 10,
    right: 10,
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 2,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.pill,
  },
  categoryBadge: {
    backgroundColor: colors.primary,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.card,
  },
  roiText: {
    fontSize: 13,
    fontWeight: '800',
    color: colors.accent,
  },
  content: {
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.md,
  },
  title: {
    fontSize: 24,
    fontWeight: '800',
    color: colors.text,
    marginBottom: 6,
  },
  description: {
    fontSize: 14,
    color: colors.textSecondary,
    lineHeight: 19,
    marginBottom: 8,
  },
  locationText: {
    fontSize: 12,
    color: colors.textSecondary,
    fontWeight: '600',
    marginBottom: 12,
  },
  stats: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  statItem: {
    flex: 1,
  },
  statItemRight: {
    alignItems: 'flex-end',
    flex: 1,
  },
  statLabel: {
    fontSize: 11,
    color: colors.textSecondary,
    marginBottom: 2,
    fontWeight: '600',
  },
  statValue: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.text,
  },
  progressContainer: {
    marginBottom: 12,
  },
  progressBar: {
    width: '100%',
    height: 7,
    backgroundColor: colors.highlight,
    borderRadius: 999,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: colors.accent,
    borderRadius: 999,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  footerItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  footerText: {
    fontSize: 12,
    color: colors.textSecondary,
    fontWeight: '700',
  },
});
