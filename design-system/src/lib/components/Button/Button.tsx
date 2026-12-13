import { type ReactNode, type ButtonHTMLAttributes } from 'react';
import './Button.css';

export interface ButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> {
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  icon?: ReactNode;
  iconRight?: ReactNode;
  fullWidth?: boolean;
  loading?: boolean;
  disabled?: boolean;
  children?: ReactNode;
  className?: string;
}

export function Button({
  variant = 'primary',
  size = 'md',
  icon,
  iconRight,
  fullWidth = false,
  loading = false,
  disabled = false,
  children,
  className = '',
  ...props
}: ButtonProps) {
  return (
    <button
      className={[
        'vulpes-button',
        `vulpes-button--${variant}`,
        `vulpes-button--${size}`,
        fullWidth && 'vulpes-button--full-width',
        loading && 'vulpes-button--loading',
        className,
      ].filter(Boolean).join(' ')}
      disabled={disabled || loading}
      {...props}
    >
      {loading && <span className="vulpes-button__spinner" />}
      {!loading && icon && <span className="vulpes-button__icon">{icon}</span>}
      {children && <span className="vulpes-button__label">{children}</span>}
      {!loading && iconRight && <span className="vulpes-button__icon">{iconRight}</span>}
    </button>
  );
}
