import { type ReactNode } from 'react';
import './FileRow.css';

export interface FileRowProps {
  checkbox?: boolean;
  checked?: boolean;
  onCheck?: (checked: boolean) => void;
  icon?: ReactNode;
  name: string;
  path?: string;
  size?: string;
  meta?: string;
  selected?: boolean;
  onClick?: () => void;
  actions?: ReactNode;
  className?: string;
}

export function FileRow({
  checkbox = true,
  checked = false,
  onCheck,
  icon,
  name,
  path,
  size,
  meta,
  selected = false,
  onClick,
  actions,
  className = '',
}: FileRowProps) {
  return (
    <div
      className={[
        'vulpes-file-row',
        selected && 'vulpes-file-row--selected',
        className,
      ].filter(Boolean).join(' ')}
      onClick={onClick}
    >
      {checkbox && (
        <input
          type="checkbox"
          className="vulpes-file-row__checkbox"
          checked={checked}
          onChange={(e) => {
            e.stopPropagation();
            onCheck?.(e.target.checked);
          }}
          onClick={(e) => e.stopPropagation()}
        />
      )}
      {icon && <span className="vulpes-file-row__icon">{icon}</span>}
      <div className="vulpes-file-row__info">
        <span className="vulpes-file-row__name">{name}</span>
        {path && <span className="vulpes-file-row__path">{path}</span>}
      </div>
      {meta && <span className="vulpes-file-row__meta">{meta}</span>}
      {size && <span className="vulpes-file-row__size">{size}</span>}
      {actions && <span className="vulpes-file-row__actions">{actions}</span>}
    </div>
  );
}
