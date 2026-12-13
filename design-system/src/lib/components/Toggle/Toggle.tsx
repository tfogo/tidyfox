import './Toggle.css';

export interface ToggleProps {
  checked?: boolean;
  onChange?: (checked: boolean) => void;
  disabled?: boolean;
  label?: string;
  className?: string;
}

export function Toggle({
  checked = false,
  onChange,
  disabled = false,
  label,
  className = '',
}: ToggleProps) {
  return (
    <label
      className={[
        'vulpes-toggle',
        disabled && 'vulpes-toggle--disabled',
        className,
      ].filter(Boolean).join(' ')}
    >
      <input
        type="checkbox"
        className="vulpes-toggle__input"
        checked={checked}
        disabled={disabled}
        onChange={(e) => onChange?.(e.target.checked)}
      />
      <span className="vulpes-toggle__slider" />
      {label && <span className="vulpes-toggle__label">{label}</span>}
    </label>
  );
}
