import { useAuthStore } from '@contexts/authStore';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Menu, LogOut, Home, FileText, Users, Wallet, TrendingUp, AlertCircle, BarChart3, Bell, Archive, Shield, MessageSquare } from 'lucide-react';
import { useState } from 'react';
import '../styles/sidebar.css';

export const Sidebar = () => {
  const [isOpen, setIsOpen] = useState(true);
  const { clearAuth, role } = useAuthStore();
  const navigate = useNavigate();
  const location = useLocation();

  const normalizeRole = (value: string | null) => {
    if (!value) return null;
    const upper = value.toUpperCase();
    if (upper === 'SUPER' || upper === 'ADMIN' || upper === 'ADMIN_SUPER') return 'ADMIN_SUPER';
    if (upper === 'COMPLIANCE' || upper === 'ADMIN_COMPLIANCE') return 'ADMIN_COMPLIANCE';
    if (upper === 'FINANCIAL' || upper === 'ADMIN_FINANCIAL') return 'ADMIN_FINANCIAL';
    return value;
  };

  const handleLogout = () => {
    clearAuth();
    navigate('/login');
  };

  const menuSections = [
    {
      title: 'Vue generale',
      items: [
        { icon: Home, label: 'Tableau de bord', path: '/', roles: ['ADMIN_SUPER', 'ADMIN_COMPLIANCE', 'ADMIN_FINANCIAL'] },
        { icon: BarChart3, label: 'Rapports', path: '/reports', roles: ['ADMIN_SUPER', 'ADMIN_FINANCIAL', 'ADMIN_COMPLIANCE'] },
      ],
    },
    {
      title: 'Operations',
      items: [
        { icon: FileText, label: 'Projets', path: '/projects', roles: ['ADMIN_SUPER', 'ADMIN_COMPLIANCE'] },
        { icon: FileText, label: 'Projets speciaux', path: '/special-projects', roles: ['ADMIN_SUPER', 'ADMIN_COMPLIANCE'] },
        { icon: AlertCircle, label: 'Projets en attente', path: '/pending-projects', roles: ['ADMIN_SUPER', 'ADMIN_COMPLIANCE'] },
        { icon: Archive, label: 'Historique projets', path: '/project-history', roles: ['ADMIN_SUPER', 'ADMIN_COMPLIANCE'] },
        { icon: TrendingUp, label: 'Investissements', path: '/investments', roles: ['ADMIN_SUPER', 'ADMIN_FINANCIAL'] },
        { icon: Wallet, label: 'Portefeuilles', path: '/wallets', roles: ['ADMIN_SUPER', 'ADMIN_FINANCIAL'] },
        { icon: AlertCircle, label: 'Gestion KYC', path: '/kyc', roles: ['ADMIN_SUPER', 'ADMIN_COMPLIANCE'] },
        { icon: MessageSquare, label: 'Moderation commentaires', path: '/project-comments', roles: ['ADMIN_SUPER', 'ADMIN_COMPLIANCE', 'ADMIN_FINANCIAL'] },
        { icon: Bell, label: 'Notifications', path: '/notifications', roles: ['ADMIN_SUPER'] },
      ],
    },
    {
      title: 'Gouvernance',
      items: [
        { icon: Users, label: 'Utilisateurs', path: '/users', roles: ['ADMIN_SUPER'] },
        { icon: Shield, label: 'Journaux admin', path: '/audit-logs', roles: ['ADMIN_SUPER', 'ADMIN_COMPLIANCE', 'ADMIN_FINANCIAL'] },
      ],
    },
  ];

  const normalizedRole = normalizeRole(role);
  const isItemVisible = (roles: string[]) => roles.includes(normalizedRole || '');

  return (
    <div className={`sidebar ${isOpen ? 'open' : 'closed'}`}>
      <div className="sidebar-header">
        <h1>SeedUp</h1>
        <button className="toggle-btn" onClick={() => setIsOpen(!isOpen)}>
          <Menu size={24} />
        </button>
      </div>

      <nav className="sidebar-nav">
        {menuSections.map((section) => {
          const items = section.items.filter((item) => isItemVisible(item.roles));
          if (items.length === 0) return null;

          return (
            <div key={section.title} className="nav-section">
              {isOpen && <div className="nav-section-title">{section.title}</div>}
              {items.map((item) => {
                const isActive = location.pathname === item.path;
                return (
                  <Link
                    key={item.path}
                    to={item.path}
                    className={`nav-item ${isActive ? 'active' : ''}`}
                    title={item.label}
                  >
                    <item.icon size={20} />
                    {isOpen && <span>{item.label}</span>}
                  </Link>
                );
              })}
            </div>
          );
        })}
      </nav>

      <div className="sidebar-footer">
        <button className="logout-btn" onClick={handleLogout} title="Deconnexion">
          <LogOut size={20} />
          {isOpen && <span>Deconnexion</span>}
        </button>
      </div>
    </div>
  );
};
