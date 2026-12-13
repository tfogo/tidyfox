import './ProgressBar.css';

export interface ProgressBarProps {
  value?: number;
  indeterminate?: boolean;
  color?: string;
  size?: 'sm' | 'md' | 'lg';
}

export function ProgressBar({
  value = 0,
  indeterminate = false,
  color = 'var(--accent)',
  size = 'md',
}: ProgressBarProps) {
  const clampedValue = Math.min(100, Math.max(0, value));

  return (
    <div className={`vulpes-progress-bar vulpes-progress-bar--${size}`}>
      <div
        className={`vulpes-progress-bar__fill${indeterminate ? ' vulpes-progress-bar__fill--indeterminate' : ''}`}
        style={{
          width: indeterminate ? undefined : `${clampedValue}%`,
          background: color,
        }}
      />
    </div>
  );
}
