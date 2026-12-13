import './Select.css';

export interface SelectOption {
  label: string;
  value: string;
}

export interface SelectProps {
  options: SelectOption[];
  value?: string;
  onChange?: (value: string) => void;
  className?: string;
}

export function Select({
  options,
  value,
  onChange,
  className = '',
}: SelectProps) {
  return (
    <select
      className={['vulpes-select', className].filter(Boolean).join(' ')}
      value={value}
      onChange={(e) => onChange?.(e.target.value)}
    >
      {options.map((opt) => (
        <option key={opt.value} value={opt.value}>
          {opt.label}
        </option>
      ))}
    </select>
  );
}
