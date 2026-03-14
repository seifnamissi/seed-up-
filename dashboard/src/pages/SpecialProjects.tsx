import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@services/api';
import { DataTable } from '@components/DataTable';
import { Button } from '@components/Button';
import { Badge } from '@components/Badge';
import { Modal } from '@components/Modal';
import { Card } from '@components/Card';
import { RiskIndicator } from '@components/RiskIndicator';
import { formatDate, formatCurrency, getErrorMessage } from '@utils/helpers';
import { Eye } from 'lucide-react';

export const SpecialProjectsPage = () => {
  const [selectedProject, setSelectedProject] = useState<any>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [finalRate, setFinalRate] = useState('');
  const queryClient = useQueryClient();

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    category: '',
    location: '',
    goalAmount: '',
    duration: '',
    minimumInvestment: '',
    ownerName: '',
    ownerBio: '',
    ownerCin: '',
    riskLevel: 'MODERATE',
    minRate: '',
    maxRate: '',
  });

  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string>('');
  const [createError, setCreateError] = useState('');

  const { data: projectsList, isLoading, isError, error } = useQuery({
    queryKey: ['special-projects'],
    queryFn: () => api.getSpecialProjects(undefined, 1, 20),
  });

  const { data: rateSummary } = useQuery({
    queryKey: ['special-rate-summary', selectedProject?.id],
    queryFn: () => api.getSpecialRateSummary(selectedProject.id),
    enabled: Boolean(selectedProject?.id),
  });

  const finalizeMutation = useMutation({
    mutationFn: (payload: { id: string; rate: number }) => api.finalizeSpecialRate(payload.id, payload.rate),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['special-projects'] });
      queryClient.invalidateQueries({ queryKey: ['projects'] });
      setFinalRate('');
      setIsModalOpen(false);
      setSelectedProject(null);
    },
    onError: (error: any) => {
      alert(error?.response?.data?.error || error?.message || 'Failed to finalize rate');
    },
  });

  const createProjectMutation = useMutation({
    mutationFn: async (data: any) => api.createSpecialProject(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['special-projects'] });
      setIsCreateModalOpen(false);
      resetForm();
      setCreateError('');
    },
    onError: (error: any) => {
      const errorMsg = error?.response?.data?.error || error?.message || 'Failed to create special project';
      setCreateError(errorMsg);
    },
  });

  const resetForm = () => {
    setFormData({
      title: '',
      description: '',
      category: '',
      location: '',
      goalAmount: '',
      duration: '',
      minimumInvestment: '',
      ownerName: '',
      ownerBio: '',
      ownerCin: '',
      riskLevel: 'MODERATE',
      minRate: '',
      maxRate: '',
    });
    setImageFile(null);
    setImagePreview('');
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        setCreateError('Image size must be less than 5MB');
        return;
      }
      if (!file.type.startsWith('image/')) {
        setCreateError('Please select a valid image file');
        return;
      }
      setImageFile(file);
      setCreateError('');
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleCreateProject = (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.title || !formData.description || !formData.goalAmount) {
      setCreateError('Title, description, and goal amount are required');
      return;
    }

    if (!formData.minRate || !formData.maxRate) {
      setCreateError('Min and max rate are required');
      return;
    }

    if (!imageFile) {
      setCreateError('Project image is required');
      return;
    }

    const data = new FormData();
    data.append('title', formData.title);
    data.append('description', formData.description);
    data.append('category', formData.category || 'Other');
    data.append('location', formData.location || 'Not specified');
    data.append('goalAmount', parseFloat(formData.goalAmount).toString());
    data.append('duration', formData.duration ? parseInt(formData.duration).toString() : '12');
    data.append('minimumInvestment', formData.minimumInvestment ? parseFloat(formData.minimumInvestment).toString() : '100');
    data.append('ownerName', formData.ownerName || 'Anonymous');
    data.append('ownerCin', formData.ownerCin || '');
    data.append('ownerBio', formData.ownerBio || '');
    data.append('riskLevel', formData.riskLevel);
    data.append('minRate', parseFloat(formData.minRate).toString());
    data.append('maxRate', parseFloat(formData.maxRate).toString());
    data.append('image', imageFile);

    createProjectMutation.mutate(data);
  };

  const columns = [
    {
      header: 'Project Name',
      accessor: 'title',
    },
    {
      header: 'Rate Range',
      accessor: (row: any) => `${row.minRate ?? 0}% - ${row.maxRate ?? 0}%`,
    },
    {
      header: 'Target',
      accessor: (row: any) => formatCurrency(row.fundingTarget || 0),
    },
    {
      header: 'Status',
      cell: (value: string) => <Badge status={value}>{value}</Badge>,
      accessor: 'status',
    },
    {
      header: 'Created',
      accessor: (row: any) => formatDate(row.createdAt),
    },
    {
      header: 'Actions',
      accessor: 'id',
      cell: (_value: any, row: any) => (
        <button
          className="action-link"
          onClick={() => {
            setSelectedProject(row);
            setIsModalOpen(true);
            setFinalRate('');
          }}
        >
          <Eye size={16} /> Details
        </button>
      ),
    },
  ];

  return (
    <div className="page">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
        <div>
          <h1 className="page-title">Special Projects</h1>
          <p className="page-subtitle">Collect rate bids and finalize projects.</p>
        </div>
        <Button
          variant="primary"
          onClick={() => setIsCreateModalOpen(true)}
        >
          Create Special Project
        </Button>
      </div>

      <Card>
        {isError && (
          <div className="alert-banner alert-banner--error">
            {getErrorMessage(error as any, 'Failed to load special projects')}
          </div>
        )}
        <DataTable
          columns={columns}
          data={projectsList?.data || []}
          keyExtractor={(row, idx) => row.id || idx}
          isLoading={isLoading}
        />
      </Card>

      <Modal
        isOpen={isModalOpen}
        title="Special Project Details"
        onClose={() => {
          setIsModalOpen(false);
          setSelectedProject(null);
        }}
        size="lg"
      >
        {selectedProject && (
          <div className="project-modal">
            {selectedProject.imageUrl && (
              <div style={{ marginBottom: '20px' }}>
                <img
                  src={selectedProject.imageUrl.startsWith('http') ? selectedProject.imageUrl : `http://localhost:3000${selectedProject.imageUrl}`}
                  alt={selectedProject.title}
                  style={{ width: '100%', height: '280px', objectFit: 'cover', borderRadius: '8px' }}
                />
              </div>
            )}

            <div className="modal-section">
              <h3>{selectedProject.title}</h3>
              <p>{selectedProject.description}</p>
            </div>

            <div className="modal-grid">
              <div className="modal-section">
                <h4>Rate Range</h4>
                <p><strong>Minimum:</strong> {selectedProject.minRate ?? 0}%</p>
                <p><strong>Maximum:</strong> {selectedProject.maxRate ?? 0}%</p>
                <div style={{ marginTop: '12px', padding: '12px', backgroundColor: '#f9fafb', borderRadius: '6px' }}>
                  <RiskIndicator riskLevel={selectedProject.riskLevel || 'MODERATE'} size="medium" />
                </div>
              </div>

              <div className="modal-section">
                <h4>Bid Summary</h4>
                <p><strong>Total Bids:</strong> {rateSummary?.data?.count ?? 0}</p>
                <p><strong>Average:</strong> {rateSummary?.data?.averageRate ?? 'N/A'}%</p>
                <p><strong>Min Bid:</strong> {rateSummary?.data?.minRate ?? 'N/A'}%</p>
                <p><strong>Max Bid:</strong> {rateSummary?.data?.maxRate ?? 'N/A'}%</p>
              </div>
            </div>

            {rateSummary?.data?.distribution && rateSummary.data.distribution.length > 0 && (
              <div className="modal-section">
                <h4>Vote Distribution</h4>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '12px' }}>
                  {rateSummary.data.distribution.map((item: any) => {
                    const percentage = rateSummary.data.count > 0 
                      ? ((item.count / rateSummary.data.count) * 100).toFixed(1)
                      : '0';
                    
                    return (
                      <div 
                        key={item.rate}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '12px',
                          padding: '8px 12px',
                          backgroundColor: '#f9fafb',
                          borderRadius: '6px',
                          border: '1px solid #e5e7eb'
                        }}
                      >
                        <div style={{ 
                          minWidth: '60px', 
                          fontWeight: 'bold',
                          color: '#1f2937'
                        }}>
                          {item.rate}%
                        </div>
                        <div style={{ 
                          flex: 1,
                          height: '24px',
                          backgroundColor: '#e5e7eb',
                          borderRadius: '4px',
                          position: 'relative',
                          overflow: 'hidden'
                        }}>
                          <div style={{
                            width: `${percentage}%`,
                            height: '100%',
                            backgroundColor: '#3b82f6',
                            transition: 'width 0.3s ease',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'flex-end',
                            paddingRight: '8px'
                          }}>
                            {parseFloat(percentage) > 10 && (
                              <span style={{ color: '#fff', fontSize: '12px', fontWeight: 'bold' }}>
                                {item.count}
                              </span>
                            )}
                          </div>
                        </div>
                        <div style={{ 
                          minWidth: '90px',
                          textAlign: 'right',
                          color: '#6b7280',
                          fontSize: '14px'
                        }}>
                          {item.count} {item.count === 1 ? 'vote' : 'votes'} ({percentage}%)
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="modal-section">
              <h4>Finalize Rate</h4>
              <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                <input
                  type="number"
                  className="form-input"
                  placeholder="Final rate"
                  value={finalRate}
                  onChange={(e) => setFinalRate(e.target.value)}
                  style={{ maxWidth: '180px' }}
                />
                <Button
                  variant="primary"
                  onClick={() => {
                    const rate = parseFloat(finalRate);
                    if (Number.isNaN(rate)) {
                      alert('Please enter a valid rate');
                      return;
                    }
                    finalizeMutation.mutate({ id: selectedProject.id, rate });
                  }}
                  loading={finalizeMutation.isPending}
                >
                  Confirm Rate
                </Button>
              </div>
            </div>
          </div>
        )}
      </Modal>

      <Modal
        isOpen={isCreateModalOpen}
        title="Create Special Project"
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
              required
            />
          </div>

          <div className="form-group">
            <label>Description detaillee *</label>
            <textarea
              className="form-input"
              rows={5}
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              required
            />
          </div>

          <div className="form-group">
            <label>Categorie *</label>
            <select
              className="select-input"
              value={formData.category}
              onChange={(e) => setFormData({ ...formData, category: e.target.value })}
              required
            >
              <option value="">Selectionner une categorie</option>
              <option value="immobilier">Immobilier</option>
              <option value="innovation">Innovation</option>
              <option value="agriculture">Agriculture</option>
              <option value="energie">Energie</option>
              <option value="commerce">Commerce</option>
              <option value="sante">Sante</option>
            </select>
          </div>

          <div className="form-group">
            <label>Localisation *</label>
            <input
              type="text"
              className="form-input"
              value={formData.location}
              onChange={(e) => setFormData({ ...formData, location: e.target.value })}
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
                min="1"
                step="0.01"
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
                min="1"
                step="0.01"
                required
              />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px' }}>
            <div className="form-group">
              <label>Taux minimum (%) *</label>
              <input
                type="number"
                className="form-input"
                value={formData.minRate}
                onChange={(e) => setFormData({ ...formData, minRate: e.target.value })}
                min="0"
                step="0.1"
                required
              />
            </div>

            <div className="form-group">
              <label>Taux maximum (%) *</label>
              <input
                type="number"
                className="form-input"
                value={formData.maxRate}
                onChange={(e) => setFormData({ ...formData, maxRate: e.target.value })}
                min="0"
                step="0.1"
                required
              />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px' }}>
            <div className="form-group">
              <label>Duree du projet (mois) *</label>
              <input
                type="number"
                className="form-input"
                value={formData.duration}
                onChange={(e) => setFormData({ ...formData, duration: e.target.value })}
                min="1"
                required
              />
            </div>

            <div className="form-group">
              <label>Niveau de risque *</label>
              <select
                className="select-input"
                value={formData.riskLevel}
                onChange={(e) => setFormData({ ...formData, riskLevel: e.target.value as any })}
                required
              >
                <option value="VERY_LOW">Tres faible</option>
                <option value="LOW">Faible</option>
                <option value="MODERATE">Modere</option>
                <option value="HIGH">Eleve</option>
                <option value="VERY_HIGH">Tres eleve</option>
              </select>
            </div>
          </div>

          <div className="form-group">
            <label>Image du projet *</label>
            <input
              type="file"
              accept="image/*"
              onChange={handleImageChange}
            />
            {imagePreview && (
              <div style={{ marginTop: '10px' }}>
                <img
                  src={imagePreview}
                  alt="Project preview"
                  style={{ maxHeight: '200px', maxWidth: '100%', borderRadius: '4px' }}
                />
              </div>
            )}
          </div>

          {createError && (
            <div style={{ padding: '12px', marginTop: '15px', backgroundColor: '#fee', border: '1px solid #fcc', borderRadius: '4px', color: '#c33' }}>
              {createError}
            </div>
          )}

          <div className="modal-actions" style={{ marginTop: '20px' }}>
            <Button type="submit" variant="primary" loading={createProjectMutation.isPending}>
              Creer le projet
            </Button>
            <Button type="button" variant="secondary" onClick={() => {
              setIsCreateModalOpen(false);
              resetForm();
            }}>
              Annuler
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
