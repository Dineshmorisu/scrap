import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { SocketProvider } from './context/SocketContext';
import { ThemeProvider } from './context/ThemeContext';
import ProtectedRoute from './components/ProtectedRoute';
import Loader from './components/Loader';
import { getDashboardPath } from './utils/formatters';

import Login from './pages/Login';
import AdminLogin from './pages/AdminLogin';
import Register from './pages/Register';
import Profile from './pages/Profile';
import Notifications from './pages/Notifications';
import NotFound from './pages/NotFound';

import ClientDashboard from './pages/ClientDashboard';
import Vehicles from './pages/Vehicles';
import ScrapRequests from './pages/ScrapRequests';
import JobTracking from './pages/JobTracking';
import Certificates from './pages/Certificates';
import CertificateDetail from './pages/CertificateDetail';
import Claims from './pages/Claims';

import CompanyDashboard from './pages/CompanyDashboard';
import Marketplace from './pages/Marketplace';
import CompanyOffers from './pages/CompanyOffers';
import CompanyJobs from './pages/CompanyJobs';

import AdminDashboard from './pages/AdminDashboard';
import AdminCompanies from './pages/AdminCompanies';
import AdminUsers from './pages/AdminUsers';
import AdminRequests from './pages/AdminRequests';
import AdminClaims from './pages/AdminClaims';
import AdminValuationRules from './pages/AdminValuationRules';

const HomeRedirect = () => {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-app">
        <Loader />
      </div>
    );
  }
  if (!user) return <Navigate to="/login" replace />;
  return <Navigate to={getDashboardPath(user.role)} replace />;
};

function App() {
  return (
    <ThemeProvider>
      <Router>
        <AuthProvider>
          <SocketProvider>
          <Routes>
            {/* Public Authentication Routes */}
            <Route path="/login" element={<Login />} />
            <Route path="/admin/login" element={<AdminLogin />} />
            <Route path="/register" element={<Register />} />

            {/* Role-Aware Home Redirect */}
            <Route path="/" element={<HomeRedirect />} />

            {/* Shared Protected Routes */}
            <Route
              path="/profile"
              element={
                <ProtectedRoute>
                  <Profile />
                </ProtectedRoute>
              }
            />
            <Route
              path="/notifications"
              element={
                <ProtectedRoute>
                  <Notifications />
                </ProtectedRoute>
              }
            />
            <Route
              path="/certificates/:id"
              element={
                <ProtectedRoute allowedRoles={['user', 'company', 'admin']}>
                  <CertificateDetail />
                </ProtectedRoute>
              }
            />

            {/* Client (Vehicle Owner) Routes */}
            <Route
              path="/dashboard"
              element={
                <ProtectedRoute allowedRoles={['user']}>
                  <ClientDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/vehicles"
              element={
                <ProtectedRoute allowedRoles={['user']}>
                  <Vehicles />
                </ProtectedRoute>
              }
            />
            <Route
              path="/scrap-requests"
              element={
                <ProtectedRoute allowedRoles={['user']}>
                  <ScrapRequests />
                </ProtectedRoute>
              }
            />
            <Route
              path="/tracking"
              element={
                <ProtectedRoute allowedRoles={['user']}>
                  <JobTracking />
                </ProtectedRoute>
              }
            />
            <Route
              path="/certificates"
              element={
                <ProtectedRoute allowedRoles={['user']}>
                  <Certificates />
                </ProtectedRoute>
              }
            />
            <Route
              path="/claims"
              element={
                <ProtectedRoute allowedRoles={['user']}>
                  <Claims />
                </ProtectedRoute>
              }
            />

            {/* Scrapping Company Routes */}
            <Route
              path="/company/dashboard"
              element={
                <ProtectedRoute allowedRoles={['company']}>
                  <CompanyDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/company/marketplace"
              element={
                <ProtectedRoute allowedRoles={['company']}>
                  <Marketplace />
                </ProtectedRoute>
              }
            />
            <Route
              path="/company/offers"
              element={
                <ProtectedRoute allowedRoles={['company']}>
                  <CompanyOffers />
                </ProtectedRoute>
              }
            />
            <Route
              path="/company/jobs"
              element={
                <ProtectedRoute allowedRoles={['company']}>
                  <CompanyJobs />
                </ProtectedRoute>
              }
            />
            <Route
              path="/company/certificates"
              element={
                <ProtectedRoute allowedRoles={['company']}>
                  <Certificates />
                </ProtectedRoute>
              }
            />

            {/* Admin Routes */}
            <Route
              path="/admin/dashboard"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <AdminDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/companies"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <AdminCompanies />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/users"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <AdminUsers />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/requests"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <AdminRequests />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/claims"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <AdminClaims />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/valuation-rules"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <AdminValuationRules />
                </ProtectedRoute>
              }
            />

            {/* 404 Route */}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </SocketProvider>
      </AuthProvider>
    </Router>
  </ThemeProvider>
  );
}

export default App;
