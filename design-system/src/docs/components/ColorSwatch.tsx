import { useRef, useEffect, useState } from 'react';
import './ColorSwatch.css';

export interface ColorSwatchProps {
  name?: string;
  value?: string;
  token?: string;
  description?: string;
  textColor?: string;
}

export function ColorSwatch({ name, value, token, description, textColor }: ColorSwatchProps) {
  const displayName = name ?? token ?? '';
  const displayDescription = value ?? description ?? '';
  const sampleRef = useRef<HTMLDivElement>(null);
  const [computedValue, setComputedValue] = useState('');

  useEffect(() => {
    if (!sampleRef.current) return;
    const raw = getComputedStyle(document.documentElement).getPropertyValue(displayName).trim();
    setComputedValue(raw);
  }, [displayName]);

  return (
    <div className="color-swatch">
      <div
        ref={sampleRef}
        className="color-swatch__sample"
        style={{ background: `var(${displayName})`, color: textColor }}
      />
      <div className="color-swatch__name">{displayName}</div>
      <div className="color-swatch__value">{computedValue}</div>
      {displayDescription && (
        <div className="color-swatch__description">{displayDescription}</div>
      )}
    </div>
  );
}
