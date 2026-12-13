import { useRef, useEffect } from 'react';
import './Checkbox.css';

export interface CheckboxProps {
  checked?: boolean;
  indeterminate?: boolean;
  onChange?: (checked: boolean) => void;
  size?: 'sm' | 'md';
  label?: string;
  className?: string;
}

export function Checkbox({
  checked = false,
  indeterminate = false,
  onChange,
  size = 'md',
  label,
  className = '',
}: CheckboxProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (inputRef.current) {
      inputRef.current.indeterminate = indeterminate;
    }
  }, [indeterminate]);

  return (
    <label
      className={[
        'vulpes-checkbox',
        `vulpes-checkbox--${size}`,
        className,
      ].filter(Boolean).join(' ')}
    >
      <input
        ref={inputRef}
        type="checkbox"
        className="vulpes-checkbox__input"
        checked={checked}
        onChange={(e) => onChange?.(e.target.checked)}
      />
      <span className="vulpes-checkbox__box" />
      {label && <span className="vulpes-checkbox__label">{label}</span>}
    </label>
  );
}
