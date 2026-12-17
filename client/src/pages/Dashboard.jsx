import React from 'react';
import { useAuth } from '../context/AuthContext';
import DashboardLayout from '../layouts/DashboardLayout';
import Card from '../components/Card';
import Button from '../components/Button';
import Badge from '../components/Badge';

const Dashboard = () => {
  const { user } = useAuth();

  return (
    <DashboardLayout>
      <div className="space-y-8">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-extrabold text-content tracking-tight">
              Hello, {user?.name}!
            </h1>
            <p className="text-sm text-content-muted mt-1">
              Welcome to your development workspace.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-8 max-w-3xl">
          <Card
            title="Technical Foundation Verified"
            subtitle="Explore authentication state and themed UI component tokens."
          >
            <div className="space-y-6">
              <p className="text-sm text-content-secondary leading-relaxed">
                Your frontend uses <strong>Tailwind CSS</strong> backed by live CSS theme variables.
              </p>

              <div className="space-y-4">
                <div>
                  <h4 className="text-xs font-bold text-content-muted uppercase tracking-widest mb-2">Badge Tokens</h4>
                  <div className="flex flex-wrap gap-2">
                    <Badge variant="primary">Primary</Badge>
                    <Badge variant="success">Success</Badge>
                    <Badge variant="warning">Warning</Badge>
                    <Badge variant="danger">Danger</Badge>
                    <Badge variant="info">Info</Badge>
                  </div>
                </div>

                <div>
                  <h4 className="text-xs font-bold text-content-muted uppercase tracking-widest mb-2">Button Tokens</h4>
                  <div className="flex flex-wrap gap-2">
                    <Button variant="primary" size="sm">Primary</Button>
                    <Button variant="secondary" size="sm">Secondary</Button>
                    <Button variant="outline" size="sm">Outline</Button>
                    <Button variant="danger" size="sm">Danger</Button>
                  </div>
                </div>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default Dashboard;
