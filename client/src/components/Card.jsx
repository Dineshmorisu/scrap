import React from 'react';

const Card = ({ children, className = '', title, subtitle, footer }) => {
  return (
    <div className={`glass rounded-xl overflow-hidden transition-all duration-300 ${className}`}>
      {(title || subtitle) && (
        <div className="border-b border-edge p-5 bg-[var(--bg-card-header)]">
          {title && <h3 className="text-lg font-bold text-content">{title}</h3>}
          {subtitle && <p className="text-sm text-content-muted mt-1">{subtitle}</p>}
        </div>
      )}
      <div className="p-6">{children}</div>
      {footer && (
        <div className="border-t border-edge px-6 py-4 bg-[var(--bg-card-header)]">
          {footer}
        </div>
      )}
    </div>
  );
};

export default Card;
