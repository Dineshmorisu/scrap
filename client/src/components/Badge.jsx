import React from 'react';

const Badge = ({ children, variant = 'info', className = '' }) => {
  const variants = {
    primary: 'bg-[var(--accent-soft-bg)] text-[var(--accent-text)] border border-[var(--accent-soft-border)]',
    secondary: 'bg-[var(--secondary-badge-bg)] text-[var(--secondary-badge-text)] border border-[var(--secondary-badge-border)]',
    success: 'bg-[var(--success-bg)] text-[var(--success-text)] border border-[var(--success-border)]',
    danger: 'bg-[var(--danger-bg)] text-[var(--danger-text)] border border-[var(--danger-border)]',
    warning: 'bg-[var(--warning-bg)] text-[var(--warning-text)] border border-[var(--warning-border)]',
    info: 'bg-[var(--info-bg)] text-[var(--info-text)] border border-[var(--info-border)]',
  };

  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold tracking-wide ${variants[variant] || variants.info} ${className}`}
    >
      {children}
    </span>
  );
};

export default Badge;
