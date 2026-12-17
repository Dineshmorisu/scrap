import React from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle } from 'lucide-react';
import Button from '../components/Button';
import ThemeSwitcher from '../components/ThemeSwitcher';

const NotFound = () => {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-elevated text-content p-4 text-center relative">
      <div className="fixed top-4 right-4 z-40">
        <ThemeSwitcher variant="dropdown" />
      </div>
      <div className="p-4 bg-surface-muted rounded-full text-accent-text mb-6 border border-edge">
        <AlertCircle size={48} />
      </div>
      <h1 className="text-4xl font-extrabold text-content tracking-tight mb-2">
        Page Not Found
      </h1>
      <p className="text-content-muted text-sm max-w-sm mb-8 leading-relaxed">
        The page you are looking for does not exist or has been relocated.
      </p>
      <Link to="/">
        <Button>Back to Scrap X</Button>
      </Link>
    </div>
  );
};

export default NotFound;
