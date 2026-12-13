import { useRef, useState, useCallback } from "react";

interface ScrollTextProps extends React.HTMLAttributes<HTMLSpanElement> {
  children: React.ReactNode;
}

export function ScrollText({ children, className = "", style: styleProp, onMouseEnter: onMouseEnterProp, onMouseLeave: onMouseLeaveProp, ...rest }: ScrollTextProps) {
  const outerRef = useRef<HTMLSpanElement>(null);
  const [overflow, setOverflow] = useState(0);

  const onMouseEnter = useCallback((e: React.MouseEvent<HTMLSpanElement>) => {
    const el = outerRef.current;
    if (el) {
      const diff = el.scrollWidth - el.clientWidth;
      setOverflow(diff > 2 ? diff : 0);
    }
    onMouseEnterProp?.(e);
  }, [onMouseEnterProp]);

  const onMouseLeave = useCallback((e: React.MouseEvent<HTMLSpanElement>) => {
    setOverflow(0);
    onMouseLeaveProp?.(e);
  }, [onMouseLeaveProp]);

  const innerStyle: React.CSSProperties | undefined = overflow > 0
    ? {
        display: "inline-block",
        animationName: "scroll-text",
        animationDelay: "0.5s",
        animationDuration: `${Math.max(2, overflow / 30)}s`,
        animationTimingFunction: "linear",
        animationIterationCount: "infinite",
        ["--scroll-distance" as string]: `-${overflow}px`,
      }
    : undefined;

  const outerStyle: React.CSSProperties | undefined = overflow > 0
    ? { ...styleProp, maskImage: "none", WebkitMaskImage: "none" }
    : styleProp;

  return (
    <span
      ref={outerRef}
      className={className}
      style={outerStyle}
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
      {...rest}
    >
      <span style={innerStyle}>{children}</span>
    </span>
  );
}
