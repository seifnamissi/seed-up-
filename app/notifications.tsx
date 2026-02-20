
import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { Stack, useRouter } from 'expo-router';
import { colors, commonStyles } from '@/styles/commonStyles';
import { IconSymbol } from '@/components/IconSymbol';
import { api } from '@/utils/api';

interface Notification {
  id: string;
  type: 'investment' | 'project' | 'system' | 'payment';
  title: string;
  message: string;
  timestamp: string;
  read: boolean;
  icon: string;
  iconColor: string;
}

const mockNotifications: Notification[] = [
  {
    id: '1',
    type: 'investment',
    title: 'Investissement réussi',
    message: 'Votre investissement de 500 TND dans "Ferme Solaire Sousse" a été confirmé.',
    timestamp: '2026-01-21T10:30:00',
    read: false,
    icon: 'checkmark.circle.fill',
    iconColor: colors.success,
  },
  {
    id: '2',
    type: 'project',
    title: 'Nouveau projet disponible',
    message: 'Un nouveau projet "Restaurant Bio Tunis" correspond à vos intérêts.',
    timestamp: '2026-01-21T09:15:00',
    read: false,
    icon: 'lightbulb.fill',
    iconColor: colors.primary,
  },
  {
    id: '3',
    type: 'payment',
    title: 'Dividende reçu',
    message: 'Vous avez reçu 125 TND de dividendes de "Startup Tech Sfax".',
    timestamp: '2026-01-20T16:45:00',
    read: false,
    icon: 'banknote',
    iconColor: colors.accent,
  },
  {
    id: '4',
    type: 'project',
    title: 'Objectif atteint',
    message: 'Le projet "Ferme Solaire Sousse" a atteint 100% de son objectif!',
    timestamp: '2026-01-20T14:20:00',
    read: true,
    icon: 'chart.line.uptrend.xyaxis',
    iconColor: colors.success,
  },
  {
    id: '5',
    type: 'system',
    title: 'Mise à jour du profil',
    message: 'Votre CIN a été vérifié avec succès.',
    timestamp: '2026-01-19T11:00:00',
    read: true,
    icon: 'checkmark.seal.fill',
    iconColor: colors.primary,
  },
  {
    id: '6',
    type: 'payment',
    title: 'Rechargement confirmé',
    message: 'Votre solde a été rechargé de 1000 TND.',
    timestamp: '2026-01-19T09:30:00',
    read: true,
    icon: 'creditcard.fill',
    iconColor: colors.accent,
  },
];

export default function NotificationsScreen() {
  const router = useRouter();
  const [notifications, setNotifications] = useState<Notification[]>(mockNotifications);
  const [filter, setFilter] = useState<'all' | 'unread'>('all');
  const [loading, setLoading] = useState(true);

  // Fetch notifications from API
  useEffect(() => {
    fetchNotifications();
  }, []);

  const fetchNotifications = async () => {
    try {
      setLoading(true);
      console.log('Fetching notifications from API...');
      
      const response = await api.get('/notifications');
      console.log('Notifications API response:', response);
      
      if (response && Array.isArray(response)) {
        // Transform backend notifications to app format
        const transformedNotifications: Notification[] = response.map((n: any) => {
          // Determine type and icon based on notification type/message
          let type: 'investment' | 'project' | 'system' | 'payment' = 'system';
          let icon = 'bell.fill';
          let iconColor = colors.primary;

          if (n.type === 'PAYMENT' || n.message?.includes('payment') || n.message?.includes('dividende')) {
            type = 'payment';
            icon = 'creditcard.fill';
            iconColor = colors.accent;
          } else if (n.type === 'INVESTMENT' || n.message?.includes('investment') || n.message?.includes('investissement')) {
            type = 'investment';
            icon = 'checkmark.circle.fill';
            iconColor = colors.success;
          } else if (n.type === 'PROJECT' || n.message?.includes('project') || n.message?.includes('projet')) {
            type = 'project';
            icon = 'lightbulb.fill';
            iconColor = colors.primary;
          }

          return {
            id: n.id,
            type,
            title: n.title || 'Notification',
            message: n.message || n.content || '',
            timestamp: n.createdAt || new Date().toISOString(),
            read: n.read || false,
            icon,
            iconColor,
          };
        });
        
        console.log('Transformed notifications:', transformedNotifications);
        setNotifications(transformedNotifications.length > 0 ? transformedNotifications : mockNotifications);
      } else {
        console.log('No notifications from API, using mock data');
        setNotifications(mockNotifications);
      }
    } catch (error) {
      console.error('Failed to fetch notifications:', error);
      console.log('Using mock notifications as fallback');
      setNotifications(mockNotifications);
    } finally {
      setLoading(false);
    }
  }

  const unreadCount = notifications.filter((n) => !n.read).length;

  const filteredNotifications = notifications.filter((n) => 
    filter === 'all' ? true : !n.read
  );

  const markAsRead = (id: string) => {
    setNotifications(notifications.map((n) => 
      n.id === id ? { ...n, read: true } : n
    ));
  };

  const markAllAsRead = () => {
    setNotifications(notifications.map((n) => ({ ...n, read: true })));
  };

  const getTimeAgo = (timestamp: string) => {
    const now = new Date();
    const notifTime = new Date(timestamp);
    const diffMs = now.getTime() - notifTime.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 60) {
      return `Il y a ${diffMins} min`;
    } else if (diffHours < 24) {
      return `Il y a ${diffHours}h`;
    } else if (diffDays === 1) {
      return 'Hier';
    } else {
      return `Il y a ${diffDays} jours`;
    }
  };

  return (
    <>
      <Stack.Screen
        options={{
          headerShown: false,
        }}
      />
      <View style={[commonStyles.container, styles.container]}>
        <View style={styles.header}>
          <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
            <IconSymbol name="chevron.left" size={24} color={colors.text} />
          </TouchableOpacity>
          <View style={styles.headerCenter}>
            <Text style={styles.headerTitle}>Notifications</Text>
            {unreadCount > 0 && (
              <View style={styles.headerBadge}>
                <Text style={styles.headerBadgeText}>{unreadCount}</Text>
              </View>
            )}
          </View>
          <TouchableOpacity 
            style={styles.refreshButton} 
            onPress={fetchNotifications}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator size="small" color={colors.primary} />
            ) : (
              <IconSymbol name="arrow.clockwise" size={20} color={colors.primary} />
            )}
          </TouchableOpacity>
        </View>

        <View style={styles.filterContainer}>
          <TouchableOpacity
            style={[styles.filterButton, filter === 'all' && styles.filterButtonActive]}
            onPress={() => setFilter('all')}
          >
            <Text style={[styles.filterText, filter === 'all' && styles.filterTextActive]}>
              Toutes ({notifications.length})
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.filterButton, filter === 'unread' && styles.filterButtonActive]}
            onPress={() => setFilter('unread')}
          >
            <Text style={[styles.filterText, filter === 'unread' && styles.filterTextActive]}>
              Non lues ({unreadCount})
            </Text>
          </TouchableOpacity>
        </View>

        <ScrollView
          style={styles.content}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {filteredNotifications.length === 0 ? (
            <View style={styles.emptyState}>
              <IconSymbol name="bell.slash" size={64} color={colors.textSecondary} />
              <Text style={styles.emptyText}>Aucune notification</Text>
              <Text style={styles.emptySubtext}>
                Vous êtes à jour avec toutes vos notifications
              </Text>
            </View>
          ) : (
            filteredNotifications.map((notification) => (
              <TouchableOpacity
                key={notification.id}
                style={[
                  styles.notificationCard,
                  !notification.read && styles.notificationCardUnread,
                ]}
                onPress={() => markAsRead(notification.id)}
                activeOpacity={0.7}
              >
                <View style={[styles.iconContainer, { backgroundColor: `${notification.iconColor}20` }]}>
                  <IconSymbol name={notification.icon as any} size={24} color={notification.iconColor} />
                </View>
                <View style={styles.notificationContent}>
                  <View style={styles.notificationHeader}>
                    <Text style={styles.notificationTitle}>{notification.title}</Text>
                    {!notification.read && <View style={styles.unreadDot} />}
                  </View>
                  <Text style={styles.notificationMessage}>{notification.message}</Text>
                  <Text style={styles.notificationTime}>{getTimeAgo(notification.timestamp)}</Text>
                </View>
              </TouchableOpacity>
            ))
          )}
        </ScrollView>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.background,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: Platform.OS === 'ios' ? 60 : 40,
    paddingBottom: 16,
    paddingHorizontal: 16,
    backgroundColor: colors.background,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  refreshButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerCenter: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.text,
  },
  headerBadge: {
    backgroundColor: colors.danger,
    borderRadius: 10,
    minWidth: 20,
    height: 20,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  headerBadgeText: {
    color: colors.card,
    fontSize: 11,
    fontWeight: '700',
  },
  filterContainer: {
    flexDirection: 'row',
    gap: 12,
    paddingHorizontal: 16,
    marginBottom: 16,
  },
  filterButton: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 12,
    backgroundColor: colors.card,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  filterButtonActive: {
    backgroundColor: colors.primary,
    borderColor: colors.accent,
  },
  filterText: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.text,
  },
  filterTextActive: {
    color: colors.card,
  },
  content: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingBottom: 120,
  },
  notificationCard: {
    flexDirection: 'row',
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    gap: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  notificationCardUnread: {
    backgroundColor: colors.highlight,
    borderWidth: 2,
    borderColor: colors.primary,
  },
  iconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  notificationContent: {
    flex: 1,
  },
  notificationHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  notificationTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.text,
    flex: 1,
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.primary,
  },
  notificationMessage: {
    fontSize: 14,
    color: colors.textSecondary,
    lineHeight: 20,
    marginBottom: 8,
  },
  notificationTime: {
    fontSize: 12,
    color: colors.textSecondary,
    fontWeight: '500',
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 80,
  },
  emptyText: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.text,
    marginTop: 16,
    marginBottom: 8,
  },
  emptySubtext: {
    fontSize: 14,
    color: colors.textSecondary,
    textAlign: 'center',
  },
});
