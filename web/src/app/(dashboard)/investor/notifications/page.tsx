'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import {
  ArrowLeft,
  Bell,
  Loader2,
  AlertCircle,
  Trash2,
  Filter,
} from 'lucide-react';
import { notificationsAPI } from '@/lib/api';
import { Notification } from '@/types';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';

type FilterType = 'all' | 'unread' | 'read';

const notificationIcons: Record<string, string> = {
  INVESTMENT: '💰',
  PROJECT: '📋',
  SYSTEM: '⚙️',
  PAYMENT: '💳',
};

export default function NotificationsPage() {
  const [filter, setFilter] = useState<FilterType>('all');
  const queryClient = useQueryClient();

  const { data: notifications = [], isLoading, error } = useQuery({
    queryKey: ['notifications'],
    queryFn: () => notificationsAPI.getNotifications(),
    refetchInterval: 5000,
    refetchIntervalInBackground: true,
    refetchOnMount: 'always',
    refetchOnReconnect: true,
    refetchOnWindowFocus: true,
    retry: 2,
  });

  const markAsReadMutation = useMutation({
    mutationFn: (id: string) => notificationsAPI.markAsRead(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
    onError: () => {
      toast.error('Impossible de marquer la notification');
    },
  });

  const deleteNotificationMutation = useMutation({
    mutationFn: (id: string) => notificationsAPI.deleteNotification(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
      toast.success('Notification supprimée');
    },
    onError: () => {
      toast.error('Impossible de supprimer la notification');
    },
  });

  const filteredNotifications = notifications.filter(
    (n: Notification) => {
      if (filter === 'unread') return !n.isRead;
      if (filter === 'read') return n.isRead;
      return true;
    }
  );

  const unreadCount = notifications.filter((n: Notification) => !n.isRead).length;

  const handleMarkAsRead = (id: string, isRead: boolean) => {
    if (!isRead) {
      markAsReadMutation.mutate(id);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b sticky top-0 z-40">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <Link
            href="/investor"
            className="flex items-center text-gray-600 hover:text-gray-900 transition"
          >
            <ArrowLeft size={20} className="mr-2" />
            Tableau de bord
          </Link>
          <div className="flex items-center gap-2">
            <Bell size={20} />
            <span className="text-sm font-semibold">Notifications</span>
            {unreadCount > 0 && (
              <span className="bg-red-500 text-white text-xs font-bold rounded-full w-6 h-6 flex items-center justify-center">
                {unreadCount}
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Hero */}
        <motion.div
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          className="mb-8"
        >
          <h1 className="text-3xl md:text-4xl font-bold mb-2">Notifications</h1>
          <p className="text-gray-600">
            Restez à jour avec vos investissements et projets.
          </p>
        </motion.div>

        {/* Filters */}
        <motion.div
          initial={{ y: 10, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.05 }}
          className="flex gap-2 mb-8 flex-wrap"
        >
          {(['all', 'unread', 'read'] as FilterType[]).map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition ${
                filter === f
                  ? 'bg-primary text-white'
                  : 'bg-white text-gray-700 hover:bg-gray-100 border'
              }`}
            >
              <Filter size={16} />
              <span className="capitalize">
                {f === 'all'
                  ? 'Tous'
                  : f === 'unread'
                    ? `Non lus (${unreadCount})`
                    : 'Lus'}
              </span>
            </button>
          ))}
        </motion.div>

        {/* Content */}
        {isLoading ? (
          <div className="flex justify-center py-12">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
          </div>
        ) : error ? (
          <motion.div
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            className="bg-red-50 border border-red-200 rounded-lg p-6 flex items-start gap-4"
          >
            <AlertCircle className="text-red-600 flex-shrink-0 mt-1" size={24} />
            <div>
              <h3 className="font-semibold text-red-900 mb-1">Erreur</h3>
              <p className="text-red-800">
                Impossible de charger les notifications.
              </p>
            </div>
          </motion.div>
        ) : filteredNotifications.length === 0 ? (
          <motion.div
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            className="text-center py-12"
          >
            <Bell className="w-12 h-12 mx-auto text-gray-400 mb-4" />
            <h3 className="text-xl font-semibold text-gray-900 mb-2">
              Aucune notification
            </h3>
            <p className="text-gray-600">
              {filter === 'all'
                ? 'Vous êtes à jour!'
                : filter === 'unread'
                  ? 'Aucune notification non lue.'
                  : 'Aucune notification lue.'}
            </p>
          </motion.div>
        ) : (
          <div className="space-y-3">
            <AnimatePresence>
              {filteredNotifications.map(
                (notification: Notification, index: number) => (
                  <NotificationItem
                    key={notification.id}
                    notification={notification}
                    index={index}
                    isMarking={markAsReadMutation.isPending}
                    isDeleting={deleteNotificationMutation.isPending}
                    onMarkAsRead={() =>
                      handleMarkAsRead(notification.id, notification.isRead)
                    }
                    onDelete={() =>
                      deleteNotificationMutation.mutate(notification.id)
                    }
                  />
                )
              )}
            </AnimatePresence>
          </div>
        )}
      </div>
    </div>
  );
}

interface NotificationItemProps {
  notification: Notification;
  index: number;
  isMarking: boolean;
  isDeleting: boolean;
  onMarkAsRead: () => void;
  onDelete: () => void;
}

function NotificationItem({
  notification,
  index,
  isMarking,
  isDeleting,
  onMarkAsRead,
  onDelete,
}: NotificationItemProps) {
  const icon =
    notificationIcons[notification.type as unknown as keyof typeof notificationIcons] || '📢';

  return (
    <motion.div
      initial={{ x: -20, opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      exit={{ x: 20, opacity: 0 }}
      transition={{ delay: index * 0.03 }}
      onClick={onMarkAsRead}
      className={`group p-4 rounded-lg border-2 transition cursor-pointer ${
        !notification.isRead
          ? 'bg-blue-50 border-blue-200 hover:border-blue-300'
          : 'bg-white border-gray-200 hover:border-gray-300'
      }`}
    >
      <div className="flex items-start gap-4">
        {/* Icon */}
        <div className="text-2xl flex-shrink-0 mt-1">{icon}</div>

        {/* Content */}
        <div className="flex-1 min-w-0">
          <h3
            className={`font-semibold ${
              !notification.isRead
                ? 'text-gray-900'
                : 'text-gray-700'
            }`}
          >
            {notification.title}
          </h3>
          <p className="text-gray-600 text-sm mt-1 line-clamp-2">
            {notification.message}
          </p>
          <p className="text-xs text-gray-500 mt-2">
            {formatRelativeTime(new Date(notification.createdAt))}
          </p>
        </div>

        {/* Unread Badge */}
        {!notification.isRead && (
          <div className="flex-shrink-0 w-3 h-3 bg-blue-500 rounded-full mt-2" />
        )}

        {/* Actions */}
        <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition flex-shrink-0">
          <button
            onClick={(e) => {
              e.stopPropagation();
              onDelete();
            }}
            disabled={isDeleting}
            className="p-2 text-gray-500 hover:text-red-600 hover:bg-red-50 rounded-lg transition disabled:opacity-50"
          >
            <Trash2 size={18} />
          </button>
        </div>
      </div>
    </motion.div>
  );
}

function formatRelativeTime(date: Date): string {
  const now = new Date();
  const seconds = Math.floor((now.getTime() - date.getTime()) / 1000);

  if (seconds < 60) return 'à l\'instant';
  if (seconds < 3600) return `il y a ${Math.floor(seconds / 60)}m`;
  if (seconds < 86400) return `il y a ${Math.floor(seconds / 3600)}h`;
  if (seconds < 604800) return `il y a ${Math.floor(seconds / 86400)}j`;
  return date.toLocaleDateString('fr-FR');
}
