import { type ReactNode } from 'react';
import './EmptyState.css';

export interface EmptyStateProps {
  icon?: ReactNode;
  title: string;
  description?: string;
  className?: string;
}

export function EmptyState({
  icon,
  title,
  description,
  className = '',
}: EmptyStateProps) {
  return (
    <div
      className={[
        'vulpes-empty-state',
        className,
      ].filter(Boolean).join(' ')}
    >
      {icon && <div className="vulpes-empty-state__icon">{icon}</div>}
      <h3 className="vulpes-empty-state__title">{title}</h3>
      {description && <p className="vulpes-empty-state__description">{description}</p>}
    </div>
  );
}
