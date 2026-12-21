'use client';

import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { ArrowLeft, Loader2, MessageSquareText, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { adminAPI } from '@/lib/api';
import type { AdminProjectComment } from '@/types';

export default function AdminCommentsPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [projectId, setProjectId] = useState('');

  const queryParams = useMemo(() => ({
    search: search.trim() || undefined,
    projectId: projectId.trim() || undefined,
  }), [search, projectId]);

  const { data: comments = [], isLoading } = useQuery<AdminProjectComment[]>({
    queryKey: ['admin-comments', queryParams],
    queryFn: () => adminAPI.getProjectComments(queryParams),
  });

  const deleteMutation = useMutation({
    mutationFn: (commentId: string) => adminAPI.deleteProjectComment(commentId),
    onSuccess: () => {
      toast.success('Commentaire supprimé');
      queryClient.invalidateQueries({ queryKey: ['admin-comments'] });
      queryClient.invalidateQueries({ queryKey: ['project-comments'] });
    },
    onError: (error: any) => {
      toast.error(error?.message || 'Impossible de supprimer le commentaire');
    },
  });

  return (
    <div>
      <div className="mb-8 flex items-center gap-4">
        <Link href="/admin" className="rounded-lg p-2 hover:bg-gray-100">
          <ArrowLeft size={24} />
        </Link>
        <div>
          <h1 className="text-3xl font-bold">Modération des commentaires</h1>
          <p className="text-gray-600 mt-1">Consultez et supprimez les commentaires publiés sur les projets.</p>
        </div>
      </div>

      <div className="mb-6 grid grid-cols-1 gap-4 rounded-xl bg-white p-4 shadow-sm md:grid-cols-2">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Rechercher par texte, email ou titre de projet"
          className="input-field"
        />
        <input
          value={projectId}
          onChange={(e) => setProjectId(e.target.value)}
          placeholder="Filtrer par projectId"
          className="input-field"
        />
      </div>

      {isLoading ? (
        <div className="flex justify-center py-20">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      ) : comments.length === 0 ? (
        <div className="rounded-xl bg-white p-10 text-center text-gray-600 shadow-sm">
          Aucun commentaire trouvé.
        </div>
      ) : (
        <div className="space-y-4">
          {comments.map((comment) => (
            <div key={comment.id} className="rounded-xl border border-gray-100 bg-white p-5 shadow-sm">
              <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                <div className="flex-1 space-y-3">
                  <div className="flex flex-wrap items-center gap-2 text-sm text-gray-600">
                    <span className="inline-flex items-center gap-2 rounded-full bg-gray-100 px-3 py-1 font-medium text-gray-700">
                      <MessageSquareText size={14} />
                      {comment.project.title}
                    </span>
                    <span className="rounded-full bg-blue-50 px-3 py-1 font-medium text-blue-700">
                      {comment.project.status}
                    </span>
                    <span>{comment.author.displayName}</span>
                    <span>{comment.author.email}</span>
                    <span>{new Date(comment.createdAt).toLocaleString('fr-FR')}</span>
                  </div>

                  <p className="text-sm leading-6 text-gray-800">{comment.content}</p>

                  <div className="text-xs text-gray-500">
                    {comment.parentCommentId ? `Réponse à: ${comment.parentComment?.content || 'commentaire parent'}` : 'Commentaire principal'}
                    {' '}• {comment.repliesCount} réponse(s)
                  </div>
                </div>

                <div className="flex gap-2">
                  <Link
                    href={`/projects/${comment.projectId}`}
                    className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium hover:bg-gray-50"
                  >
                    Voir projet
                  </Link>
                  <button
                    onClick={() => deleteMutation.mutate(comment.id)}
                    disabled={deleteMutation.isPending}
                    className="inline-flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50"
                  >
                    <Trash2 size={16} />
                    Supprimer
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}