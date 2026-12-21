import { useMemo, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Card } from '@components/Card';
import { Button } from '@components/Button';
import { Badge } from '@components/Badge';
import api from '@services/api';
import { Eye, EyeOff, Trash2, UserX, UserCheck, Bell } from 'lucide-react';
import { formatDate, getErrorMessage } from '@utils/helpers';

type ModerationComment = {
  id: string;
  projectId: string;
  project: { id: string; title: string; status: string };
  content: string;
  isVisible: boolean;
  createdAt: string;
  updatedAt: string;
  repliesCount: number;
  parentCommentId?: string | null;
  author: {
    id: string;
    email: string;
    displayName: string;
    accountStatus?: string;
    isCommentBlocked?: boolean;
  };
};

export const CommentsModerationPage = () => {
  const location = useLocation();
  const queryClient = useQueryClient();

  const initialProjectId = useMemo(() => {
    const params = new URLSearchParams(location.search);
    return params.get('projectId') || '';
  }, [location.search]);

  const [search, setSearch] = useState('');
  const [projectId, setProjectId] = useState(initialProjectId);
  const [visibilityFilter, setVisibilityFilter] = useState<'ALL' | 'VISIBLE' | 'HIDDEN'>('ALL');

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ['admin-comments-moderation', projectId, search],
    queryFn: () => api.getAdminComments({
      projectId: projectId.trim() || undefined,
      search: search.trim() || undefined,
    }),
  });

  const allComments: ModerationComment[] = Array.isArray(data?.data) ? data.data : [];

  const comments = allComments.filter((comment) => {
    if (visibilityFilter === 'VISIBLE') return comment.isVisible;
    if (visibilityFilter === 'HIDDEN') return !comment.isVisible;
    return true;
  });

  const deleteCommentMutation = useMutation({
    mutationFn: (commentId: string) => api.deleteAdminComment(commentId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-comments-moderation'] });
    },
  });

  const updateVisibilityMutation = useMutation({
    mutationFn: ({ commentId, isVisible, reason, notifyAuthor }: { commentId: string; isVisible: boolean; reason?: string; notifyAuthor?: boolean }) =>
      api.setCommentVisibility(commentId, { isVisible, reason, notifyAuthor }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-comments-moderation'] });
    },
  });

  const blockUserMutation = useMutation({
    mutationFn: ({ userId, reason, notifyUser }: { userId: string; reason?: string; notifyUser?: boolean }) =>
      api.blockUserComments(userId, { reason, notifyUser }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-comments-moderation'] });
    },
  });

  const unblockUserMutation = useMutation({
    mutationFn: ({ userId, notifyUser }: { userId: string; notifyUser?: boolean }) =>
      api.unblockUserComments(userId, { notifyUser }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-comments-moderation'] });
    },
  });

  const notifyMutation = useMutation({
    mutationFn: ({ email, title, message }: { email: string; title: string; message: string }) =>
      api.createNotification({
        type: 'IN_APP',
        title,
        message,
        recipientEmails: [email],
      }),
  });

  const handleDelete = (comment: ModerationComment) => {
    if (!window.confirm('Supprimer ce commentaire ?')) return;
    deleteCommentMutation.mutate(comment.id);
  };

  const handleToggleVisibility = (comment: ModerationComment) => {
    const willBeVisible = !comment.isVisible;
    let reason = '';
    let notifyAuthor = false;

    if (!willBeVisible) {
      reason = window.prompt('Motif du masquage (optionnel)') || '';
      notifyAuthor = window.confirm('Notifier l\'auteur du masquage ?');
    } else {
      notifyAuthor = window.confirm('Notifier l\'auteur que le commentaire est a nouveau visible ?');
    }

    updateVisibilityMutation.mutate({
      commentId: comment.id,
      isVisible: willBeVisible,
      reason,
      notifyAuthor,
    });
  };

  const handleBlockToggle = (comment: ModerationComment) => {
    const isBlocked = Boolean(comment.author.isCommentBlocked);

    if (isBlocked) {
      const notifyUser = window.confirm('Debloquer cet utilisateur pour les commentaires et le notifier ?');
      unblockUserMutation.mutate({ userId: comment.author.id, notifyUser });
      return;
    }

    const reason = window.prompt('Motif du blocage commentaire (optionnel)') || '';
    const notifyUser = window.confirm('Notifier l\'utilisateur du blocage commentaire ?');
    blockUserMutation.mutate({ userId: comment.author.id, reason, notifyUser });
  };

  const handleNotifyAuthor = (comment: ModerationComment) => {
    const title = window.prompt('Titre de notification', 'Moderation commentaire') || '';
    if (!title.trim()) return;

    const defaultMessage = `Concernant votre commentaire sur le projet ${comment.project.title}, merci de respecter la charte de la plateforme.`;
    const message = window.prompt('Message a envoyer', defaultMessage) || '';
    if (!message.trim()) return;

    notifyMutation.mutate({
      email: comment.author.email,
      title,
      message,
    });
  };

  return (
    <div className="page">
      <div style={{ marginBottom: '20px' }}>
        <h1 className="page-title">Moderation des commentaires</h1>
        <p className="page-subtitle">Supprimer, masquer/afficher, bloquer un auteur et envoyer des notifications.</p>
      </div>

      <Card>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 180px', gap: '10px', marginBottom: '16px' }}>
          <input
            className="input-field"
            placeholder="Rechercher (texte, email, projet)"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <input
            className="input-field"
            placeholder="Filtrer par projectId"
            value={projectId}
            onChange={(e) => setProjectId(e.target.value)}
          />
          <select className="select-input" value={visibilityFilter} onChange={(e) => setVisibilityFilter(e.target.value as any)}>
            <option value="ALL">Tous</option>
            <option value="VISIBLE">Visibles</option>
            <option value="HIDDEN">Masques</option>
          </select>
        </div>

        {isLoading && <p>Chargement des commentaires...</p>}
        {isError && (
          <div className="alert-banner alert-banner--error">
            {getErrorMessage(error as any, 'Impossible de charger les commentaires')}
          </div>
        )}

        {!isLoading && !isError && comments.length === 0 && (
          <div className="alert-banner alert-banner--warning" style={{ marginBottom: 0 }}>
            Aucun commentaire trouve avec ces filtres.
          </div>
        )}

        {!isLoading && !isError && comments.length > 0 && (
          <div style={{ display: 'grid', gap: '12px' }}>
            {comments.map((comment) => (
              <div key={comment.id} style={{ border: '1px solid #e5e7eb', borderRadius: '12px', padding: '12px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: '10px', flexWrap: 'wrap' }}>
                  <div style={{ display: 'grid', gap: '6px' }}>
                    <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
                      <Badge status={comment.isVisible ? 'success' : 'warning'}>
                        {comment.isVisible ? 'Visible' : 'Masque'}
                      </Badge>
                      <Badge status="info">{comment.project.status}</Badge>
                      <span style={{ fontSize: '13px', color: '#4b5563' }}>{comment.project.title}</span>
                    </div>
                    <div style={{ fontSize: '13px', color: '#6b7280' }}>
                      {comment.author.displayName} ({comment.author.email}) | {formatDate(comment.createdAt)} | {comment.repliesCount} reponse(s)
                    </div>
                  </div>
                </div>

                <p style={{ margin: '12px 0', whiteSpace: 'pre-wrap' }}>{comment.content}</p>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                  <Button variant={comment.isVisible ? 'warning' : 'success'} onClick={() => handleToggleVisibility(comment)}>
                    {comment.isVisible ? <EyeOff size={16} /> : <Eye size={16} />} {comment.isVisible ? 'Masquer' : 'Afficher'}
                  </Button>

                  <Button variant="danger" onClick={() => handleDelete(comment)}>
                    <Trash2 size={16} /> Supprimer
                  </Button>

                  <Button
                    variant={comment.author.isCommentBlocked ? 'success' : 'secondary'}
                    onClick={() => handleBlockToggle(comment)}
                  >
                    {comment.author.isCommentBlocked ? <UserCheck size={16} /> : <UserX size={16} />}
                    {comment.author.isCommentBlocked ? 'Debloquer auteur' : 'Bloquer auteur'}
                  </Button>

                  <Button variant="secondary" onClick={() => handleNotifyAuthor(comment)}>
                    <Bell size={16} /> Notifier auteur
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
};
