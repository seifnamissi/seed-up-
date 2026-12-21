import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import api from '@services/api';
import { DataTable } from '@components/DataTable';
import { Button } from '@components/Button';
import { Badge } from '@components/Badge';
import { Modal } from '@components/Modal';
import { ConfirmDialog } from '@components/ConfirmDialog';
import { Card } from '@components/Card';
import { RiskIndicator } from '@components/RiskIndicator';
import { formatDate, formatCurrency, calculateProgress, getErrorMessage } from '@utils/helpers';
import { Eye, ListChecks, Trash2, MessageSquare } from 'lucide-react';

export const ProjectsManagementPage = () => {
  const navigate = useNavigate();
  const [selectedProject, setSelectedProject] = useState<any>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isProgressModalOpen, setIsProgressModalOpen] = useState(false);
  const [progressProject, setProgressProject] = useState<any>(null);
  const [rejectProgressReason, setRejectProgressReason] = useState<Record<string, string>>({});
  const [adminProgressForm, setAdminProgressForm] = useState({
    executionStatus: 'IN_PROGRESS' as 'NOT_STARTED' | 'IN_PROGRESS' | 'COMPLETED' | 'BLOCKED',
    progressPercent: '0',
    actualStartDate: '',
    estimatedEndDate: '',
    internalComment: '',
  });
  const [confirmAction, setConfirmAction] = useState<{ type: 'approve' | 'disburse' | 'archive'; project: any } | null>(null);
  const [statusChange, setStatusChange] = useState<{ project: any; status: string; originalStatus: string; force?: boolean } | null>(null);
  const [filterStatus, setFilterStatus] = useState('');
  const [pendingStatus, setPendingStatus] = useState<string | null>(null);
  const [forceOverride, setForceOverride] = useState<{ project: any; status: string; originalStatus: string; error: string } | null>(null);
  const [editError, setEditError] = useState('');
  const [editForm, setEditForm] = useState({
    title: '',
    description: '',
    category: '',
    location: '',
    fundingTarget: '',
    minimumInvestment: '',
    interestRate: '',
    durationMonths: '',
    riskLevel: 'MODERATE',
    isSpecial: false,
    minRate: '',
    maxRate: '',
  });
  const queryClient = useQueryClient();

  // Form state for creating projects
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    category: '',
    location: '',
    goalAmount: '',
    estimatedReturn: '',
    duration: '',
    minimumInvestment: '',
    ownerName: '',
    ownerBio: '',
    ownerCin: '',
    imageUrl: '',
    risks: '',
    riskLevel: 'MODERATE',
  });

  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string>('');
  const [createError, setCreateError] = useState('');
  
  // State for updating project image
  const [newImageFile, setNewImageFile] = useState<File | null>(null);
  const [newImagePreview, setNewImagePreview] = useState<string>('');
  const [isEditingImage, setIsEditingImage] = useState(false);

  const safeProgress = (collected: number, target: number) => {
    if (!target || Number.isNaN(target)) return 0;
    return calculateProgress(collected || 0, target);
  };

  const isDisbursementEligible = (project: any) => {
    if (!project) return false;
    return project.status === 'ACTIVE' && safeProgress(project.amountCollected, project.fundingTarget) >= 70;
  };

  const handleConfirm = () => {
    if (!confirmAction) return;
    if (confirmAction.type === 'approve') {
      approveMutation.mutate(confirmAction.project.id);
    }
    if (confirmAction.type === 'disburse') {
      disburseMutation.mutate(confirmAction.project.id);
    }
    if (confirmAction.type === 'archive') {
      deleteProjectMutation.mutate(confirmAction.project.id);
    }
  };

  const { data: projectsList, isLoading, isError, error } = useQuery({
    queryKey: ['projects', filterStatus],
    queryFn: () => api.getProjects(filterStatus || undefined, 1, 20),
  });

  const {
    data: progressUpdatesResponse,
    isLoading: isProgressLoading,
    isError: isProgressError,
    error: progressError,
  } = useQuery({
    queryKey: ['project-progress-updates', progressProject?.id],
    queryFn: () => api.getProjectProgressUpdates(progressProject.id),
    enabled: Boolean(progressProject?.id && isProgressModalOpen),
  });

  const progressUpdates = progressUpdatesResponse?.data || [];

  const approveProgressMutation = useMutation({
    mutationFn: (updateId: string) => api.approveProgressUpdate(updateId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['project-progress-updates', progressProject?.id] });
      queryClient.invalidateQueries({ queryKey: ['projects'] });
    },
  });

  const rejectProgressMutation = useMutation({
    mutationFn: ({ updateId, reason }: { updateId: string; reason?: string }) =>
      api.rejectProgressUpdate(updateId, reason),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['project-progress-updates', progressProject?.id] });
      queryClient.invalidateQueries({ queryKey: ['projects'] });
    },
  });

  const publishProgressMutation = useMutation({
    mutationFn: (payload: {
      projectId: string;
      executionStatus: 'NOT_STARTED' | 'IN_PROGRESS' | 'COMPLETED' | 'BLOCKED';
      progressPercent: number;
      actualStartDate?: string | null;
      estimatedEndDate?: string | null;
      internalComment?: string;
    }) => api.publishProjectProgressUpdate(payload.projectId, {
      executionStatus: payload.executionStatus,
      progressPercent: payload.progressPercent,
      actualStartDate: payload.actualStartDate,
      estimatedEndDate: payload.estimatedEndDate,
      internalComment: payload.internalComment,
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['project-progress-updates', progressProject?.id] });
      queryClient.invalidateQueries({ queryKey: ['projects'] });
      setAdminProgressForm({
        executionStatus: 'IN_PROGRESS',
        progressPercent: '0',
        actualStartDate: '',
        estimatedEndDate: '',
        internalComment: '',
      });
    },
  });

  const handlePublishProgressByAdmin = () => {
    if (!progressProject?.id) return;

    const progressPercent = Number(adminProgressForm.progressPercent);
    if (!Number.isFinite(progressPercent) || progressPercent < 0 || progressPercent > 100) {
      alert('Le pourcentage de progression doit etre entre 0 et 100');
      return;
    }

    publishProgressMutation.mutate({
      projectId: progressProject.id,
      executionStatus: adminProgressForm.executionStatus,
      progressPercent,
      actualStartDate: adminProgressForm.actualStartDate || null,
      estimatedEndDate: adminProgressForm.estimatedEndDate || null,
      internalComment: adminProgressForm.internalComment,
    });
  };

  const approveMutation = useMutation({
    mutationFn: (projectId: string) => api.approveProject(projectId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['projects'] });
      setIsModalOpen(false);
      setSelectedProject(null);
      setConfirmAction(null);
    },
  });

  const disburseMutation = useMutation({
    mutationFn: (projectId: string) => api.disburseProject(projectId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['projects'] });
      setIsModalOpen(false);
      setSelectedProject(null);
      setConfirmAction(null);
    },
  });

  const createProjectMutation = useMutation({
    mutationFn: async (data: any) => {
      const response = await api.createProject(data);
      return response;
    },
    onSuccess: (data: any) => {
      queryClient.invalidateQueries({ queryKey: ['projects'] });
      setSelectedProject(data?.data || data); // Store the created project
      setIsCreateModalOpen(false);
      setCreateError('');
      resetForm();
      // Open the detail modal to show the created project
      setIsModalOpen(true);
    },
    onError: (error: any) => {
      const errorMsg = error?.response?.data?.error || error?.message || 'Failed to create project';
      setCreateError(errorMsg);
      console.error('Project creation error:', error);
    },
  });

  const deleteProjectMutation = useMutation({
    mutationFn: (projectId: string) => api.deleteProject(projectId),
    onSuccess: (_data, projectId) => {
      // Remove archived project from any cached projects lists
      queryClient.setQueriesData({ queryKey: ['projects'], exact: false }, (oldData: any) => {
        if (!oldData?.data) return oldData;
        return {
          ...oldData,
          data: oldData.data.filter((p: any) => p.id !== projectId),
        };
      });
      queryClient.invalidateQueries({ queryKey: ['projects'], exact: false });
      queryClient.invalidateQueries({ queryKey: ['archived-projects'], exact: false });
      queryClient.refetchQueries({ queryKey: ['projects'], exact: false });
      setConfirmAction(null);
    },
    onError: (error: any) => {
      console.error('Project deletion error:', error);
      alert('Failed to archive project: ' + (error?.response?.data?.error || error?.message));
    },
  });

  const updateStatusMutation = useMutation({
    mutationFn: (payload: { id: string; status: string; force?: boolean }) => api.updateProjectStatus(payload.id, payload.status, payload.force),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['projects'] });
      queryClient.invalidateQueries({ queryKey: ['archived-projects'] });
      // Force refetch to ensure we get the latest data
      queryClient.refetchQueries({ queryKey: ['projects'] });
      setStatusChange(null);
      setPendingStatus(null);
      setForceOverride(null);
      // Close the modal so it reopens with fresh data
      setSelectedProject(null);
    },
    onError: (error: any) => {
      const errorMsg = error?.response?.data?.error || error?.message || 'Failed to update project status';
      console.error('Status update error:', error);
      
      // Check if it's a funding threshold error - offer force override
      if (errorMsg.includes('70%') || errorMsg.includes('funding')) {
        setForceOverride({
          project: statusChange?.project!,
          status: statusChange?.status!,
          originalStatus: statusChange?.originalStatus!,
          error: errorMsg,
        });
      } else {
        alert(errorMsg);
      }
      
      setPendingStatus(null);
      setStatusChange(null);
    },
  });

  const updateImageMutation = useMutation({
    mutationFn: ({ projectId, imageFile }: { projectId: string; imageFile: File }) => 
      api.updateProjectImage(projectId, imageFile),
    onSuccess: (response) => {
      queryClient.invalidateQueries({ queryKey: ['projects'] });
      // Update the selected project with new image
      const updatedProject = response.data;
      setSelectedProject(updatedProject);
      setIsEditingImage(false);
      setNewImageFile(null);
      setNewImagePreview('');
    },
    onError: (error: any) => {
      console.error('Image update error:', error);
      alert('Failed to update image: ' + (error?.response?.data?.error || error?.message));
    },
  });

  const updateDetailsMutation = useMutation({
    mutationFn: ({ projectId, payload }: { projectId: string; payload: any }) =>
      api.updateProjectDetails(projectId, payload),
    onSuccess: (response) => {
      queryClient.invalidateQueries({ queryKey: ['projects'] });
      const updatedProject = response.data;
      setSelectedProject(updatedProject);
      setEditForm({
        title: updatedProject.title || '',
        description: updatedProject.description || '',
        category: updatedProject.category || '',
        location: updatedProject.location || '',
        fundingTarget: String(updatedProject.fundingTarget ?? ''),
        minimumInvestment: String(updatedProject.minimumInvestment ?? ''),
        interestRate: updatedProject.interestRate == null ? '' : String(updatedProject.interestRate),
        durationMonths: updatedProject.durationMonths == null ? '' : String(updatedProject.durationMonths),
        riskLevel: updatedProject.riskLevel || 'MODERATE',
        isSpecial: Boolean(updatedProject.isSpecial),
        minRate: updatedProject.minRate == null ? '' : String(updatedProject.minRate),
        maxRate: updatedProject.maxRate == null ? '' : String(updatedProject.maxRate),
      });
      setEditError('');
    },
    onError: (error: any) => {
      const errorMsg = error?.response?.data?.error || error?.message || 'Failed to update project details';
      setEditError(errorMsg);
    },
  });

  const openProjectModal = (project: any) => {
    setSelectedProject(project);
    setIsModalOpen(true);
    setIsEditingImage(false);
    setNewImageFile(null);
    setNewImagePreview('');
    setEditError('');
    setEditForm({
      title: project.title || '',
      description: project.description || '',
      category: project.category || '',
      location: project.location || '',
      fundingTarget: String(project.fundingTarget ?? ''),
      minimumInvestment: String(project.minimumInvestment ?? ''),
      interestRate: project.interestRate == null ? '' : String(project.interestRate),
      durationMonths: project.durationMonths == null ? '' : String(project.durationMonths),
      riskLevel: project.riskLevel || 'MODERATE',
      isSpecial: Boolean(project.isSpecial),
      minRate: project.minRate == null ? '' : String(project.minRate),
      maxRate: project.maxRate == null ? '' : String(project.maxRate),
    });
  };

  const handleUpdateDetails = () => {
    if (!selectedProject) return;

    const fundingTarget = Number(editForm.fundingTarget);
    const minimumInvestment = Number(editForm.minimumInvestment);
    if (!Number.isFinite(fundingTarget) || fundingTarget <= 0) {
      setEditError('Objectif de financement invalide');
      return;
    }
    if (!Number.isFinite(minimumInvestment) || minimumInvestment <= 0) {
      setEditError('Investissement minimum invalide');
      return;
    }
    if (minimumInvestment > fundingTarget) {
      setEditError("L'investissement minimum ne peut pas dépasser l'objectif");
      return;
    }

    if (editForm.isSpecial) {
      const minRate = Number(editForm.minRate);
      const maxRate = Number(editForm.maxRate);
      if (!Number.isFinite(minRate) || minRate <= 0 || !Number.isFinite(maxRate) || maxRate <= 0) {
        setEditError('Pour un projet spécial, minRate et maxRate sont requis');
        return;
      }
      if (minRate > maxRate) {
        setEditError('Le taux minimum ne peut pas dépasser le taux maximum');
        return;
      }
    }

    const payload = {
      title: editForm.title.trim(),
      description: editForm.description.trim(),
      category: editForm.category.trim() || null,
      location: editForm.location.trim() || null,
      fundingTarget,
      minimumInvestment,
      interestRate: editForm.interestRate.trim() === '' ? null : Number(editForm.interestRate),
      durationMonths: editForm.durationMonths.trim() === '' ? null : Number(editForm.durationMonths),
      riskLevel: editForm.riskLevel,
      isSpecial: editForm.isSpecial,
      minRate: editForm.isSpecial ? Number(editForm.minRate) : null,
      maxRate: editForm.isSpecial ? Number(editForm.maxRate) : null,
    };

    updateDetailsMutation.mutate({
      projectId: selectedProject.id,
      payload,
    });
  };

  const resetForm = () => {
    setFormData({
      title: '',
      description: '',
      category: '',
      location: '',
      goalAmount: '',
      estimatedReturn: '',
      duration: '',
      minimumInvestment: '',
      ownerName: '',
      ownerBio: '',
      ownerCin: '',
      imageUrl: '',
      risks: '',
      riskLevel: 'MODERATE',
    });
    setImageFile(null);
    setImagePreview('');
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      // Validate file size (max 5MB)
      if (file.size > 5 * 1024 * 1024) {
        setCreateError('Image size must be less than 5MB');
        return;
      }

      // Validate file type
      if (!file.type.startsWith('image/')) {
        setCreateError('Please select a valid image file');
        return;
      }

      setImageFile(file);
      setCreateError('');

      // Create preview
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleNewImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      // Validate file size (max 5MB)
      if (file.size > 5 * 1024 * 1024) {
        alert('Image size must be less than 5MB');
        return;
      }

      // Validate file type
      if (!file.type.startsWith('image/')) {
        alert('Please select a valid image file');
        return;
      }

      setNewImageFile(file);

      // Create preview
      const reader = new FileReader();
      reader.onloadend = () => {
        setNewImagePreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleUpdateImage = () => {
    if (!selectedProject || !newImageFile) return;
    updateImageMutation.mutate({
      projectId: selectedProject.id,
      imageFile: newImageFile,
    });
  };

  const handleCancelImageEdit = () => {
    setIsEditingImage(false);
    setNewImageFile(null);
    setNewImagePreview('');
  };

  const handleCreateProject = (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validate required fields
    if (!formData.title || !formData.description || !formData.goalAmount) {
      setCreateError('Title, description, and goal amount are required');
      return;
    }

    if (!imageFile) {
      setCreateError('Project image is required');
      return;
    }

    // Create FormData for multipart/form-data submission
    const data = new FormData();
    data.append('title', formData.title);
    data.append('description', formData.description);
    data.append('category', formData.category || 'Other');
    data.append('location', formData.location || 'Not specified');
    data.append('goalAmount', parseFloat(formData.goalAmount).toString());
    data.append('estimatedReturn', formData.estimatedReturn ? parseFloat(formData.estimatedReturn).toString() : '0');
    data.append('duration', formData.duration ? parseInt(formData.duration).toString() : '12');
    data.append('minimumInvestment', formData.minimumInvestment ? parseFloat(formData.minimumInvestment).toString() : '100');
    data.append('ownerName', formData.ownerName || 'Anonymous');
    data.append('ownerCin', formData.ownerCin || '');
    data.append('ownerBio', formData.ownerBio || '');
    data.append('risks', formData.risks || '');
    data.append('riskLevel', formData.riskLevel);
    data.append('image', imageFile);

    createProjectMutation.mutate(data);
  };

  const columns = [
    {
      header: 'Project Name',
      accessor: 'title',
    },
    {
      header: 'Porteur',
      accessor: (row: any) => `${row.porteur?.firstName || ''} ${row.porteur?.lastName || ''}`.trim() || 'N/A',
    },
    {
      header: 'Progress',
      accessor: 'amountCollected',
      cell: (_value: any, row: any) => (
        <div className="progress-bar">
          <div className="progress-fill" style={{ width: `${safeProgress(row.amountCollected, row.fundingTarget)}%` }} />
          <span>{safeProgress(row.amountCollected, row.fundingTarget)}%</span>
        </div>
      ),
    },
    {
      header: 'Target / Collected',
      accessor: 'fundingTarget',
      cell: (_value: any, row: any) => (
        <>
          {formatCurrency(row.amountCollected)} / {formatCurrency(row.fundingTarget)}
        </>
      ),
    },
    {
      header: 'Status',
      cell: (value: string) => <Badge status={value}>{value}</Badge>,
      accessor: 'status',
    },
    {
      header: 'Actions',
      accessor: 'id',
      cell: (_value: any, row: any) => (
        <div style={{ display: 'flex', gap: '8px' }}>
          <button
            className="action-link"
            onClick={() => {
              setProgressProject(row);
              setIsProgressModalOpen(true);
            }}
          >
            <ListChecks size={16} /> Avancement
          </button>
          <button
            className="action-link"
            onClick={() => openProjectModal(row)}
          >
            <Eye size={16} /> Details
          </button>
          <button
            className="action-link"
            onClick={() => navigate(`/project-comments?projectId=${row.id}`)}
          >
            <MessageSquare size={16} /> Comments
          </button>
          <button
            className="action-link"
            style={{ color: '#ef4444' }}
            onClick={() => {
              setConfirmAction({ type: 'archive', project: row });
            }}
          >
            <Trash2 size={16} /> Archive
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="page">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
        <div>
          <h1 className="page-title">Projects Management</h1>
          <p className="page-subtitle">Manage and approve crowdfunding projects.</p>
        </div>
        <Button
          variant="primary"
          onClick={() => setIsCreateModalOpen(true)}
        >
          + Add New Project
        </Button>
      </div>

      <Card>
        {isError && (
          <div className="alert-banner alert-banner--error">
            {getErrorMessage(error as any, 'Failed to load projects')}
              <Button
                variant="secondary"
                onClick={() => navigate(`/project-comments?projectId=${selectedProject.id}`)}
              >
                Moderer les commentaires
              </Button>
          </div>
        )}
        <div className="filter-group">
          <select
            className="select-input"
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
          >
            <option value="">All Statuses</option>
            <option value="PENDING_APPROVAL">Pending Approval</option>
            <option value="ACTIVE">Active</option>
            <option value="FUNDED">Funded</option>
            <option value="DRAFT">Draft</option>
          </select>
        </div>

        <DataTable
          columns={columns}
          data={projectsList?.data || []}
          keyExtractor={(row, idx) => row.id || idx}
          isLoading={isLoading}
        />
      </Card>

      <Modal
        isOpen={isProgressModalOpen}
        title={progressProject ? `Avancement: ${progressProject.title}` : 'Avancement du projet'}
        onClose={() => {
          setIsProgressModalOpen(false);
          setProgressProject(null);
        }}
        size="lg"
      >
        {progressProject && (
          <div>
            <div className="modal-section">
              <h3>Suivi soumis par le porteur</h3>
              <p>
                <strong>Porteur:</strong>{' '}
                {`${progressProject.porteur?.firstName || ''} ${progressProject.porteur?.lastName || ''}`.trim() || 'N/A'}
              </p>
              <p><strong>Email:</strong> {progressProject.porteur?.email || 'N/A'}</p>
            </div>

            <div className="modal-section admin-progress-card">
              <div className="admin-progress-card__header">
                <h3>Publication directe par administrateur</h3>
                <p>L'administrateur peut publier immediatement une mise a jour d'avancement.</p>
              </div>

              <div className="admin-progress-grid">
                <div className="admin-progress-field">
                  <label>Statut d'execution</label>
                  <select
                    className="select-input"
                    value={adminProgressForm.executionStatus}
                    onChange={(e) => setAdminProgressForm((prev) => ({ ...prev, executionStatus: e.target.value as any }))}
                  >
                    <option value="NOT_STARTED">NOT_STARTED</option>
                    <option value="IN_PROGRESS">IN_PROGRESS</option>
                    <option value="COMPLETED">COMPLETED</option>
                    <option value="BLOCKED">BLOCKED</option>
                  </select>
                </div>

                <div className="admin-progress-field">
                  <label>Progression (%)</label>
                  <input
                    type="number"
                    className="input-field"
                    min={0}
                    max={100}
                    step={1}
                    value={adminProgressForm.progressPercent}
                    onChange={(e) => setAdminProgressForm((prev) => ({ ...prev, progressPercent: e.target.value }))}
                  />
                </div>

                <div className="admin-progress-grid admin-progress-grid--dates">
                  <div className="admin-progress-field">
                    <label>Debut reel</label>
                    <input
                      type="date"
                      className="input-field"
                      value={adminProgressForm.actualStartDate}
                      onChange={(e) => setAdminProgressForm((prev) => ({ ...prev, actualStartDate: e.target.value }))}
                    />
                  </div>
                  <div className="admin-progress-field">
                    <label>Fin estimee</label>
                    <input
                      type="date"
                      className="input-field"
                      value={adminProgressForm.estimatedEndDate}
                      onChange={(e) => setAdminProgressForm((prev) => ({ ...prev, estimatedEndDate: e.target.value }))}
                    />
                  </div>
                </div>

                <div className="admin-progress-field">
                  <label>Commentaire</label>
                  <textarea
                    className="input-field"
                    rows={4}
                    value={adminProgressForm.internalComment}
                    onChange={(e) => setAdminProgressForm((prev) => ({ ...prev, internalComment: e.target.value }))}
                    placeholder="Detaillez l'avancement publie par l'administration"
                  />
                </div>

                <div className="admin-progress-actions">
                  <Button
                    variant="success"
                    onClick={handlePublishProgressByAdmin}
                    loading={publishProgressMutation.isPending}
                  >
                    Publier l'avancement
                  </Button>
                </div>
              </div>
            </div>

            {isProgressLoading && <p>Chargement des mises a jour d'avancement...</p>}

            {isProgressError && (
              <div className="alert-banner alert-banner--error">
                {getErrorMessage(progressError as any, "Impossible de charger l'avancement du projet")}
              </div>
            )}

            {!isProgressLoading && !isProgressError && progressUpdates.length === 0 && (
              <div className="alert-banner alert-banner--warning" style={{ marginBottom: 0 }}>
                Aucune mise a jour d'avancement n'a ete soumise pour ce projet.
              </div>
            )}

            {!isProgressLoading && !isProgressError && progressUpdates.length > 0 && (
              <div style={{ display: 'grid', gap: '12px' }}>
                {progressUpdates.map((update: any) => (
                  <div
                    key={update.id}
                    style={{ border: '1px solid #e5e7eb', borderRadius: '10px', padding: '14px' }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px' }}>
                      <p style={{ margin: 0 }}><strong>Soumis le:</strong> {formatDate(update.createdAt)}</p>
                      <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                        <Badge status={update.workflowStatus}>{update.workflowStatus}</Badge>
                        <Badge status={update.executionStatus}>{update.executionStatus}</Badge>
                      </div>
                    </div>

                    <div style={{ marginTop: '10px' }}>
                      <div className="progress-bar" style={{ marginBottom: '8px' }}>
                        <div className="progress-fill" style={{ width: `${Math.max(0, Math.min(100, Number(update.progressPercent || 0)))}%` }} />
                      </div>
                      <p style={{ margin: 0 }}><strong>Progression:</strong> {Number(update.progressPercent || 0)}%</p>
                    </div>

                    <div style={{ marginTop: '10px', display: 'grid', gap: '6px' }}>
                      <p style={{ margin: 0 }}><strong>Debut reel:</strong> {update.actualStartDate ? formatDate(update.actualStartDate) : 'N/A'}</p>
                      <p style={{ margin: 0 }}><strong>Fin estimee:</strong> {update.estimatedEndDate ? formatDate(update.estimatedEndDate) : 'N/A'}</p>
                      {update.reviewedAt && (
                        <p style={{ margin: 0 }}><strong>Relu le:</strong> {formatDate(update.reviewedAt)}</p>
                      )}
                      {update.rejectionReason && (
                        <p style={{ margin: 0, color: '#991b1b' }}>
                          <strong>Motif de rejet:</strong> {update.rejectionReason}
                        </p>
                      )}
                    </div>

                    <div style={{ marginTop: '10px' }}>
                      <p style={{ marginBottom: '6px' }}><strong>Commentaire du porteur</strong></p>
                      <div
                        style={{
                          background: '#f9fafb',
                          border: '1px solid #e5e7eb',
                          borderRadius: '8px',
                          padding: '10px',
                          color: '#374151',
                        }}
                      >
                        {update.internalComment || 'Aucun commentaire'}
                      </div>
                    </div>

                    {update.workflowStatus === 'SUBMITTED' && (
                      <div style={{ marginTop: '12px', display: 'grid', gap: '8px' }}>
                        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                          <Button
                            variant="success"
                            onClick={() => approveProgressMutation.mutate(update.id)}
                            disabled={approveProgressMutation.isPending || rejectProgressMutation.isPending}
                            loading={approveProgressMutation.isPending}
                          >
                            Publier
                          </Button>
                          <Button
                            variant="danger"
                            onClick={() => rejectProgressMutation.mutate({ updateId: update.id, reason: rejectProgressReason[update.id] })}
                            disabled={approveProgressMutation.isPending || rejectProgressMutation.isPending}
                            loading={rejectProgressMutation.isPending}
                          >
                            Ne pas publier
                          </Button>
                        </div>
                        <input
                          value={rejectProgressReason[update.id] || ''}
                          onChange={(e) => setRejectProgressReason((prev) => ({ ...prev, [update.id]: e.target.value }))}
                          placeholder="Motif du refus de publication (optionnel)"
                          className="input-field"
                        />
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </Modal>

      <Modal
        isOpen={isModalOpen}
        title="Project Details"
        onClose={() => {
          setIsModalOpen(false);
          setSelectedProject(null);
          setPendingStatus(null);
          setStatusChange(null);
          setIsEditingImage(false);
          setNewImageFile(null);
          setNewImagePreview('');
          setEditError('');
        }}
        size="lg"
      >
        {selectedProject && (
          <div className="project-modal">
            {selectedProject.imageUrl && (
              <div style={{ marginBottom: '20px', position: 'relative' }}>
                <img 
                  src={(isEditingImage && newImagePreview) ? newImagePreview : 
                       (selectedProject.imageUrl.startsWith('http') ? selectedProject.imageUrl : `http://localhost:3000${selectedProject.imageUrl}`)}
                  alt={selectedProject.title}
                  style={{ width: '100%', height: '300px', objectFit: 'cover', borderRadius: '8px' }}
                />
                
                {!isEditingImage ? (
                  <div style={{ marginTop: '10px', display: 'flex', gap: '10px' }}>
                    <Button
                      variant="secondary"
                      onClick={() => setIsEditingImage(true)}
                      style={{ fontSize: '14px' }}
                    >
                      Modifier l'image
                    </Button>
                  </div>
                ) : (
                  <div style={{ marginTop: '10px', display: 'flex', gap: '10px', alignItems: 'center' }}>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleNewImageChange}
                      style={{ flex: 1 }}
                    />
                    <Button
                      variant="success"
                      onClick={handleUpdateImage}
                      disabled={!newImageFile || updateImageMutation.isPending}
                      loading={updateImageMutation.isPending}
                      style={{ fontSize: '14px' }}
                    >
                      Enregistrer
                    </Button>
                    <Button
                      variant="secondary"
                      onClick={handleCancelImageEdit}
                      disabled={updateImageMutation.isPending}
                      style={{ fontSize: '14px' }}
                    >
                      Annuler
                    </Button>
                  </div>
                )}
              </div>
            )}
            
            <div className="modal-section">
              <h3>Informations du projet</h3>
              <div className="form-group">
                <label>Titre</label>
                <input
                  type="text"
                  className="form-input"
                  value={editForm.title}
                  onChange={(e) => setEditForm({ ...editForm, title: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label>Description</label>
                <textarea
                  className="form-input"
                  rows={4}
                  value={editForm.description}
                  onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
                />
              </div>
            </div>

            <div className="modal-grid">
              <div className="modal-section">
                <h4>Project Details</h4>
                <div className="form-group">
                  <label>Catégorie</label>
                  <input
                    type="text"
                    className="form-input"
                    value={editForm.category}
                    onChange={(e) => setEditForm({ ...editForm, category: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label>Localisation</label>
                  <input
                    type="text"
                    className="form-input"
                    value={editForm.location}
                    onChange={(e) => setEditForm({ ...editForm, location: e.target.value })}
                  />
                </div>
                <p><strong>Status:</strong> <Badge status={selectedProject.status}>{selectedProject.status}</Badge></p>
                <p><strong>Porteur:</strong> {selectedProject.porteur?.firstName} {selectedProject.porteur?.lastName}</p>
                <p><strong>Created:</strong> {formatDate(selectedProject.createdAt)}</p>
                <div className="form-group">
                  <label>Niveau de risque</label>
                  <select
                    className="select-input"
                    value={editForm.riskLevel}
                    onChange={(e) => setEditForm({ ...editForm, riskLevel: e.target.value })}
                  >
                    <option value="VERY_LOW">VERY_LOW</option>
                    <option value="LOW">LOW</option>
                    <option value="MODERATE">MODERATE</option>
                    <option value="HIGH">HIGH</option>
                    <option value="VERY_HIGH">VERY_HIGH</option>
                  </select>
                </div>
                {editForm.riskLevel && (
                  <div style={{ marginTop: '12px', padding: '12px', backgroundColor: '#f9fafb', borderRadius: '6px' }}>
                    <RiskIndicator riskLevel={editForm.riskLevel as any} size="medium" />
                  </div>
                )}
                <div style={{ marginTop: '12px' }}>
                  <label style={{ fontSize: '13px', fontWeight: 600, color: '#374151' }}>Change Status</label>
                  <select
                    className="select-input"
                    value={pendingStatus || selectedProject.status}
                    onChange={(e) => {
                      const newStatus = e.target.value;
                      if (newStatus !== selectedProject.status) {
                        setPendingStatus(newStatus);
                        setStatusChange({ project: selectedProject, status: newStatus, originalStatus: selectedProject.status });
                      }
                    }}
                    style={{ width: '100%', marginTop: '6px' }}
                  >
                    <option value="DRAFT">DRAFT</option>
                    <option value="PENDING_APPROVAL">PENDING_APPROVAL</option>
                    <option value="ACTIVE">ACTIVE</option>
                    <option value="FUNDED">FUNDED</option>
                    <option value="CLOSED">CLOSED</option>
                  </select>
                  <p style={{ fontSize: '12px', color: '#6b7280', marginTop: '6px' }}>
                    Changing to FUNDED requires at least 70% funding collected.
                  </p>
                </div>
              </div>

              <div className="modal-section">
                <h4>Funding Progress</h4>
                <div className="progress-bar" style={{ marginBottom: '15px' }}>
                  <div className="progress-fill" style={{ width: `${safeProgress(selectedProject.amountCollected, selectedProject.fundingTarget)}%` }} />
                </div>
                <div className="form-group">
                  <label>Objectif de financement</label>
                  <input
                    type="number"
                    className="form-input"
                    min="1"
                    step="0.01"
                    value={editForm.fundingTarget}
                    onChange={(e) => setEditForm({ ...editForm, fundingTarget: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label>Investissement minimum</label>
                  <input
                    type="number"
                    className="form-input"
                    min="1"
                    step="0.01"
                    value={editForm.minimumInvestment}
                    onChange={(e) => setEditForm({ ...editForm, minimumInvestment: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label>Taux d'intérêt (%)</label>
                  <input
                    type="number"
                    className="form-input"
                    min="0"
                    step="0.01"
                    value={editForm.interestRate}
                    onChange={(e) => setEditForm({ ...editForm, interestRate: e.target.value })}
                    placeholder="Optionnel"
                  />
                </div>
                <div className="form-group">
                  <label>Durée (mois)</label>
                  <input
                    type="number"
                    className="form-input"
                    min="1"
                    step="1"
                    value={editForm.durationMonths}
                    onChange={(e) => setEditForm({ ...editForm, durationMonths: e.target.value })}
                    placeholder="Optionnel"
                  />
                </div>
                <div className="form-group" style={{ marginTop: '8px' }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <input
                      type="checkbox"
                      checked={editForm.isSpecial}
                      onChange={(e) => setEditForm({ ...editForm, isSpecial: e.target.checked })}
                    />
                    Projet spécial
                  </label>
                </div>
                {editForm.isSpecial && (
                  <>
                    <div className="form-group">
                      <label>Taux minimum (%)</label>
                      <input
                        type="number"
                        className="form-input"
                        min="0"
                        step="0.01"
                        value={editForm.minRate}
                        onChange={(e) => setEditForm({ ...editForm, minRate: e.target.value })}
                      />
                    </div>
                    <div className="form-group">
                      <label>Taux maximum (%)</label>
                      <input
                        type="number"
                        className="form-input"
                        min="0"
                        step="0.01"
                        value={editForm.maxRate}
                        onChange={(e) => setEditForm({ ...editForm, maxRate: e.target.value })}
                      />
                    </div>
                  </>
                )}
                <p><strong>Target:</strong> {formatCurrency(Number(editForm.fundingTarget || 0))}</p>
                <p><strong>Collected:</strong> {formatCurrency(selectedProject.amountCollected)}</p>
                <p><strong>Remaining:</strong> {formatCurrency(Number(editForm.fundingTarget || 0) - selectedProject.amountCollected)}</p>
                <p><strong>Disbursement Threshold:</strong> 70%</p>
                <p>
                  <strong>Eligibility:</strong>{' '}
                  {isDisbursementEligible(selectedProject) ? 'Eligible' : 'Not eligible'}
                </p>
              </div>
            </div>

            <div className="modal-actions">
              <Button
                variant="primary"
                onClick={handleUpdateDetails}
                loading={updateDetailsMutation.isPending}
              >
                Enregistrer les modifications
              </Button>
              {(selectedProject.status === 'PENDING_APPROVAL' || selectedProject.status === 'DRAFT') && (
                <Button
                  variant="success"
                  onClick={() => setConfirmAction({ type: 'approve', project: selectedProject })}
                  loading={approveMutation.isPending}
                >
                  Approve Project
                </Button>
              )}
              {isDisbursementEligible(selectedProject) && (
                <Button
                  variant="primary"
                  onClick={() => setConfirmAction({ type: 'disburse', project: selectedProject })}
                  loading={disburseMutation.isPending}
                >
                  Authorize Disbursement
                </Button>
              )}
              {selectedProject.status !== 'CLOSED' && (
                <Button
                  variant="danger"
                  onClick={() => setConfirmAction({ type: 'archive', project: selectedProject })}
                  loading={deleteProjectMutation.isPending}
                >
                  Archive Project
                </Button>
              )}
            </div>
            {editError && (
              <div className="alert-banner alert-banner--error" style={{ marginTop: '12px' }}>
                {editError}
              </div>
            )}
          </div>
        )}
      </Modal>

      {/* Create Project Modal */}
      <Modal
        isOpen={isCreateModalOpen}
        title="Add New Project"
        onClose={() => {
          setIsCreateModalOpen(false);
          resetForm();
        }}
        size="lg"
      >
        <form onSubmit={handleCreateProject} className="project-form">
          <div className="form-group">
            <label>Titre du projet *</label>
            <input
              type="text"
              className="form-input"
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              placeholder="Ex: Ferme aquaponique urbaine"
              required
            />
          </div>

          <div className="form-group">
            <label>Description détaillée *</label>
            <textarea
              className="form-input"
              rows={5}
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              placeholder="Décrivez votre projet en détail..."
              required
            />
          </div>

          <div className="form-group">
            <label>Catégorie *</label>
            <select
              className="select-input"
              value={formData.category}
              onChange={(e) => setFormData({ ...formData, category: e.target.value })}
              required
            >
              <option value="">Sélectionner une catégorie</option>
              <option value="immobilier">🏢 Immobilier</option>
              <option value="innovation">💡 Innovation</option>
              <option value="agriculture">🌱 Agriculture</option>
              <option value="energie">⚡ Énergie</option>
              <option value="commerce">🛍️ Commerce</option>
              <option value="sante">🏥 Santé</option>
            </select>
          </div>

          <div className="form-group">
            <label>Localisation *</label>
            <input
              type="text"
              className="form-input"
              value={formData.location}
              onChange={(e) => setFormData({ ...formData, location: e.target.value })}
              placeholder="Ex: Tunis, Tunisie"
              required
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px' }}>
            <div className="form-group">
              <label>Objectif de financement (TND) *</label>
              <input
                type="number"
                className="form-input"
                value={formData.goalAmount}
                onChange={(e) => setFormData({ ...formData, goalAmount: e.target.value })}
                placeholder="50000"
                min="1"
                step="0.01"
                required
              />
            </div>

            <div className="form-group">
              <label>Retour estimé (%) *</label>
              <input
                type="number"
                className="form-input"
                value={formData.estimatedReturn}
                onChange={(e) => setFormData({ ...formData, estimatedReturn: e.target.value })}
                placeholder="15"
                min="0"
                step="0.1"
                required
              />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px' }}>
            <div className="form-group">
              <label>Durée du projet (mois) *</label>
              <input
                type="number"
                className="form-input"
                value={formData.duration}
                onChange={(e) => setFormData({ ...formData, duration: e.target.value })}
                placeholder="12"
                min="1"
                required
              />
            </div>

            <div className="form-group">
              <label>Investissement minimum (TND) *</label>
              <input
                type="number"
                className="form-input"
                value={formData.minimumInvestment}
                onChange={(e) => setFormData({ ...formData, minimumInvestment: e.target.value })}
                placeholder="500"
                min="1"
                step="0.01"
                required
              />
            </div>
          </div>

          <div className="form-group">
            <label>Image du projet *</label>
            <div
              style={{
                border: '2px dashed #ddd',
                borderRadius: '8px',
                padding: '20px',
                textAlign: 'center',
                cursor: 'pointer',
                transition: 'border-color 0.3s',
              }}
              onDragOver={(e) => {
                e.preventDefault();
                e.currentTarget.style.borderColor = '#3b82f6';
              }}
              onDragLeave={(e) => {
                e.currentTarget.style.borderColor = '#ddd';
              }}
              onDrop={(e) => {
                e.preventDefault();
                const file = e.dataTransfer.files?.[0];
                if (file) {
                  const event = {
                    target: { files: [file] },
                  } as unknown as React.ChangeEvent<HTMLInputElement>;
                  handleImageChange(event);
                }
              }}
            >
              <input
                type="file"
                accept="image/*"
                onChange={handleImageChange}
                style={{ display: 'none' }}
                id="image-input"
              />
              <label
                htmlFor="image-input"
                style={{ cursor: 'pointer', display: 'block' }}
              >
                {imagePreview ? (
                  <div>
                    <img
                      src={imagePreview}
                      alt="Project preview"
                      style={{
                        maxHeight: '200px',
                        maxWidth: '100%',
                        marginBottom: '10px',
                        borderRadius: '4px',
                      }}
                    />
                    <p style={{ fontSize: '14px', color: '#666', margin: 0 }}>
                      Cliquez pour changer l'image
                    </p>
                  </div>
                ) : (
                  <div>
                    <p style={{ fontSize: '16px', fontWeight: 500, marginBottom: '8px' }}>
                      📁 Cliquez ou glissez-déposez une image
                    </p>
                    <p style={{ fontSize: '13px', color: '#999', margin: 0 }}>
                      Formats acceptés: JPEG, PNG, GIF, WebP (Max 5MB)
                    </p>
                  </div>
                )}
              </label>
            </div>
          </div>

          <hr style={{ margin: '20px 0', border: 'none', borderTop: '1px solid #e0e0e0' }} />

          <h3 style={{ marginBottom: '15px', color: '#333' }}>Informations sur le porteur de projet</h3>

          <div className="form-group">
            <label>Nom complet du porteur *</label>
            <input
              type="text"
              className="form-input"
              value={formData.ownerName}
              onChange={(e) => setFormData({ ...formData, ownerName: e.target.value })}
              placeholder="Ex: Mohamed Ben Ali"
              required
            />
          </div>

          <div className="form-group">
            <label>CIN du porteur *</label>
            <input
              type="text"
              className="form-input"
              value={formData.ownerCin}
              onChange={(e) => setFormData({ ...formData, ownerCin: e.target.value })}
              placeholder="Ex: 12345678"
              required
            />
          </div>

          <div className="form-group">
            <label>Biographie et expérience du porteur *</label>
            <textarea
              className="form-input"
              rows={4}
              value={formData.ownerBio}
              onChange={(e) => setFormData({ ...formData, ownerBio: e.target.value })}
              placeholder="Décrivez l'expérience et les compétences du porteur de projet..."
              required
            />
          </div>

          <div className="form-group">
            <label>Niveau de risque du projet *</label>
            <select
              className="select-input"
              value={formData.riskLevel}
              onChange={(e) => setFormData({ ...formData, riskLevel: e.target.value as any })}
              required
              style={{ marginBottom: '15px' }}
            >
              <option value="VERY_LOW">⭐ Très Faible - Projet établi, revenus gérés</option>
              <option value="LOW">🟢 Faible - Faible volatilité, marché stable</option>
              <option value="MODERATE">🟡 Modéré - Risque équilibré, marché normal</option>
              <option value="HIGH">🔴 Élevé - Volatilité élevée, marché changeant</option>
              <option value="VERY_HIGH">⚠️ Très Élevé - Projet nouveau, marché incertain</option>
            </select>
            <div style={{ padding: '12px', backgroundColor: '#f3f4f6', borderRadius: '4px', marginBottom: '15px' }}>
              <RiskIndicator riskLevel={formData.riskLevel as any} size="medium" />
            </div>
          </div>

          <div className="form-group">
            <label>Risques associés (un par ligne)</label>
            <textarea
              className="form-input"
              rows={4}
              value={formData.risks}
              onChange={(e) => setFormData({ ...formData, risks: e.target.value })}
              placeholder="Risque météorologique&#10;Fluctuation des prix du marché&#10;Risque de concurrence"
            />
            <small style={{ color: '#666' }}>
              Listez les risques principaux, un par ligne
            </small>
          </div>

          {createError && (
            <div style={{ padding: '12px', marginTop: '15px', backgroundColor: '#fee', border: '1px solid #fcc', borderRadius: '4px', color: '#c33' }}>
              {createError}
            </div>
          )}

          <div className="modal-actions" style={{ marginTop: '20px' }}>
            <Button
              type="submit"
              variant="primary"
              loading={createProjectMutation.isPending}
            >
              Créer le projet
            </Button>
            <Button
              type="button"
              variant="secondary"
              onClick={() => {
                setIsCreateModalOpen(false);
                resetForm();
              }}
            >
              Annuler
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={!!confirmAction}
        title={
          confirmAction?.type === 'approve'
            ? 'Approve Project'
            : confirmAction?.type === 'disburse'
            ? 'Authorize Disbursement'
            : 'Archive Project'
        }
        description={
          confirmAction?.type === 'approve'
            ? 'This project will move to ACTIVE status and become visible to investors.'
            : confirmAction?.type === 'disburse'
            ? 'This will authorize disbursement for an eligible project.'
            : 'This project will be archived and removed from active listings.'
        }
        confirmLabel={
          confirmAction?.type === 'approve'
            ? 'Approve'
            : confirmAction?.type === 'disburse'
            ? 'Authorize'
            : 'Archive'
        }
        confirmVariant={confirmAction?.type === 'archive' ? 'danger' : 'primary'}
        onConfirm={handleConfirm}
        onCancel={() => setConfirmAction(null)}
        loading={
          confirmAction?.type === 'approve'
            ? approveMutation.isPending
            : confirmAction?.type === 'disburse'
            ? disburseMutation.isPending
            : deleteProjectMutation.isPending
        }
      />

      <ConfirmDialog
        isOpen={!!statusChange}
        title="Update Project Status"
        description={`Change status from ${statusChange?.originalStatus || ''} to ${statusChange?.status || ''}? This will override the current lifecycle state.`}
        confirmLabel="Update"
        confirmVariant="primary"
        onConfirm={() =>
          statusChange &&
          updateStatusMutation.mutate({ id: statusChange.project.id, status: statusChange.status })
        }
        onCancel={() => {
          setStatusChange(null);
          setPendingStatus(null);
        }}
        loading={updateStatusMutation.isPending}
      />

      <ConfirmDialog
        isOpen={!!forceOverride}
        title="Override Funding Requirement?"
        description={`${forceOverride?.error || ''} Do you want to force this status change anyway? This will bypass the normal funding requirements.`}
        confirmLabel="Force Override"
        confirmVariant="danger"
        onConfirm={() => {
          if (forceOverride) {
            updateStatusMutation.mutate({ 
              id: forceOverride.project.id, 
              status: forceOverride.status,
              force: true 
            });
          }
        }}
        onCancel={() => {
          setForceOverride(null);
          setPendingStatus(null);
        }}
        loading={updateStatusMutation.isPending}
      />
    </div>
  );
};
