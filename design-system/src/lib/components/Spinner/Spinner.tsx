import './Spinner.css';

export interface SpinnerProps {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export function Spinner({
  size = 'md',
  className = '',
}: SpinnerProps) {
  return (
    <div
      className={[
        'vulpes-spinner',
        `vulpes-spinner--${size}`,
        className,
      ].filter(Boolean).join(' ')}
      role="status"
      aria-label="Loading"
    />
  );
}
