import { type InputHTMLAttributes } from 'react';
import './Input.css';

export interface InputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'size'> {
  size?: 'sm' | 'md' | 'lg';
  mono?: boolean;
  uppercase?: boolean;
  className?: string;
}

export function Input({
  size = 'md',
  mono = false,
  uppercase = false,
  disabled = false,
  className = '',
  ...props
}: InputProps) {
  return (
    <input
      className={[
        'vulpes-input',
        `vulpes-input--${size}`,
        mono && 'vulpes-input--mono',
        uppercase && 'vulpes-input--uppercase',
        className,
      ].filter(Boolean).join(' ')}
      disabled={disabled}
      {...props}
    />
  );
}
