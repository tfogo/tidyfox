import { type ReactNode } from 'react';
import './IconButton.css';

export interface IconButtonProps {
  icon: ReactNode;
  onClick?: () => void;
  tooltip?: string;
  size?: 'sm' | 'md' | 'lg';
  variant?: 'default' | 'ghost';
  disabled?: boolean;
  className?: string;
}

export function IconButton({
  icon,
  onClick,
  tooltip,
  size = 'md',
  variant = 'default',
  disabled = false,
  className = '',
}: IconButtonProps) {
  return (
    <button
      className={[
        'vulpes-icon-button',
        `vulpes-icon-button--${size}`,
        `vulpes-icon-button--${variant}`,
        className,
      ].filter(Boolean).join(' ')}
      onClick={onClick}
      disabled={disabled}
      title={tooltip}
      type="button"
    >
      {icon}
    </button>
  );
}
