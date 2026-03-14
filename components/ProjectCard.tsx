
import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, Image, TouchableOpacity, Dimensions } from 'react-native';
import { useRouter } from 'expo-router';
import { Project } from '@/types/project';
import { colors } from '@/styles/commonStyles';
import { IconSymbol } from './IconSymbol';
import { api } from '@/utils/api';

interface ProjectCardProps {
  project: Project;
  isInitiallyLiked?: boolean;
  onLikeToggle?: (projectId: string, isLiked: boolean) => void;
}

const { width } = Dimensions.get('window');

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
      <Image source={{ uri: project.imageUrl }} style={styles.image} />
      
      <TouchableOpacity style={styles.likeButton} onPress={handleLikePress}>
        <IconSymbol
          name={isLiked ? 'heart.fill' : 'heart'}
          size={24}
          color={isLiked ? colors.error : colors.card}
        />
      </TouchableOpacity>
      
      <View style={styles.badges}>
        <View style={[styles.badge, { backgroundColor: colors.primary }]}>
          <Text style={styles.badgeText}>
            {getCategoryIcon(project.category)} {project.category}
          </Text>
        </View>
        <View style={[styles.badge, { backgroundColor: colors.accent }]}>
          <Text style={styles.badgeText}>📍 {project.location ? project.location.split(',')[0] : 'Location TBD'}</Text>
        </View>
      </View>

      <View style={styles.content}>
        <Text style={styles.title} numberOfLines={2}>
          {project.title}
        </Text>
        <Text style={styles.description} numberOfLines={2}>
          {project.description}
        </Text>

        <View style={styles.stats}>
          <View style={styles.statItem}>
            <Text style={styles.statLabel}>Objectif</Text>
            <Text style={styles.statValue}>{project.goalAmount.toLocaleString()} TND</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={styles.statLabel}>Collecté</Text>
            <Text style={styles.statValue}>{project.currentAmount.toLocaleString()} TND</Text>
          </View>
        </View>

        <View style={styles.progressContainer}>
          <View style={styles.progressBar}>
            <View style={[styles.progressFill, { width: `${Math.min(progress, 100)}%` }]} />
          </View>
          <Text style={styles.progressText}>{progress.toFixed(1)}%</Text>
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
                +{project.estimatedReturn}% retour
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
    borderRadius: 16,
    marginBottom: 16,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  image: {
    width: '100%',
    height: 200,
    backgroundColor: colors.highlight,
  },
  likeButton: {
    position: 'absolute',
    top: 12,
    right: 12,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 10,
  },
  badges: {
    position: 'absolute',
    top: 12,
    left: 12,
    right: 12,
    flexDirection: 'row',
    gap: 8,
  },
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 20,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.card,
  },
  content: {
    padding: 16,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.text,
    marginBottom: 8,
  },
  description: {
    fontSize: 14,
    color: colors.textSecondary,
    lineHeight: 20,
    marginBottom: 16,
  },
  stats: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  statItem: {
    flex: 1,
  },
  statLabel: {
    fontSize: 12,
    color: colors.textSecondary,
    marginBottom: 4,
  },
  statValue: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.text,
  },
  progressContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    gap: 12,
  },
  progressBar: {
    flex: 1,
    height: 8,
    backgroundColor: colors.highlight,
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: colors.primary,
    borderRadius: 4,
  },
  progressText: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.primary,
    minWidth: 50,
    textAlign: 'right',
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
    fontSize: 13,
    color: colors.textSecondary,
    fontWeight: '500',
  },
});
