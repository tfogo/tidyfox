import { cn } from "../../utils/cn";
import "./TidyFoxLogo.css";

interface TidyFoxLogoProps {
  className?: string;
  size?: number;
}

export function TidyFoxLogo({ className, size }: TidyFoxLogoProps) {
  return (
    <svg
      className={cn('vulpes-tidyfox-logo', className)}
      width={size}
      height={size}
      viewBox="0 0 800 787"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-label="TidyFox"
    >
      <path
        d="M0 292.015V480.015C0 487.569 3.55666 494.682 9.6 499.215L385.6 781.215C394.133 787.615 405.867 787.615 414.4 781.215L790.4 499.215C796.443 494.682 800 487.569 800 480.015V292.015V8.01453C800 1.42216 792.474 -2.34089 787.2 1.61453L414.4 281.215C405.867 287.615 394.133 287.615 385.6 281.215L12.8 1.61453C7.52611 -2.34089 0 1.42217 0 8.01453V292.015Z"
        fill="currentColor"
      />
    </svg>
  );
}

interface TidyFoxLogoWithTextProps {
  className?: string;
  logoSize?: number;
}

export function TidyFoxLogoVertical({ className, logoSize = 36 }: TidyFoxLogoWithTextProps) {
  const textSize = Math.round(logoSize * 0.67);
  return (
    <div className={cn('vulpes-tidyfox-logo-vertical', className)}>
      <TidyFoxLogo size={logoSize} />
      <span className="vulpes-tidyfox-logo-text" style={{ fontSize: textSize }}>TidyFox</span>
    </div>
  );
}

export function TidyFoxLogoHorizontal({ className, logoSize = 36 }: TidyFoxLogoWithTextProps) {
  const textSize = Math.round(logoSize * 0.85);
  const iconSize = Math.round(textSize * 1.15);
  const gap = Math.round(logoSize * 0.3);
  return (
    <div className={cn('vulpes-tidyfox-logo-horizontal', className)} style={{ gap }}>
      <TidyFoxLogo size={iconSize} />
      <span className="vulpes-tidyfox-logo-text" style={{ fontSize: textSize }}>TidyFox</span>
    </div>
  );
}
