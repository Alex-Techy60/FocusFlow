import React, { useEffect } from 'react';
import { X } from 'lucide-react';
import { Button } from './Button';

export function Card({ children, padded = true, interactive = false, className = '', ...props }) {
  const classes = [
    'ui-card',
    padded ? 'ui-card-padded' : '',
    interactive ? 'ui-card-interactive' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div className={classes} {...props}>
      {children}
    </div>
  );
}

export function Badge({ children, variant = 'neutral', className = '' }) {
  return <span className={`ui-badge ui-badge-${variant} ${className}`}>{children}</span>;
}

export function PageHeader({ title, subtitle, actions = null }) {
  return (
    <header className="ui-page-header">
      <div>
        <h1 className="ui-page-title">{title}</h1>
        {subtitle && <p className="ui-page-subtitle">{subtitle}</p>}
      </div>
      {actions && <div className="ui-page-actions">{actions}</div>}
    </header>
  );
}

export function EmptyState({ icon, title, description, action = null }) {
  return (
    <div className="ui-empty">
      {icon && <div className="ui-empty-icon" aria-hidden="true">{icon}</div>}
      <h3 className="ui-empty-title">{title}</h3>
      {description && <p className="ui-empty-desc">{description}</p>}
      {action}
    </div>
  );
}

export function Alert({ variant = 'info', icon = null, children, className = '' }) {
  return (
    <div className={`ui-alert ui-alert-${variant} ${className}`} role="status">
      {icon && <span aria-hidden="true">{icon}</span>}
      <div className="ui-alert-content">{children}</div>
    </div>
  );
}

export function Modal({ title, onClose, children, footer = null, size = 'md' }) {
  useEffect(() => {
    const handleKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [onClose]);

  return (
    <div className="ui-modal-backdrop" onClick={onClose}>
      <div
        className={`ui-modal ${size === 'sm' ? 'ui-modal-sm' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="ui-modal-header">
          <h2 className="ui-modal-title">{title}</h2>
          <Button variant="ghost" size="sm" iconOnly onClick={onClose} aria-label="Close dialog">
            <X size={16} />
          </Button>
        </div>
        <div className="ui-modal-body">{children}</div>
        {footer && <div className="ui-modal-footer">{footer}</div>}
      </div>
    </div>
  );
}

export function ConfirmDialog({
  title,
  message,
  confirmLabel = 'Delete',
  cancelLabel = 'Cancel',
  variant = 'danger',
  onConfirm,
  onCancel,
}) {
  return (
    <Modal
      title={title}
      size="sm"
      onClose={onCancel}
      footer={
        <>
          <Button variant="secondary" onClick={onCancel}>
            {cancelLabel}
          </Button>
          <Button variant={variant} onClick={onConfirm}>
            {confirmLabel}
          </Button>
        </>
      }
    >
      <p style={{ margin: 0, color: 'var(--color-text-secondary)', fontSize: 'var(--text-base)' }}>
        {message}
      </p>
    </Modal>
  );
}
