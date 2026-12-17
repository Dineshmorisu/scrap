import React from 'react';
import Button from './Button';
import { AlertTriangle } from 'lucide-react';

const ConfirmDialog = ({
  isOpen,
  title = 'Are you sure?',
  message = 'This action cannot be undone.',
  confirmText = 'Confirm',
  cancelText = 'Cancel',
  onConfirm,
  onCancel,
  variant = 'danger'
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[var(--bg-backdrop)] backdrop-blur-sm animate-fade-in">
      <div className="w-full max-w-md theme-dropdown rounded-xl overflow-hidden shadow-2xl border border-edge p-6">
        <div className="flex items-center space-x-3 mb-4">
          <div className="p-2 rounded-lg theme-alert-danger">
            <AlertTriangle size={24} />
          </div>
          <h3 className="text-lg font-bold text-content">{title}</h3>
        </div>
        <p className="text-sm text-content-muted mb-6 leading-relaxed">
          {message}
        </p>
        <div className="flex justify-end space-x-3">
          <Button variant="outline" onClick={onCancel} size="sm">
            {cancelText}
          </Button>
          <Button variant={variant} onClick={onConfirm} size="sm">
            {confirmText}
          </Button>
        </div>
      </div>
    </div>
  );
};

export default ConfirmDialog;
