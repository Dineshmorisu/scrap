import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Input from '../components/Input';
import Button from '../components/Button';
import Card from '../components/Card';
import ThemeSwitcher from '../components/ThemeSwitcher';
import { ShieldCheck, ArrowLeft } from 'lucide-react';
import { getDashboardPath } from '../utils/formatters';

const AdminLogin = () => {
  const [formData, setFormData] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { user, login, logout } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (user?.role === 'admin') {
      navigate('/admin/dashboard', { replace: true });
    } else if (user) {
      navigate(getDashboardPath(user.role), { replace: true });
    }
  }, [user, navigate]);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    if (error) setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.email || !formData.password) {
      setError('Please enter administrator email and password.');
      return;
    }

    setIsSubmitting(true);
    const result = await login(formData.email, formData.password);
    setIsSubmitting(false);

    if (result.success) {
      if (result.user.role !== 'admin') {
        logout();
        setError('Administrator privileges required. Please use the standard login for Client/Company accounts.');
        return;
      }
      navigate('/admin/dashboard');
    } else {
      setError(result.message || 'Invalid administrator credentials.');
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-elevated text-content p-4 relative transition-colors duration-200">
      <div className="fixed top-4 right-4 z-40">
        <ThemeSwitcher variant="dropdown" />
      </div>

      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="inline-flex h-12 w-12 rounded-xl theme-alert-danger items-center justify-center mb-4">
            <ShieldCheck size={26} />
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight text-content">
            Scrap X Admin Portal
          </h1>
          <p className="text-sm text-content-muted mt-2">
            Authorized system administrators only
          </p>
        </div>

        <Card>
          <form onSubmit={handleSubmit} className="space-y-5">
            {error && (
              <div className="theme-alert-danger text-xs px-4 py-3 rounded-lg">
                {error}
              </div>
            )}

            <Input
              label="Admin Email"
              type="email"
              name="email"
              value={formData.email}
              onChange={handleChange}
              placeholder="admin@scrapx.com"
              required
            />

            <Input
              label="Password"
              type="password"
              name="password"
              value={formData.password}
              onChange={handleChange}
              placeholder="••••••••"
              required
            />

            <Button type="submit" variant="danger" className="w-full py-2.5" disabled={isSubmitting}>
              {isSubmitting ? 'Verifying...' : 'Sign In to Admin Console'}
            </Button>
          </form>

          <div className="mt-4 pt-4 border-t border-edge flex items-center justify-between">
            <button
              type="button"
              onClick={() => setFormData({ email: 'admin@scrapx.com', password: 'Password@123' })}
              className="text-xs px-2.5 py-1 rounded bg-surface-muted hover:bg-surface-hover [color:var(--danger-text)] border border-edge-input transition-colors"
            >
              Quick Fill Seeded Admin
            </button>
            <Link to="/login" className="text-xs text-content-muted hover:text-content inline-flex items-center gap-1">
              <ArrowLeft size={13} /> Client/Company Login
            </Link>
          </div>
        </Card>
      </div>
    </div>
  );
};

export default AdminLogin;
