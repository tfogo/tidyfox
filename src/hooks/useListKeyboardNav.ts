import { useState, useEffect, useRef, useCallback } from "react";

interface UseListKeyboardNavOptions {
  itemCount: number;
  initialIndex?: number | null;
  capturePageKeys?: boolean;
  onSelect: (index: number) => void;
  onActivate?: (index: number) => void;
  onFocusChange?: (index: number) => void;
  onSelectAll?: () => void;
  onDeselectAll?: () => void;
  onDrillIn?: (index: number) => void;
  onDrillOut?: () => void;
}

export function useListKeyboardNav({
  itemCount,
  initialIndex,
  capturePageKeys,
  onSelect,
  onActivate,
  onFocusChange,
  onSelectAll,
  onDeselectAll,
  onDrillIn,
  onDrillOut,
}: UseListKeyboardNavOptions) {
  const [focusedIndex, setFocusedIndex] = useState<number | null>(initialIndex ?? null);
  const containerRef = useRef<HTMLDivElement>(null);
  const rowRefs = useRef<Map<number, HTMLElement>>(new Map());

  // Clamp focusedIndex when itemCount changes
  useEffect(() => {
    if (focusedIndex !== null && itemCount > 0) {
      if (focusedIndex >= itemCount) {
        setFocusedIndex(itemCount - 1);
      }
    } else if (itemCount === 0) {
      setFocusedIndex(null);
    }
  }, [itemCount]);

  // Scroll focused row into view
  useEffect(() => {
    if (focusedIndex !== null) {
      const row = rowRefs.current.get(focusedIndex);
      // In the website's embedded previews this would scroll the whole page on load
      if (row?.closest(".app-preview-embed")) return;
      row?.scrollIntoView?.({ block: "nearest" });
    }
  }, [focusedIndex]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (itemCount === 0) return;

      switch (e.key) {
        case "ArrowDown": {
          e.preventDefault();
          const nextDown = focusedIndex === null ? 0 : Math.min(focusedIndex + 1, itemCount - 1);
          setFocusedIndex(nextDown);
          onFocusChange?.(nextDown);
          break;
        }
        case "ArrowUp": {
          e.preventDefault();
          const nextUp = focusedIndex === null ? 0 : Math.max(focusedIndex - 1, 0);
          setFocusedIndex(nextUp);
          onFocusChange?.(nextUp);
          break;
        }
        case " ": {
          e.preventDefault();
          if (focusedIndex !== null) onSelect(focusedIndex);
          break;
        }
        case "Enter": {
          e.preventDefault();
          if (focusedIndex !== null) {
            (onActivate ?? onSelect)(focusedIndex);
          }
          break;
        }
        case "Home": {
          e.preventDefault();
          setFocusedIndex(0);
          onFocusChange?.(0);
          break;
        }
        case "End": {
          e.preventDefault();
          setFocusedIndex(itemCount - 1);
          onFocusChange?.(itemCount - 1);
          break;
        }
        case "ArrowRight": {
          if (onDrillIn && focusedIndex !== null) {
            e.preventDefault();
            setFocusedIndex(null);
            onDrillIn(focusedIndex);
          }
          break;
        }
        case "ArrowLeft": {
          if (onDrillOut) {
            e.preventDefault();
            setFocusedIndex(null);
            onDrillOut();
          }
          break;
        }
        case "a": {
          if (e.metaKey && onSelectAll) {
            e.preventDefault();
            onSelectAll();
          }
          break;
        }
        case "Escape": {
          if (onDeselectAll) {
            e.preventDefault();
            onDeselectAll();
          }
          break;
        }
      }
    },
    [itemCount, focusedIndex, onSelect, onActivate, onFocusChange, onSelectAll, onDeselectAll, onDrillIn, onDrillOut]
  );

  const handleFocus = useCallback(() => {
    if (focusedIndex === null && itemCount > 0) {
      const startIndex = initialIndex ?? 0;
      setFocusedIndex(startIndex);
      onFocusChange?.(startIndex);
    }
  }, [focusedIndex, itemCount, initialIndex, onFocusChange]);

  // Capture arrow keys at the page level to focus the container
  useEffect(() => {
    if (!capturePageKeys || itemCount === 0) return;

    // Don't capture page-level keys when embedded in the website preview
    if (containerRef.current?.closest('.app-preview-embed')) return;

    const onDocKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;

      const container = containerRef.current;
      if (!container) return;

      // Skip if focus is already inside this container or another interactive element
      if (container.contains(document.activeElement)) return;
      const tag = (document.activeElement as HTMLElement)?.tagName;
      if (tag === "INPUT" || tag === "SELECT" || tag === "TEXTAREA") return;

      e.preventDefault();
      container.focus();
      // Re-dispatch so the container's onKeyDown handles this arrow press
      container.dispatchEvent(new KeyboardEvent("keydown", { key: e.key, bubbles: true }));
    };

    document.addEventListener("keydown", onDocKeyDown);
    return () => document.removeEventListener("keydown", onDocKeyDown);
  }, [capturePageKeys, itemCount]);

  const containerProps = {
    ref: containerRef,
    tabIndex: 0,
    onKeyDown: handleKeyDown,
    onFocus: handleFocus,
  };

  const getRowProps = (index: number) => ({
    className: focusedIndex === index ? "focused" : "",
    ref: (el: HTMLElement | null) => {
      if (el) {
        rowRefs.current.set(index, el);
      } else {
        rowRefs.current.delete(index);
      }
    },
    onClick: () => setFocusedIndex(index),
  });

  return { focusedIndex, setFocusedIndex, containerProps, getRowProps };
}
