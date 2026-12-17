import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Input from '../components/Input';
import Button from '../components/Button';
import Card from '../components/Card';
import ThemeSwitcher from '../components/ThemeSwitcher';
import { User, Building2 } from 'lucide-react';
import { getDashboardPath } from '../utils/formatters';

const Register = () => {
  const [role, setRole] = useState('user');
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    address: '',
    password: '',
    confirmPassword: '',
    companyName: '',
    registrationNumber: '',
    licenseNumber: '',
    city: ''
  });
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { user, register } = useAuth();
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
    const {
      name,
      email,
      phone,
      address,
      password,
      confirmPassword,
      companyName,
      registrationNumber,
      licenseNumber,
      city
    } = formData;

    if (!name || !email || !password || !confirmPassword) {
      setError('Please fill in all required personal fields.');
      return;
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    if (role === 'company' && (!companyName || !registrationNumber || !licenseNumber || !city)) {
      setError('Company name, registration number, license number, and city are required for companies.');
      return;
    }

    setIsSubmitting(true);
    const payload = {
      name,
      email,
      password,
      role,
      phone,
      address,
      ...(role === 'company' && {
        companyDetails: {
          companyName,
          registrationNumber,
          licenseNumber,
          city,
          address: address || city,
          contactPhone: phone
        }
      })
    };

    const result = await register(payload);
    setIsSubmitting(false);

    if (result.success) {
      navigate(getDashboardPath(result.user.role));
    } else {
      setError(result.message || 'Registration failed.');
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-elevated text-content p-4 py-10 relative transition-colors duration-200">
      <div className="fixed top-4 right-4 z-40">
        <ThemeSwitcher variant="dropdown" />
      </div>

      <div className="w-full max-w-lg">
        <div className="text-center mb-6">
          <h1 className="text-3xl font-extrabold tracking-tight theme-brand-text">
            Join Scrap X
          </h1>
          <p className="text-sm text-content-muted mt-1.5">
            Create a Vehicle Owner or Registered Scrapping Company account
          </p>
        </div>

        <Card>
          {/* Role Switcher */}
          <div className="grid grid-cols-2 gap-3 mb-6">
            <button
              type="button"
              onClick={() => setRole('user')}
              className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg text-sm font-semibold border transition-all ${
                role === 'user'
                  ? 'theme-accent-box'
                  : 'bg-surface-muted border-edge-input text-content-muted hover:text-content'
              }`}
            >
              <User size={16} />
              Vehicle Owner
            </button>
            <button
              type="button"
              onClick={() => setRole('company')}
              className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg text-sm font-semibold border transition-all ${
                role === 'company'
                  ? 'theme-alert-success'
                  : 'bg-surface-muted border-edge-input text-content-muted hover:text-content'
              }`}
            >
              <Building2 size={16} />
              Scrapping Company
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="theme-alert-danger text-xs px-4 py-3 rounded-lg">
                {error}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="Full Name"
                name="name"
                value={formData.name}
                onChange={handleChange}
                placeholder="Arjun Nair"
                required
              />
              <Input
                label="Phone Number"
                name="phone"
                value={formData.phone}
                onChange={handleChange}
                placeholder="+91 98765 43210"
              />
            </div>

            <Input
              label="Email Address"
              type="email"
              name="email"
              value={formData.email}
              onChange={handleChange}
              placeholder="name@domain.com"
              required
            />

            <Input
              label="Address"
              name="address"
              value={formData.address}
              onChange={handleChange}
              placeholder="Street, Area, City"
            />

            {role === 'company' && (
              <div className="pt-3 border-t border-edge space-y-4">
                <p className="text-xs font-bold uppercase tracking-wider [color:var(--success-text)]">
                  Company Verification Details (Pending Admin Approval)
                </p>
                <Input
                  label="Registered Company Name"
                  name="companyName"
                  value={formData.companyName}
                  onChange={handleChange}
                  placeholder="GreenMelt Auto Recyclers Pvt Ltd"
                  required
                />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Input
                    label="Company Registration No."
                    name="registrationNumber"
                    value={formData.registrationNumber}
                    onChange={handleChange}
                    placeholder="CIN-KA-2024-001"
                    required
                  />
                  <Input
                    label="RVSF License Number"
                    name="licenseNumber"
                    value={formData.licenseNumber}
                    onChange={handleChange}
                    placeholder="RVSF-KA-101"
                    required
                  />
                </div>
                <Input
                  label="Primary Yard City"
                  name="city"
                  value={formData.city}
                  onChange={handleChange}
                  placeholder="Bengaluru"
                  required
                />
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="Password"
                type="password"
                name="password"
                value={formData.password}
                onChange={handleChange}
                placeholder="••••••••"
                required
              />
              <Input
                label="Confirm Password"
                type="password"
                name="confirmPassword"
                value={formData.confirmPassword}
                onChange={handleChange}
                placeholder="••••••••"
                required
              />
            </div>

            <Button type="submit" className="w-full py-2.5 mt-2" disabled={isSubmitting}>
              {isSubmitting ? 'Creating Account...' : 'Create Account'}
            </Button>
          </form>
        </Card>

        <p className="text-center text-sm text-content-muted mt-6">
          Already registered?{' '}
          <Link to="/login" className="font-semibold text-accent-text hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
};

export default Register;
