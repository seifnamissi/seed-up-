'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { ArrowLeft, Send } from 'lucide-react';
import { toast } from 'sonner';
import { notificationsAPI } from '@/lib/api';
import { Notification } from '@/types';

export default function NotificationsPage() {
  const queryClient = useQueryClient();
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [recipientType, setRecipientType] = useState<'all' | 'investors' | 'porteurs' | 'pending_kyc' | 'active'>('all');

  const { data: recentNotifications = [] } = useQuery<Notification[]>({
    queryKey: ['admin-notifications'],
    queryFn: () => notificationsAPI.getNotifications(),
    refetchInterval: 5000,
    refetchIntervalInBackground: true,
    refetchOnMount: 'always',
    refetchOnReconnect: true,
    refetchOnWindowFocus: true,
  });

  const createNotificationMutation = useMutation({
    mutationFn: () => notificationsAPI.createNotifications({
      title: subject,
      message,
      type: 'IN_APP',
      recipientType,
    }),
    onSuccess: (result: any) => {
      queryClient.invalidateQueries({ queryKey: ['admin-notifications'] });
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
      queryClient.invalidateQueries({ queryKey: ['owner-notifications'] });
      toast.success(`Notification envoyee a ${result?.createdCount || 0} destinataire(s)`);
      setSubject('');
      setMessage('');
    },
    onError: (error: any) => {
      toast.error(error?.message || 'Erreur lors de l envoi de la notification');
    },
  });

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    createNotificationMutation.mutate();
  };

  return (
    <div>
      <div className="mb-8 flex items-center">
        <Link href="/admin" className="mr-4 p-2 hover:bg-gray-100 rounded-lg">
          <ArrowLeft size={24} />
        </Link>
        <div>
          <h1 className="text-3xl font-bold">Notifications</h1>
          <p className="text-gray-600 mt-1">Envoyez des notifications aux utilisateurs</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <div className="bg-white p-8 rounded-xl shadow-sm">
            <h2 className="text-xl font-semibold mb-6">Composer une notification</h2>

            <form onSubmit={handleSend} className="space-y-6">
              <div>
                <label className="block text-sm font-medium text-gray-900 mb-2">
                  Destinataires
                </label>
                <select
                  value={recipientType}
                  onChange={(e) => setRecipientType(e.target.value as 'all' | 'investors' | 'porteurs' | 'pending_kyc' | 'active')}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
                >
                  <option value="all">Tous les utilisateurs</option>
                  <option value="investors">Tous les investisseurs</option>
                  <option value="porteurs">Tous les porteurs de projets</option>
                  <option value="pending_kyc">Utilisateurs en attente de KYC</option>
                  <option value="active">Utilisateurs actifs</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-900 mb-2">
                  Sujet
                </label>
                <input
                  type="text"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="Sujet de la notification"
                  required
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-900 mb-2">
                  Message
                </label>
                <textarea
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Contenu du message"
                  required
                  rows={6}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
                />
              </div>

              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <p className="text-sm text-blue-900">
                  💡 Cette notification sera envoyée par email et affichée dans l'application
                </p>
              </div>

              <div className="flex gap-4">
                <button
                  type="submit"
                  disabled={createNotificationMutation.isPending || !subject || !message}
                  className="flex items-center justify-center gap-2 px-6 py-3 bg-primary text-white rounded-lg hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  <Send size={18} /> Envoyer
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSubject('');
                    setMessage('');
                  }}
                  className="px-6 py-3 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  Annuler
                </button>
              </div>
            </form>
          </div>
        </div>

        <div className="bg-white p-6 rounded-xl shadow-sm">
          <h2 className="text-lg font-semibold mb-4">Notifications récentes</h2>
          <div className="space-y-4">
            {recentNotifications.length === 0 ? (
              <div className="border-l-4 border-gray-300 pl-4">
                <div className="font-medium text-sm">Aucune notification envoyee</div>
                <div className="text-gray-600 text-xs mt-1">
                  Les prochaines notifications envoyees apparaitront ici.
                </div>
              </div>
            ) : (
              recentNotifications.slice(0, 8).map((notification) => (
                <div key={notification.id} className="border-l-4 border-primary pl-4">
                  <div className="font-medium text-sm">{notification.title}</div>
                  <div className="text-gray-600 text-xs mt-1 line-clamp-2">{notification.message}</div>
                  <div className="text-gray-500 text-xs mt-2">
                    {notification.user?.email ? `Destinataire: ${notification.user.email} • ` : ''}
                    {new Date(notification.createdAt).toLocaleString('fr-FR')}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
