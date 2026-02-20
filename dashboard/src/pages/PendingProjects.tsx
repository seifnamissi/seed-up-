import { useState, useEffect } from 'react';
import api from '../services/api';
import { Card } from '@components/Card';
import { Button } from '@components/Button';
import { Modal } from '@components/Modal';
import '../styles/pending-projects.css';

interface Project {
  id: string;
  title: string;
  description: string;
  category: string;
  location: string;
  fundingTarget: number;
  minimumInvestment: number;
  interestRate: number;
  durationMonths: number;
  imageUrl?: string;
  porteur: {
    id: string;
    name: string;
    email: string;
  };
  createdAt: string;
}

export default function PendingProjects() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);
  const [openDetails, setOpenDetails] = useState(false);
  const [openDeclineDialog, setOpenDeclineDialog] = useState(false);
  const [rejectionReason, setRejectionReason] = useState('');
  const [actionLoading, setActionLoading] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    fetchPendingProjects();
  }, []);

  const fetchPendingProjects = async () => {
    try {
      setLoading(true);
      const response = await api.getProjects('PENDING_APPROVAL');
      setProjects(response.data || []);
    } catch (error) {
      console.error('Error fetching pending projects:', error);
      setMessage({ type: 'error', text: 'Erreur lors du chargement des projets' });
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async (projectId: string) => {
    setActionLoading(true);
    try {
      await api.approveProject(projectId);
      setMessage({ type: 'success', text: 'Projet approuvé et changé en DRAFT. Vous pouvez maintenant l\'activer dans la section Projets.' });
      setOpenDetails(false);
      fetchPendingProjects();
    } catch (error) {
      console.error('Error approving project:', error);
      setMessage({ type: 'error', text: 'Erreur lors de l\'approbation du projet' });
    } finally {
      setActionLoading(false);
    }
  };

  const handleDecline = async (projectId: string) => {
    if (!rejectionReason.trim()) {
      setMessage({ type: 'error', text: 'Veuillez indiquer une raison de rejet' });
      return;
    }

    setActionLoading(true);
    try {
      await api.updateProjectStatus(projectId, 'REJECTED');
      setMessage({ type: 'success', text: 'Projet rejeté avec succès' });
      setOpenDeclineDialog(false);
      setRejectionReason('');
      fetchPendingProjects();
    } catch (error) {
      console.error('Error declining project:', error);
      setMessage({ type: 'error', text: 'Erreur lors du rejet du projet' });
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '100vh' }}>
        <div style={{ fontSize: '18px', color: '#666' }}>Chargement...</div>
      </div>
    );
  }

  return (
    <div style={{ padding: '20px' }}>
      <h1 style={{ marginBottom: '10px' }}>Projets en attente d'approbation</h1>
      <p style={{ color: '#666', marginBottom: '20px' }}>
        {projects.length} projet{projects.length !== 1 ? 's' : ''} en attente de révision
      </p>

      {message && (
        <div style={{
          padding: '12px 16px',
          marginBottom: '20px',
          borderRadius: '4px',
          backgroundColor: message.type === 'success' ? '#d4edda' : '#f8d7da',
          color: message.type === 'success' ? '#155724' : '#721c24',
          border: `1px solid ${message.type === 'success' ? '#c3e6cb' : '#f5c6cb'}`,
        }}>
          {message.text}
        </div>
      )}

      {projects.length === 0 ? (
        <Card>
          <p style={{ textAlign: 'center', color: '#999', padding: '40px' }}>
            Aucun projet en attente d'approbation
          </p>
        </Card>
      ) : (
        <div className="projects-grid">
          {projects.map((project) => (
            <Card
              key={project.id}
              className="project-card"
              onClick={() => {
                setSelectedProject(project);
                setOpenDetails(true);
              }}
            >
              {project.imageUrl && (
                <img
                  src={project.imageUrl.startsWith('http') ? project.imageUrl : `http://localhost:3000${project.imageUrl}`}
                  alt={project.title}
                  className="project-image"
                />
              )}
              <div style={{ padding: '16px' }}>
                <h3 style={{ margin: '0 0 8px', fontSize: '18px', fontWeight: 'bold' }}>
                  {project.title}
                </h3>
                <p style={{ margin: '0 0 12px', color: '#666', fontSize: '14px', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                  {project.description}
                </p>
                <div style={{ display: 'flex', gap: '8px', marginBottom: '12px', flexWrap: 'wrap' }}>
                  {project.category && (
                    <span style={{
                      display: 'inline-block',
                      padding: '4px 10px',
                      backgroundColor: '#f0f0f0',
                      borderRadius: '12px',
                      fontSize: '12px',
                      border: '1px solid #ddd'
                    }}>
                      {project.category}
                    </span>
                  )}
                  {project.location && (
                    <span style={{
                      display: 'inline-block',
                      padding: '4px 10px',
                      backgroundColor: '#f0f0f0',
                      borderRadius: '12px',
                      fontSize: '12px',
                      border: '1px solid #ddd'
                    }}>
                      {project.location}
                    </span>
                  )}
                </div>
                <p style={{ margin: '4px 0', fontSize: '14px' }}>
                  <strong>Objectif:</strong> {project.fundingTarget?.toLocaleString()} TND
                </p>
                <p style={{ margin: '4px 0', fontSize: '14px' }}>
                  <strong>Retour:</strong> {project.interestRate}%
                </p>
                <p style={{ margin: '8px 0 0', fontSize: '12px', color: '#999' }}>
                  Par: {project.porteur?.name}
                </p>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Details Modal */}
      <Modal
        isOpen={openDetails}
        onClose={() => setOpenDetails(false)}
        title={selectedProject?.title || ''}
      >
        <div style={{ padding: '20px' }}>
          {selectedProject?.imageUrl && (
            <img
              src={selectedProject.imageUrl.startsWith('http') ? selectedProject.imageUrl : `http://localhost:3000${selectedProject.imageUrl}`}
              alt={selectedProject.title}
              style={{ width: '100%', height: 'auto', borderRadius: '4px', marginBottom: '16px', maxHeight: '300px', objectFit: 'cover' }}
            />
          )}
          <h4>Description</h4>
          <p>{selectedProject?.description}</p>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '16px' }}>
            <div>
              <p style={{ fontSize: '12px', color: '#999', marginBottom: '4px' }}>Catégorie</p>
              <p style={{ fontWeight: 'bold' }}>{selectedProject?.category}</p>
            </div>
            <div>
              <p style={{ fontSize: '12px', color: '#999', marginBottom: '4px' }}>Localisation</p>
              <p style={{ fontWeight: 'bold' }}>{selectedProject?.location}</p>
            </div>
            <div>
              <p style={{ fontSize: '12px', color: '#999', marginBottom: '4px' }}>Objectif</p>
              <p style={{ fontWeight: 'bold' }}>{selectedProject?.fundingTarget?.toLocaleString()} TND</p>
            </div>
            <div>
              <p style={{ fontSize: '12px', color: '#999', marginBottom: '4px' }}>Investissement min</p>
              <p style={{ fontWeight: 'bold' }}>{selectedProject?.minimumInvestment?.toLocaleString()} TND</p>
            </div>
            <div>
              <p style={{ fontSize: '12px', color: '#999', marginBottom: '4px' }}>Retour estimé</p>
              <p style={{ fontWeight: 'bold' }}>{selectedProject?.interestRate}%</p>
            </div>
            <div>
              <p style={{ fontSize: '12px', color: '#999', marginBottom: '4px' }}>Durée</p>
              <p style={{ fontWeight: 'bold' }}>{selectedProject?.durationMonths} mois</p>
            </div>
          </div>

          <div style={{ padding: '12px', backgroundColor: '#f5f5f5', borderRadius: '4px', marginBottom: '16px' }}>
            <h4 style={{ marginTop: 0 }}>Porteur de projet</h4>
            <p style={{ margin: '4px 0' }}><strong>Nom:</strong> {selectedProject?.porteur?.name}</p>
            <p style={{ margin: '4px 0' }}><strong>Email:</strong> {selectedProject?.porteur?.email}</p>
          </div>

          <p style={{ fontSize: '12px', color: '#999' }}>
            Soumis le: {selectedProject?.createdAt ? new Date(selectedProject.createdAt).toLocaleDateString('fr-FR') : '-'}
          </p>

          <div style={{ display: 'flex', gap: '8px', marginTop: '20px' }}>
            <Button onClick={() => setOpenDetails(false)} variant="secondary">Fermer</Button>
            <Button onClick={() => {
              setOpenDeclineDialog(true);
              setOpenDetails(false);
            }} variant="secondary" style={{ color: '#d32f2f' }}>
              Rejeter
            </Button>
            <Button
              onClick={() => selectedProject && handleApprove(selectedProject.id)}
              disabled={actionLoading}
              style={{ marginLeft: 'auto' }}
            >
              {actionLoading ? 'Chargement...' : 'Approuver'}
            </Button>
          </div>
        </div>
      </Modal>

      {/* Decline Modal */}
      <Modal
        isOpen={openDeclineDialog}
        onClose={() => setOpenDeclineDialog(false)}
        title="Rejeter le projet"
      >
        <div style={{ padding: '20px' }}>
          <p>Veuillez indiquer une raison pour le rejet de ce projet.</p>
          <textarea
            style={{
              width: '100%',
              padding: '8px',
              border: '1px solid #ddd',
              borderRadius: '4px',
              fontFamily: 'inherit',
              fontSize: '14px',
              minHeight: '100px',
            }}
            placeholder="Raison du rejet..."
            value={rejectionReason}
            onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setRejectionReason(e.target.value)}
            disabled={actionLoading}
          />
          <div style={{ display: 'flex', gap: '8px', marginTop: '16px' }}>
            <Button onClick={() => setOpenDeclineDialog(false)} variant="secondary">Annuler</Button>
            <Button
              onClick={() => selectedProject && handleDecline(selectedProject.id)}
              disabled={actionLoading}
              style={{ marginLeft: 'auto', color: '#d32f2f' }}
            >
              {actionLoading ? 'Chargement...' : 'Confirmer le rejet'}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
