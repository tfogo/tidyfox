import { type ReactNode, forwardRef, useCallback, useLayoutEffect, useRef, useState } from 'react';
import { ChevronRight } from 'lucide-react';
import { cn } from '../../utils/cn';
import './Breadcrumb.css';

export interface BreadcrumbItem {
  label: string;
  icon?: ReactNode;
  onClick?: () => void;
}

export interface BreadcrumbProps {
  items: BreadcrumbItem[];
}

const PROTECTED_COUNT = 2;
const MIN_ITEM_WIDTH = 30;

interface ItemWidths {
  truncated: number;
  natural: number;
}

export const Breadcrumb = forwardRef<HTMLElement, BreadcrumbProps>(({ items }, ref) => {
  const navRef = useRef<HTMLElement | null>(null);
  const itemRefs = useRef<(HTMLElement | null)[]>([]);
  const [itemWidths, setItemWidths] = useState<(ItemWidths | null)[]>([]);
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const [needsScroll, setNeedsScroll] = useState(false);

  // Merge forwarded ref with internal ref
  const setNavRef = useCallback(
    (el: HTMLElement | null) => {
      navRef.current = el;
      if (typeof ref === 'function') {
        ref(el);
      } else if (ref) {
        (ref as React.MutableRefObject<HTMLElement | null>).current = el;
      }
    },
    [ref],
  );

  const computeWidths = useCallback(() => {
    const nav = navRef.current;
    if (!nav) return;

    const availableWidth = nav.clientWidth;
    const els = itemRefs.current;

    // Temporarily remove max-width inline styles to measure natural widths
    const savedStyles: string[] = [];
    for (const el of els) {
      if (el) {
        savedStyles.push(el.style.maxWidth);
        el.style.maxWidth = '';
      } else {
        savedStyles.push('');
      }
    }

    // Measure natural widths
    const naturalWidths: number[] = [];
    for (const el of els) {
      naturalWidths.push(el ? el.scrollWidth : 0);
    }

    // Restore inline styles
    for (let i = 0; i < els.length; i++) {
      if (els[i]) {
        els[i]!.style.maxWidth = savedStyles[i];
      }
    }

    // Measure separator widths
    const separators = nav.querySelectorAll('.vulpes-breadcrumb__separator');
    let separatorTotal = 0;
    separators.forEach(sep => {
      separatorTotal += (sep as HTMLElement).offsetWidth;
    });

    // Account for gap between items
    const gap = 2; // 0.125rem ≈ 2px
    const totalGaps = (items.length - 1 + separators.length) * gap;

    const totalWidth = naturalWidths.reduce((a, b) => a + b, 0) + separatorTotal + totalGaps;

    // No overflow — all items at full size
    if (totalWidth <= availableWidth) {
      setItemWidths(new Array(items.length).fill(null));
      setNeedsScroll(false);
      return;
    }

    const excess = totalWidth - availableWidth;
    const condensableEnd = Math.max(0, items.length - PROTECTED_COUNT);

    // Collect condensable items with their natural widths
    // Sort by width descending so longer items shrink first/more
    const condensable: { index: number; width: number }[] = [];
    for (let i = 0; i < condensableEnd; i++) {
      condensable.push({ index: i, width: naturalWidths[i] });
    }
    condensable.sort((a, b) => b.width - a.width);

    // Calculate how much each item can give (down to MIN_ITEM_WIDTH)
    const totalShrinkable = condensable.reduce(
      (sum, c) => sum + Math.max(0, c.width - MIN_ITEM_WIDTH),
      0,
    );

    const widths: (ItemWidths | null)[] = new Array(items.length).fill(null);

    if (totalShrinkable <= 0) {
      setItemWidths(widths);
      setNeedsScroll(true);
      return;
    }

    // Distribute excess proportionally based on how much each item can shrink
    const ratio = Math.min(1, excess / totalShrinkable);
    for (const c of condensable) {
      const shrinkable = Math.max(0, c.width - MIN_ITEM_WIDTH);
      const reduction = shrinkable * ratio;
      widths[c.index] = { truncated: c.width - reduction, natural: c.width };
    }

    // If condensing is maxed out and still overflowing, enable scroll
    setNeedsScroll(ratio >= 1);
    setItemWidths(widths);
  }, [items]);

  useLayoutEffect(() => {
    computeWidths();
  }, [computeWidths]);

  // Auto-scroll to the end so the last items are visible
  useLayoutEffect(() => {
    if (needsScroll && navRef.current) {
      navRef.current.scrollLeft = navRef.current.scrollWidth;
    }
  }, [needsScroll, items]);

  useLayoutEffect(() => {
    const nav = navRef.current;
    if (!nav) return;

    const ro = new ResizeObserver(() => {
      computeWidths();
    });
    ro.observe(nav);

    return () => ro.disconnect();
  }, [computeWidths]);

  return (
    <nav className={cn('vulpes-breadcrumb', needsScroll && 'vulpes-breadcrumb--scrollable')} ref={setNavRef}>
      {items.map((item, index) => {
        const isLast = index === items.length - 1;
        const w = itemWidths[index];
        const isCondensable = w !== null && w !== undefined;
        const isHovered = hoveredIndex === index;
        return (
          <span key={index} style={{ display: 'contents' }}>
            <button
              ref={el => { itemRefs.current[index] = el; }}
              className={cn(
                'vulpes-breadcrumb__item',
                isLast && 'vulpes-breadcrumb__item--active',
                isCondensable && 'vulpes-breadcrumb__item--condensable',
                isCondensable && !isHovered && 'vulpes-breadcrumb__item--truncated',
              )}
              style={isCondensable ? { maxWidth: `${isHovered ? w.natural : w.truncated}px` } : undefined}
              onClick={item.onClick}
              disabled={isLast && !item.onClick}
              onMouseEnter={() => setHoveredIndex(index)}
              onMouseLeave={() => setHoveredIndex(null)}
            >
              {item.icon && <span className="vulpes-breadcrumb__item-icon">{item.icon}</span>}
              <span className="vulpes-breadcrumb__item-label">{item.label}</span>
            </button>
            {!isLast && (
              <span className="vulpes-breadcrumb__separator">
                <ChevronRight size={14} />
              </span>
            )}
          </span>
        );
      })}
    </nav>
  );
});
