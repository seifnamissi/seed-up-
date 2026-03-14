import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@services/api';
import { DataTable } from '@components/DataTable';
import { Button } from '@components/Button';
import { Badge } from '@components/Badge';
import { Modal } from '@components/Modal';
import { ConfirmDialog } from '@components/ConfirmDialog';
import { Card } from '@components/Card';
import { RiskIndicator } from '@components/RiskIndicator';
import { formatDate, formatCurrency, calculateProgress, getErrorMessage } from '@utils/helpers';
import { Eye, Trash2 } from 'lucide-react';

export const ProjectsManagementPage = () => {
  const [selectedProject, setSelectedProject] = useState<any>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [confirmAction, setConfirmAction] = useState<{ type: 'approve' | 'disburse' | 'archive'; project: any } | null>(null);
  const [statusChange, setStatusChange] = useState<{ project: any; status: string; originalStatus: string; force?: boolean } | null>(null);
  const [filterStatus, setFilterStatus] = useState('');
  const [pendingStatus, setPendingStatus] = useState<string | null>(null);
  const [forceOverride, setForceOverride] = useState<{ project: any; status: string; originalStatus: string; error: string } | null>(null);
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
              setSelectedProject(row);
              setIsModalOpen(true);
              setIsEditingImage(false);
              setNewImageFile(null);
              setNewImagePreview('');
            }}
          >
            <Eye size={16} /> Details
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
              <h3>{selectedProject.title}</h3>
              <p>{selectedProject.description}</p>
            </div>

            <div className="modal-grid">
              <div className="modal-section">
                <h4>Project Details</h4>
                <p><strong>Category:</strong> {selectedProject.category}</p>
                <p><strong>Location:</strong> {selectedProject.location || 'Not specified'}</p>
                <p><strong>Status:</strong> <Badge status={selectedProject.status}>{selectedProject.status}</Badge></p>
                <p><strong>Porteur:</strong> {selectedProject.porteur?.firstName} {selectedProject.porteur?.lastName}</p>
                <p><strong>Created:</strong> {formatDate(selectedProject.createdAt)}</p>
                {selectedProject.riskLevel && (
                  <div style={{ marginTop: '12px', padding: '12px', backgroundColor: '#f9fafb', borderRadius: '6px' }}>
                    <RiskIndicator riskLevel={selectedProject.riskLevel} size="medium" />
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
                <p><strong>Target:</strong> {formatCurrency(selectedProject.fundingTarget)}</p>
                <p><strong>Collected:</strong> {formatCurrency(selectedProject.amountCollected)}</p>
                <p><strong>Remaining:</strong> {formatCurrency(selectedProject.fundingTarget - selectedProject.amountCollected)}</p>
                <p><strong>Disbursement Threshold:</strong> 70%</p>
                <p>
                  <strong>Eligibility:</strong>{' '}
                  {isDisbursementEligible(selectedProject) ? 'Eligible' : 'Not eligible'}
                </p>
              </div>
            </div>

            <div className="modal-actions">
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
        description={
          <div>
            <p style={{ marginBottom: '12px', color: '#dc2626', fontWeight: 500 }}>
              {forceOverride?.error}
            </p>
            <p>
              Do you want to force this status change anyway? This will bypass the normal funding requirements.
            </p>
          </div>
        }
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
