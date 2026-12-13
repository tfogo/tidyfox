import { type ReactNode, useState, useEffect, useRef } from 'react';
import { ChevronDown } from 'lucide-react';
import './SplitButton.css';

export interface SplitButtonItem {
  label: string;
  value: string;
  icon?: ReactNode;
}

export interface SplitButtonProps {
  items: SplitButtonItem[];
  value: string;
  onChange?: (value: string) => void;
  onClick?: () => void;
  variant?: 'primary' | 'secondary' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  icon?: ReactNode;
  label?: string;
  loading?: boolean;
  disabled?: boolean;
  className?: string;
}

export function SplitButton({
  items,
  value,
  onChange,
  onClick,
  variant = 'primary',
  size = 'md',
  icon,
  label,
  loading = false,
  disabled = false,
  className = '',
}: SplitButtonProps) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    if (open) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
    }
  }, [open]);

  const selectedItem = items.find((item) => item.value === value);

  return (
    <div
      className={[
        'vulpes-split-button',
        `vulpes-split-button--${variant}`,
        `vulpes-split-button--${size}`,
        open && 'vulpes-split-button--open',
        loading && 'vulpes-split-button--loading',
        className,
      ].filter(Boolean).join(' ')}
      ref={ref}
    >
      <button
        className="vulpes-split-button__action"
        onClick={onClick}
        disabled={disabled || loading}
      >
        {loading && <span className="vulpes-split-button__spinner" />}
        {!loading && icon && <span className="vulpes-split-button__icon">{icon}</span>}
        <span className="vulpes-split-button__label">{label ?? selectedItem?.label ?? 'Select...'}</span>
      </button>
      <div className="vulpes-split-button__divider" />
      <div className="vulpes-split-button__toggle-wrap">
        <button
          className="vulpes-split-button__toggle"
          onClick={() => setOpen(!open)}
          disabled={disabled || loading}
        >
          {label && <span className="vulpes-split-button__toggle-label">{selectedItem?.label ?? 'Select...'}</span>}
          <ChevronDown size={14} />
        </button>
        {open && (
          <div className="vulpes-split-button__menu">
            {items.map((item) => (
              <button
                key={item.value}
                className={`vulpes-split-button__item${item.value === value ? ' vulpes-split-button__item--selected' : ''}`}
                onClick={() => {
                  onChange?.(item.value);
                  setOpen(false);
                }}
              >
                {item.icon && <span className="vulpes-split-button__item-icon">{item.icon}</span>}
                {item.label}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
