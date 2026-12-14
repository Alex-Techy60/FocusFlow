import React, { useId } from 'react';
import { AlertCircle } from 'lucide-react';

export function Input({
  label,
  required = false,
  error = '',
  icon = null,
  className = '',
  id: providedId,
  ...props
}) {
  const generatedId = useId();
  const id = providedId || generatedId;

  return (
    <div className="ui-field">
      {label && (
        <label htmlFor={id} className="ui-label">
          <span>{label}</span>
          {required && <span className="ui-required" aria-hidden="true">*</span>}
        </label>
      )}
      <div className="ui-input-wrap">
        {icon && <span className="ui-input-icon" aria-hidden="true">{icon}</span>}
        <input
          id={id}
          className={[
            'ui-input',
            icon ? 'ui-input-with-icon' : '',
            error ? 'ui-input-error' : '',
            className,
          ]
            .filter(Boolean)
            .join(' ')}
          aria-invalid={Boolean(error)}
          {...props}
        />
      </div>
      {error && (
        <span className="ui-field-error" role="alert">
          <AlertCircle size={13} aria-hidden="true" />
          <span>{error}</span>
        </span>
      )}
    </div>
  );
}

export function Textarea({
  label,
  required = false,
  error = '',
  className = '',
  id: providedId,
  ...props
}) {
  const generatedId = useId();
  const id = providedId || generatedId;

  return (
    <div className="ui-field">
      {label && (
        <label htmlFor={id} className="ui-label">
          <span>{label}</span>
          {required && <span className="ui-required" aria-hidden="true">*</span>}
        </label>
      )}
      <textarea
        id={id}
        className={['ui-textarea', error ? 'ui-input-error' : '', className].filter(Boolean).join(' ')}
        aria-invalid={Boolean(error)}
        {...props}
      />
      {error && (
        <span className="ui-field-error" role="alert">
          <AlertCircle size={13} aria-hidden="true" />
          <span>{error}</span>
        </span>
      )}
    </div>
  );
}

export function Select({
  label,
  required = false,
  error = '',
  children,
  className = '',
  id: providedId,
  ...props
}) {
  const generatedId = useId();
  const id = providedId || generatedId;

  return (
    <div className="ui-field">
      {label && (
        <label htmlFor={id} className="ui-label">
          <span>{label}</span>
          {required && <span className="ui-required" aria-hidden="true">*</span>}
        </label>
      )}
      <select
        id={id}
        className={['ui-select', error ? 'ui-input-error' : '', className].filter(Boolean).join(' ')}
        aria-invalid={Boolean(error)}
        {...props}
      >
        {children}
      </select>
      {error && (
        <span className="ui-field-error" role="alert">
          <AlertCircle size={13} aria-hidden="true" />
          <span>{error}</span>
        </span>
      )}
    </div>
  );
}
