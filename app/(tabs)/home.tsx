
import React, { useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Platform,
} from 'react-native';
import { Stack, useRouter } from 'expo-router';
import { useFocusEffect } from '@react-navigation/native';
import { colors, commonStyles } from '@/styles/commonStyles';
import { IconSymbol } from '@/components/IconSymbol';
import ProjectCard from '@/components/ProjectCard';
import { api } from '@/utils/api';
import { LinearGradient } from 'expo-linear-gradient';
import { useAuth } from '@/contexts/AuthContext';

const categories = [
  { id: 'tous', label: 'Tous', icon: '🌍' },
  { id: 'immobilier', label: 'Immobilier', icon: '🏢' },
  { id: 'innovation', label: 'Innovation', icon: '💡' },
  { id: 'agriculture', label: 'Agriculture', icon: '🌱' },
  { id: 'energie', label: 'Énergie', icon: '⚡' },
  { id: 'commerce', label: 'Commerce', icon: '🛍️' },
  { id: 'sante', label: 'Santé', icon: '❤️' },
];

export default function HomeScreen() {
  const router = useRouter();
  const { isPorteur } = useAuth();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('tous');
  const [projects, setProjects] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [likedIds, setLikedIds] = useState<string[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const refreshInProgressRef = useRef(false);
  const lastRefreshAtRef = useRef(0);

  const loadUnreadNotifications = React.useCallback(async () => {
    try {
      const notifications = await api.get('/notifications');
      if (Array.isArray(notifications)) {
        const unread = notifications.filter((n: any) => !n.isRead).length;
        setUnreadCount(unread);
      }
    } catch (error) {
      console.error('Failed to load notifications:', error);
    }
  }, []);

  const loadProjects = React.useCallback(async () => {
    try {
      setIsLoading(true);
      const [projectsResult, likesResult] = await Promise.allSettled([
        api.get('/projects', { skipAuth: true }),
        api.get('/projects/likes/user'),
      ]);

      const response = projectsResult.status === 'fulfilled' ? projectsResult.value : null;
      const likedProjects = likesResult.status === 'fulfilled' ? likesResult.value : [];
      const likedProjectIds = Array.isArray(likedProjects)
        ? likedProjects.map((p: any) => p.id)
        : [];

      setLikedIds(likedProjectIds);

      if (response && Array.isArray(response)) {
        const likedSet = new Set(likedProjectIds);
        // Map backend projects to Project type
        const backendProjects = response.map((p: any) => {
          // Ensure imageUrl is a full URL
          let imageUrl = p.imageUrl || 'https://images.unsplash.com/photo-1560472355-536de3962603?w=800';
          if (imageUrl && !imageUrl.startsWith('http')) {
            // Use the exported BASE_URL from api
            imageUrl = `${api.defaults.baseURL}${imageUrl}`;
          }
          
          return {
            id: p.id,
            title: p.title,
            description: p.description,
            category: p.category || 'commerce',
            location: p.location || 'Tunisie',
            imageUrl: imageUrl,
            goalAmount: p.goalAmount || p.fundingTarget,
            currentAmount: p.currentAmount || p.amountCollected || 0,
            investorCount: p.investorCount || 0,
            estimatedReturn: p.estimatedReturn || p.interestRate || 10,
            deadline: p.deadline || new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString(),
            status: p.status === 'ACTIVE' ? 'active' : p.status === 'FUNDED' ? 'completed' : 'pending',
            owner: p.owner || { name: 'Porteur', avatar: '', bio: '', cin: '' },
            risks: p.risks || [],
            minimumInvestment: p.minimumInvestment || 500,
            isLiked: likedSet.has(p.id),
          };
        });
        setProjects(backendProjects);
      } else {
        setProjects([]);
      }
    } catch (error) {
      console.error('Failed to load projects:', error);
      setProjects([]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const refreshHomeData = React.useCallback(async () => {
    const now = Date.now();
    if (refreshInProgressRef.current) return;
    if (now - lastRefreshAtRef.current < 1000) return;

    refreshInProgressRef.current = true;
    try {
      await Promise.all([loadProjects(), loadUnreadNotifications()]);
      lastRefreshAtRef.current = Date.now();
    } finally {
      refreshInProgressRef.current = false;
    }
  }, [loadProjects, loadUnreadNotifications]);

  // Reload projects when screen comes into focus
  useFocusEffect(
    React.useCallback(() => {
      refreshHomeData();
      return undefined;
    }, [refreshHomeData])
  );

  const filteredProjects = projects.filter((project) => {
    const matchesSearch = project.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      project.description.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = selectedCategory === 'tous' || project.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  return (
    <>
      <Stack.Screen
        options={{
          headerShown: false,
        }}
      />
      <View style={[commonStyles.container, styles.container]}>
        <View style={styles.topBar}>
          <View style={styles.brandWrap}>
            <View style={styles.avatarDot} />
            <Text style={styles.brandText}>Seedup Editorial</Text>
          </View>
          <TouchableOpacity 
            style={styles.notificationButtonTop}
            onPress={() => router.push('/notifications')}
          >
            <IconSymbol name="bell.fill" size={20} color={colors.primary} />
            {unreadCount > 0 && (
              <View style={styles.notificationBadge}>
                <Text style={styles.notificationBadgeText}>{unreadCount}</Text>
              </View>
            )}
          </TouchableOpacity>
        </View>

        <LinearGradient
          colors={[colors.primary, colors.navySoft]}
          style={styles.header}
        >
          <View style={styles.headerContent}>
            <View style={{ flex: 1 }}>
              <Text style={styles.headerTitle}>Seedup</Text>
              <Text style={styles.headerSubtitle}>
                {isPorteur ? 'Pilotez vos projets et suivez leur evolution' : 'Investissez dans l&apos;avenir de la Tunisie'}
              </Text>
            </View>
            <View style={styles.performanceBadge}>
              <IconSymbol name="arrow.up.right" size={16} color={colors.card} />
              <Text style={styles.performanceText}>+24%</Text>
            </View>
          </View>

          <View style={styles.searchContainer}>
            <IconSymbol name="magnifyingglass" size={20} color={colors.textSecondary} />
            <TextInput
              style={styles.searchInput}
              placeholder={isPorteur ? 'Rechercher parmi vos projets...' : 'Rechercher un projet...'}
              placeholderTextColor={colors.textSecondary}
              value={searchQuery}
              onChangeText={setSearchQuery}
            />
          </View>
        </LinearGradient>

        {isPorteur ? (
          <View style={styles.ownerQuickWrap}>
            <TouchableOpacity style={styles.ownerQuickButton} onPress={() => router.push('/soumettre-projet')}>
              <IconSymbol name="briefcase.fill" size={18} color={colors.card} />
              <Text style={styles.ownerQuickButtonText}>Soumettre un projet</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.categoriesContainer}
            contentContainerStyle={styles.categoriesContent}
          >
            {categories.map((category) => (
              <TouchableOpacity
                key={category.id}
                style={[
                  styles.categoryButton,
                  selectedCategory === category.id && styles.categoryButtonActive,
                ]}
                onPress={() => setSelectedCategory(category.id)}
              >
                <Text style={styles.categoryIcon}>{category.icon}</Text>
                <Text
                  style={[
                    styles.categoryLabel,
                    selectedCategory === category.id && styles.categoryLabelActive,
                  ]}
                >
                  {category.label}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        )}

        <ScrollView
          style={styles.projectsList}
          contentContainerStyle={styles.projectsContent}
          showsVerticalScrollIndicator={false}
        >
          {isLoading && (
            <Text style={styles.loadingText}>Actualisation des projets...</Text>
          )}
          <Text style={styles.sectionTitle}>
            {filteredProjects.length} {isPorteur ? 'projet' : 'projet'}{filteredProjects.length > 1 ? 's' : ''} {isPorteur ? 'a suivre' : 'disponible'}{filteredProjects.length > 1 ? 's' : ''}
          </Text>
          {filteredProjects.map((project) => (
            <ProjectCard
              key={project.id}
              project={project}
              isInitiallyLiked={likedIds.includes(project.id)}
              onLikeToggle={loadProjects}
            />
          ))}
        </ScrollView>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.background,
  },
  topBar: {
    paddingTop: Platform.OS === 'ios' ? 56 : 34,
    paddingHorizontal: 16,
    paddingBottom: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  brandWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  avatarDot: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: colors.primary,
    borderWidth: 2,
    borderColor: '#BFD4FF',
  },
  brandText: {
    fontSize: 24,
    fontWeight: '800',
    color: colors.primary,
  },
  header: {
    marginHorizontal: 12,
    paddingTop: 18,
    paddingBottom: 18,
    paddingHorizontal: 16,
    borderRadius: 28,
    borderWidth: 1,
    borderColor: '#2537AB',
    shadowColor: '#0C1248',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.18,
    shadowRadius: 18,
    elevation: 8,
  },
  headerContent: {
    flexDirection: 'row',
    justifyContent: 'flex-start',
    alignItems: 'flex-start',
    marginBottom: 16,
    gap: 12,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: '800',
    color: colors.card,
    marginBottom: 4,
  },
  headerSubtitle: {
    fontSize: 14,
    color: colors.card,
    opacity: 0.9,
  },
  notificationButtonTop: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    borderWidth: 1,
    borderColor: colors.border,
  },
  notificationBadge: {
    position: 'absolute',
    top: -2,
    right: -2,
    backgroundColor: colors.danger,
    borderRadius: 10,
    minWidth: 20,
    height: 20,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: colors.card,
  },
  notificationBadgeText: {
    color: colors.card,
    fontSize: 11,
    fontWeight: '700',
  },
  performanceBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    gap: 4,
  },
  performanceText: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.card,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ECEFFD',
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 13,
    gap: 12,
    borderWidth: 1,
    borderColor: '#D5DBF6',
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    fontWeight: '600',
    color: colors.text,
  },
  categoriesContainer: {
    maxHeight: 64,
    marginTop: 14,
  },
  ownerQuickWrap: {
    marginTop: 16,
    paddingHorizontal: 16,
  },
  ownerQuickButton: {
    backgroundColor: colors.primary,
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  ownerQuickButtonText: {
    color: colors.card,
    fontSize: 14,
    fontWeight: '700',
  },
  categoriesContent: {
    paddingHorizontal: 16,
    gap: 10,
  },
  categoryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ECEBF3',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 999,
    gap: 8,
    borderWidth: 1,
    borderColor: '#E0E4F0',
  },
  categoryButtonActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  categoryIcon: {
    fontSize: 20,
  },
  categoryLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.text,
  },
  categoryLabelActive: {
    color: colors.card,
  },
  projectsList: {
    flex: 1,
  },
  projectsContent: {
    padding: 16,
    paddingBottom: 120,
  },
  loadingText: {
    color: colors.textSecondary,
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 8,
  },
  sectionTitle: {
    fontSize: 34,
    fontWeight: '800',
    color: colors.text,
    marginBottom: 14,
  },
});
