import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '@contexts/authStore';
import { Button } from '@components/Button';
import '../styles/auth.css';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';
const ADMIN_ROLES = ['ADMIN_SUPER', 'ADMIN_COMPLIANCE', 'ADMIN_FINANCIAL'];

/** Build a dev-only JWT whose payload contains email + roles so the backend
 *  dev-fallback path assigns the correct role to the auto-created user. */
function buildDevAdminToken(email: string): string {
  const toBase64Url = (str: string) =>
    btoa(unescape(encodeURIComponent(str)))
      .replace(/=/g, '')
      .replace(/\+/g, '-')
      .replace(/\//g, '_');

  const header = toBase64Url(JSON.stringify({ alg: 'none', typ: 'JWT' }));
  const payload = toBase64Url(
    JSON.stringify({
      sub: `admin-dev-${email}`,
      email,
      roles: ['ADMIN_SUPER'],
      iat: Math.floor(Date.now() / 1000),
    })
  );
  return `${header}.${payload}.dev`;
}

export const LoginPage = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { token, setAuth } = useAuthStore();

  useEffect(() => {
    if (token) {
      navigate('/', { replace: true });
    }
  }, [token, navigate]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!email || !password) {
      setError('Please enter email and password');
      return;
    }

    setLoading(true);

    try {
      // Try real backend login first
      const response = await fetch(`${API_URL}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });

      const data = await response.json();

      if (response.ok && data.token && data.user) {
        const roles: string[] = Array.isArray(data.user.roles) ? data.user.roles : [];
        const isAdmin = roles.some((r) => ADMIN_ROLES.includes(r));
        if (!isAdmin) {
          setError('Access denied: admin account required');
          return;
        }
        setAuth(data.token, data.user.id, roles[0] || 'ADMIN_SUPER');
        navigate('/', { replace: true });
        return;
      }

      // In development, fall back to a dev token so the backend can create an
      // auto-provisioned admin account via its dev-fallback path.
      if (import.meta.env.DEV) {
        const devToken = buildDevAdminToken(email);
        setAuth(devToken, `admin-dev-${email}`, 'ADMIN_SUPER');
        navigate('/', { replace: true });
        return;
      }

      setError(data.error || 'Invalid credentials');
    } catch {
      // Network failure: in dev still allow access via dev token
      if (import.meta.env.DEV) {
        const devToken = buildDevAdminToken(email);
        setAuth(devToken, `admin-dev-${email}`, 'ADMIN_SUPER');
        navigate('/', { replace: true });
        return;
      }
      setError('Cannot connect to the backend server');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-container">
      <div className="login-card">
        <div className="login-header">
          <h1>SeedUp Admin</h1>
          <p>Dashboard</p>
        </div>

        <form onSubmit={handleLogin} className="login-form">
          <div className="form-group">
            <label>Email Address</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@seedup.com"
              className="form-input"
              disabled={loading}
            />
          </div>

          <div className="form-group">
            <label>Password</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="form-input"
              disabled={loading}
            />
          </div>

          {error && <div className="error-message">{error}</div>}

          <Button
            type="submit"
            variant="primary"
            size="lg"
            loading={loading}
            disabled={loading}
            style={{ width: '100%' }}
          >
            Sign In
          </Button>
        </form>

        <p className="login-footer">
          Use your admin credentials, or any email/password in development mode
        </p>
      </div>
    </div>
  );
};
