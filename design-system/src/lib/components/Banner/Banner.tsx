import { type ReactNode } from 'react';
import { CheckCircle, AlertTriangle, XCircle, Info, X } from 'lucide-react';
import './Banner.css';

export interface BannerProps {
  variant: 'success' | 'warning' | 'error' | 'info';
  title: string;
  details?: string;
  dismissible?: boolean;
  onDismiss?: () => void;
  children?: ReactNode;
}

const variantIcons = {
  success: CheckCircle,
  warning: AlertTriangle,
  error: XCircle,
  info: Info,
};

export function Banner({
  variant,
  title,
  details,
  dismissible = false,
  onDismiss,
  children,
}: BannerProps) {
  const Icon = variantIcons[variant];

  return (
    <div className={`vulpes-banner vulpes-banner--${variant}`}>
      <span className="vulpes-banner__icon">
        <Icon size={18} />
      </span>
      <div className="vulpes-banner__content">
        <div className="vulpes-banner__title">{title}</div>
        {details && <div className="vulpes-banner__details">{details}</div>}
        {children}
      </div>
      {dismissible && (
        <button className="vulpes-banner__dismiss" onClick={onDismiss} aria-label="Dismiss">
          <X size={16} />
        </button>
      )}
    </div>
  );
}
