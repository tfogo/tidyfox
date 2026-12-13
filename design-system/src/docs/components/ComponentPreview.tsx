import type { ReactNode } from 'react';
import { cn } from '@vulpes/utils/cn';
import './ComponentPreview.css';

interface ComponentPreviewProps {
  children: ReactNode;
  title?: string;
  className?: string;
}

export function ComponentPreview({ children, title, className }: ComponentPreviewProps) {
  return (
    <div className={cn('component-preview', className)}>
      {title && <div className="component-preview__title">{title}</div>}
      <div className="component-preview__body">
        {children}
      </div>
    </div>
  );
}
