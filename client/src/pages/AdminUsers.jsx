import React, { useState, useEffect } from 'react';
import DashboardLayout from '../layouts/DashboardLayout';
import Card from '../components/Card';
import Table from '../components/Table';
import Badge from '../components/Badge';
import Button from '../components/Button';
import ConfirmDialog from '../components/ConfirmDialog';
import Select from '../components/Select';
import SearchBar from '../components/SearchBar';
import Pagination from '../components/Pagination';
import Loader from '../components/Loader';
import EmptyState from '../components/EmptyState';
import { Users } from 'lucide-react';
import { getAllUsers, toggleUserStatus } from '../services/adminService';
import { formatDate, humanizeLabel } from '../utils/formatters';

const AdminUsers = () => {
  const [users, setUsers] = useState([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toggleTarget, setToggleTarget] = useState(null);

  const loadUsers = async (targetPage = page) => {
    setLoading(true);
    setError('');
    try {
      const res = await getAllUsers({
        page: targetPage,
        limit: 10,
        search: search || undefined,
        role: roleFilter || undefined
      });
      setUsers(res.data.data.items || []);
      setTotalPages(res.data.data.pages || 1);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load users');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUsers(page);
  }, [page, roleFilter]);

  const handleToggleStatus = async () => {
    if (!toggleTarget) return;
    try {
      await toggleUserStatus(toggleTarget._id, !toggleTarget.isActive);
      setToggleTarget(null);
      loadUsers(page);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update user status');
      setToggleTarget(null);
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-extrabold text-content tracking-tight">Registered Users</h1>
          <p className="text-sm text-content-muted mt-1">View platform accounts and activate or suspend access.</p>
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <SearchBar
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onSearch={() => {
              setPage(1);
              loadUsers(1);
            }}
            placeholder="Search by name, email, or phone..."
            className="flex-1"
          />
          <Select
            value={roleFilter}
            onChange={(e) => {
              setRoleFilter(e.target.value);
              setPage(1);
            }}
            placeholder="All Roles"
            options={[
              { value: 'user', label: 'Clients (User)' },
              { value: 'company', label: 'Companies' },
              { value: 'admin', label: 'Admins' }
            ]}
            className="sm:w-48"
          />
          <Button
            variant="secondary"
            onClick={() => {
              setPage(1);
              loadUsers(1);
            }}
          >
            Search
          </Button>
        </div>

        {error && (
          <div className="theme-alert-danger text-sm px-4 py-3 rounded-lg">
            {error}
          </div>
        )}

        {loading ? (
          <div className="py-16">
            <Loader />
          </div>
        ) : users.length === 0 ? (
          <EmptyState title="No users found" icon={Users} />
        ) : (
          <Card>
            <Table
              headers={['Name & Email', 'Phone', 'Role', 'Joined', 'Status', 'Action']}
              data={users}
              renderRow={(u) => (
                <tr key={u._id} className="hover:bg-surface-hover transition-colors">
                  <td className="px-6 py-4 text-sm">
                    <p className="font-semibold text-content">{u.name}</p>
                    <p className="text-xs text-content-muted">{u.email}</p>
                  </td>
                  <td className="px-6 py-4 text-xs text-content-secondary">{u.phone || '—'}</td>
                  <td className="px-6 py-4">
                    <Badge variant={u.role === 'admin' ? 'danger' : u.role === 'company' ? 'warning' : 'primary'}>
                      {u.role === 'user' ? 'Client' : humanizeLabel(u.role)}
                    </Badge>
                  </td>
                  <td className="px-6 py-4 text-xs text-content-muted">{formatDate(u.createdAt)}</td>
                  <td className="px-6 py-4">
                    <Badge variant={u.isActive ? 'success' : 'danger'}>
                      {u.isActive ? 'Active' : 'Suspended'}
                    </Badge>
                  </td>
                  <td className="px-6 py-4">
                    {u.role !== 'admin' && (
                      <Button
                        size="sm"
                        variant={u.isActive ? 'danger' : 'success'}
                        onClick={() => setToggleTarget(u)}
                      >
                        {u.isActive ? 'Suspend' : 'Activate'}
                      </Button>
                    )}
                  </td>
                </tr>
              )}
            />
            <Pagination currentPage={page} totalPages={totalPages} onPageChange={setPage} className="mt-4" />
          </Card>
        )}
      </div>

      <ConfirmDialog
        isOpen={Boolean(toggleTarget)}
        variant={toggleTarget?.isActive ? 'danger' : 'success'}
        title={toggleTarget?.isActive ? 'Suspend User Account' : 'Activate User Account'}
        message={`${toggleTarget?.isActive ? 'Suspend' : 'Reactivate'} access for ${toggleTarget?.name} (${toggleTarget?.email})?`}
        confirmText={toggleTarget?.isActive ? 'Suspend' : 'Activate'}
        onConfirm={handleToggleStatus}
        onCancel={() => setToggleTarget(null)}
      />
    </DashboardLayout>
  );
};

export default AdminUsers;
