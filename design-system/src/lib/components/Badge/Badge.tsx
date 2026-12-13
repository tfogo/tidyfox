import { type ReactNode } from 'react';
import './Badge.css';

export interface BadgeProps {
  variant?: 'accent' | 'success' | 'warning' | 'danger' | 'neutral';
  size?: 'sm' | 'md';
  children?: ReactNode;
  className?: string;
}

export function Badge({
  variant = 'neutral',
  size = 'md',
  children,
  className = '',
}: BadgeProps) {
  return (
    <span
      className={[
        'vulpes-badge',
        `vulpes-badge--${variant}`,
        `vulpes-badge--${size}`,
        className,
      ].filter(Boolean).join(' ')}
    >
      {children}
    </span>
  );
}
