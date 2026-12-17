import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Input from '../components/Input';
import Button from '../components/Button';
import Card from '../components/Card';
import ThemeSwitcher from '../components/ThemeSwitcher';
import { Recycle, ShieldAlert } from 'lucide-react';
import { getDashboardPath } from '../utils/formatters';

const Login = () => {
  const [formData, setFormData] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { user, login } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (user) {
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
      setError('Please fill in all fields.');
      return;
    }

    setIsSubmitting(true);
    const result = await login(formData.email, formData.password);
    setIsSubmitting(false);

    if (result.success) {
      navigate(getDashboardPath(result.user.role));
    } else {
      setError(result.message || 'Invalid email or password.');
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-elevated text-content p-4 relative transition-colors duration-200">
      <div className="fixed top-4 right-4 z-40">
        <ThemeSwitcher variant="dropdown" />
      </div>

      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="inline-flex h-12 w-12 rounded-xl theme-brand-badge items-center justify-center text-white mb-4 shadow-lg">
            <Recycle size={26} />
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight theme-brand-text">
            Scrap X Login
          </h1>
          <p className="text-sm text-content-muted mt-2">
            Sign in as a Vehicle Owner (Client) or Scrapping Company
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
              label="Email Address"
              type="email"
              name="email"
              value={formData.email}
              onChange={handleChange}
              placeholder="client@scrapx.com"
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

            <Button type="submit" className="w-full py-2.5 mt-2" disabled={isSubmitting}>
              {isSubmitting ? 'Signing in...' : 'Sign In'}
            </Button>
          </form>

          {/* Quick Demo Fill */}
          <div className="mt-5 pt-4 border-t border-edge space-y-2">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-content-muted">
              Quick Fill Seeded Demo Accounts
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setFormData({ email: 'client@scrapx.com', password: 'Password@123' })}
                className="text-xs px-2.5 py-1 rounded bg-surface-muted hover:bg-surface-hover text-accent-text border border-edge-input transition-colors"
              >
                Demo Client
              </button>
              <button
                type="button"
                onClick={() => setFormData({ email: 'company@scrapx.com', password: 'Password@123' })}
                className="text-xs px-2.5 py-1 rounded bg-surface-muted hover:bg-surface-hover [color:var(--success-text)] border border-edge-input transition-colors"
              >
                Demo Company
              </button>
            </div>
          </div>
        </Card>

        <div className="text-center text-sm text-content-muted mt-6 space-y-2">
          <p>
            Don&apos;t have an account?{' '}
            <Link to="/register" className="font-semibold text-accent-text hover:underline">
              Register as Client or Company
            </Link>
          </p>
          <p>
            <Link
              to="/admin/login"
              className="inline-flex items-center gap-1.5 text-xs text-content-muted hover:text-content transition-colors"
            >
              <ShieldAlert size={13} />
              Administrator Portal Login
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default Login;
