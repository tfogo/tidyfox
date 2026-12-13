import { type ReactNode, useState, useEffect, useRef } from 'react';
import { ChevronDown } from 'lucide-react';
import './Dropdown.css';

export interface DropdownItem {
  label: string;
  value: string;
  icon?: ReactNode;
}

export interface DropdownProps {
  trigger?: ReactNode;
  items: DropdownItem[];
  value?: string;
  onChange?: (value: string) => void;
}

export function Dropdown({ trigger, items, value, onChange }: DropdownProps) {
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
    <div className={`vulpes-dropdown${open ? ' vulpes-dropdown--open' : ''}`} ref={ref}>
      {trigger ? (
        <div onClick={() => setOpen(!open)}>{trigger}</div>
      ) : (
        <button className="vulpes-dropdown__trigger" onClick={() => setOpen(!open)}>
          <span className="vulpes-dropdown__trigger-label">
            {selectedItem?.label ?? 'Select...'}
          </span>
          <span className="vulpes-dropdown__trigger-icon">
            <ChevronDown size={16} />
          </span>
        </button>
      )}
      {open && (
        <div className="vulpes-dropdown__menu">
          {items.map((item) => (
            <button
              key={item.value}
              className={`vulpes-dropdown__item${item.value === value ? ' vulpes-dropdown__item--selected' : ''}`}
              onClick={() => {
                onChange?.(item.value);
                setOpen(false);
              }}
            >
              {item.icon && <span className="vulpes-dropdown__item-icon">{item.icon}</span>}
              {item.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
