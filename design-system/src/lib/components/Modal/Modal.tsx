import { type ReactNode, useEffect, useCallback } from 'react';
import './Modal.css';

export interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  actions?: ReactNode;
  className?: string;
}

export function Modal({ open, onClose, title, children, actions, className = '' }: ModalProps) {
  const handleKeyDown = useCallback((e: KeyboardEvent) => {
    if (e.key === 'Escape') {
      onClose();
    }
  }, [onClose]);

  useEffect(() => {
    if (open) {
      document.addEventListener('keydown', handleKeyDown);
      return () => document.removeEventListener('keydown', handleKeyDown);
    }
  }, [open, handleKeyDown]);

  if (!open) return null;

  return (
    <div className="vulpes-modal-overlay" onClick={onClose}>
      <div className={['vulpes-modal', className].filter(Boolean).join(' ')} onClick={(e) => e.stopPropagation()}>
        <div className="vulpes-modal__title">{title}</div>
        <div className="vulpes-modal__body">{children}</div>
        {actions && <div className="vulpes-modal__actions">{actions}</div>}
      </div>
    </div>
  );
}
