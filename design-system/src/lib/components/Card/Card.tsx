import { type ReactNode, type HTMLAttributes } from 'react';
import './Card.css';

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  variant?: 'default' | 'elevated' | 'interactive';
  padding?: 'sm' | 'md' | 'lg' | 'none';
  noBorder?: boolean;
  children?: ReactNode;
  className?: string;
}

export function Card({
  variant = 'default',
  padding = 'md',
  noBorder = false,
  children,
  className = '',
  ...props
}: CardProps) {
  return (
    <div
      className={[
        'vulpes-card',
        `vulpes-card--${variant}`,
        `vulpes-card--padding-${padding}`,
        noBorder && 'vulpes-card--no-border',
        className,
      ].filter(Boolean).join(' ')}
      {...props}
    >
      {children}
    </div>
  );
}
