import { type ReactNode } from 'react';
import './Code.css';

export interface CodeProps extends React.HTMLAttributes<HTMLElement> {
  block?: boolean;
  truncate?: boolean;
  children?: ReactNode;
  className?: string;
}

export function Code({
  block = false,
  truncate = false,
  children,
  className = '',
  ...rest
}: CodeProps) {
  return (
    <code
      className={[
        'vulpes-code',
        block && 'vulpes-code--block',
        truncate && 'vulpes-code--truncate',
        className,
      ].filter(Boolean).join(' ')}
      {...rest}
    >
      {children}
    </code>
  );
}
