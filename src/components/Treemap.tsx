/**
 * Canvas-based Treemap Component
 *
 * Renders a squarified treemap on a single <canvas> element.
 * Drawing 2000 filled rectangles on canvas takes <5ms vs ~8s for 2000 DOM divs.
 * Supports drill-down navigation, hover tooltips, selected/marked cell highlights.
 */

import { useState, useEffect, useMemo, useRef, useCallback } from "react";
import { type TreemapNode, CATEGORY_COLORS } from "../types";
import { truncateForTooltip } from "../utils";
import { Spinner } from "@vulpes/index";
import {
  computeRecursiveTreemapLayout,
  findNodeByPath,
  type RecursiveLayoutRect,
} from "../lib/treemapLayout";

// ---------------------------------------------------------------------------
// Module-level LRU layout cache — makes back/forward navigation instant.
// ---------------------------------------------------------------------------
const layoutCache = new Map<string, RecursiveLayoutRect[]>();
const MAX_CACHE_SIZE = 20;
let cachedRootRef: TreemapNode | null = null;

function getCachedLayout(key: string): RecursiveLayoutRect[] | undefined {
  return layoutCache.get(key);
}

function setCachedLayout(key: string, rects: RecursiveLayoutRect[]): void {
  if (layoutCache.size >= MAX_CACHE_SIZE) {
    const firstKey = layoutCache.keys().next().value;
    if (firstKey !== undefined) layoutCache.delete(firstKey);
  }
  layoutCache.set(key, rects);
}

// ---------------------------------------------------------------------------
// Color utilities — parse hex once at module load, reuse for every frame.
// ---------------------------------------------------------------------------
interface RGB {
  r: number;
  g: number;
  b: number;
}

function hexToRgb(hex: string): RGB {
  const n = parseInt(hex.slice(1), 16);
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}

const PARSED_COLORS: Record<string, RGB> = {};
for (const [key, hex] of Object.entries(CATEGORY_COLORS)) {
  PARSED_COLORS[key] = hexToRgb(hex);
}
const FALLBACK_COLOR = PARSED_COLORS.other;

function getColor(category: string): RGB {
  return PARSED_COLORS[category] ?? FALLBACK_COLOR;
}

// ---------------------------------------------------------------------------
// Marked-path check
// ---------------------------------------------------------------------------
function isNodeMarked(path: string, markedSet?: Set<string>): boolean {
  if (!markedSet || markedSet.size === 0) return false;
  let p = path;
  while (p) {
    if (markedSet.has(p)) return true;
    const idx = p.lastIndexOf("/");
    if (idx <= 0) break;
    p = p.substring(0, idx);
  }
  return false;
}

// ---------------------------------------------------------------------------
// hitTest — find the rect under the cursor (reverse scan, deepest first)
// ---------------------------------------------------------------------------
function hitTest(
  rects: RecursiveLayoutRect[],
  x: number,
  y: number
): { rect: RecursiveLayoutRect; index: number } | null {
  // Reverse scan: leaf/deep cells come last in depth-first order
  for (let i = rects.length - 1; i >= 0; i--) {
    const r = rects[i];
    if (x >= r.x && x < r.x + r.width && y >= r.y && y < r.y + r.height) {
      return { rect: r, index: i };
    }
  }
  return null;
}

// ---------------------------------------------------------------------------
// drawTreemap — paint all cells to canvas in a single pass
// ---------------------------------------------------------------------------
function drawTreemap(
  ctx: CanvasRenderingContext2D,
  rects: RecursiveLayoutRect[],
  hoveredIndex: number,
  selectedPath: string | undefined,
  markedSet: Set<string> | undefined,
  labelInset: number = 2
): void {
  for (let i = 0; i < rects.length; i++) {
    const r = rects[i];
    const { x, y, width: w, height: h } = r;
    if (w < 1 || h < 1) continue;

    const rgb = getColor(r.node.category);
    const isHovered = i === hoveredIndex;
    const isSelected = selectedPath != null && r.node.path === selectedPath;
    const isMarked = isNodeMarked(r.node.path, markedSet);

    // --- Fill ---
    let fillR = rgb.r, fillG = rgb.g, fillB = rgb.b;
    let alpha = r.isLeaf ? 1.0 : 0.4;

    if (isMarked) {
      // Tint red
      fillR = Math.min(255, Math.round(fillR * 0.3 + 200 * 0.7));
      fillG = Math.round(fillG * 0.25);
      fillB = Math.round(fillB * 0.25);
      alpha = r.isLeaf ? 0.85 : 0.4;
    }

    if (isHovered) {
      fillR = Math.min(255, Math.round(fillR * 1.25));
      fillG = Math.min(255, Math.round(fillG * 1.25));
      fillB = Math.min(255, Math.round(fillB * 1.25));
    }

    ctx.fillStyle = `rgba(${fillR},${fillG},${fillB},${alpha})`;
    ctx.fillRect(x, y, w, h);

    // --- Cushion gradient (leaf cells > 20px only) ---
    if (r.isLeaf && w > 20 && h > 20) {
      const grad = ctx.createLinearGradient(x, y, x + w, y + h);
      grad.addColorStop(0, "rgba(255,255,255,0.18)");
      grad.addColorStop(0.4, "rgba(255,255,255,0.04)");
      grad.addColorStop(0.55, "transparent");
      grad.addColorStop(0.85, "rgba(0,0,0,0.12)");
      grad.addColorStop(1, "rgba(0,0,0,0.22)");
      ctx.fillStyle = grad;
      ctx.fillRect(x, y, w, h);
    }

    // --- Diagonal stripes for marked cells ---
    if (isMarked && w > 4 && h > 4) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(x, y, w, h);
      ctx.clip();
      ctx.strokeStyle = "rgba(0,0,0,0.2)";
      ctx.lineWidth = 1;
      const step = 8;
      const maxDist = w + h;
      for (let d = step; d < maxDist; d += step) {
        ctx.beginPath();
        ctx.moveTo(x + d, y);
        ctx.lineTo(x, y + d);
        ctx.stroke();
      }
      ctx.restore();
    }

    // --- Border ---
    ctx.save();
    if (isSelected) {
      ctx.lineWidth = 2;
      ctx.strokeStyle = "rgba(255,255,255,0.8)";
      ctx.shadowColor = "rgba(255,255,255,0.25)";
      ctx.shadowBlur = 12;
    } else if (isMarked) {
      ctx.lineWidth = 2;
      ctx.strokeStyle = "rgba(239,68,68,0.7)";
      ctx.shadowColor = "rgba(239,68,68,0.3)";
      ctx.shadowBlur = 10;
    } else if (isHovered) {
      ctx.lineWidth = 1;
      ctx.strokeStyle = "rgba(255,255,255,0.3)";
      ctx.shadowBlur = 0;
    } else {
      ctx.lineWidth = 1;
      ctx.strokeStyle = "rgba(255,255,255,0.08)";
      ctx.shadowBlur = 0;
    }
    ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
    ctx.restore();

    // --- Labels ---
    const showLabel = r.isLeaf
      ? w >= 40 && h >= 18
      : r.hasLabel;

    if (showLabel) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(x + 2, y, w - 4, h);
      ctx.clip();

      ctx.font = "500 10px -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
      ctx.fillStyle = "rgba(255,255,255,0.95)";
      ctx.shadowColor = "rgba(0,0,0,0.6)";
      ctx.shadowBlur = 3;
      ctx.shadowOffsetY = 1;
      ctx.textBaseline = r.isLeaf ? "bottom" : "top";
      const textX = x + 5;
      const textY = r.isLeaf ? y + h - labelInset : y + labelInset;
      const maxTextWidth = w - 10;
      let label = r.node.name;
      if (ctx.measureText(label).width > maxTextWidth) {
        while (label.length > 1 && ctx.measureText(label + "\u2026").width > maxTextWidth) {
          label = label.slice(0, -1);
        }
        label += "\u2026";
      }
      ctx.fillText(label, textX, textY);

      ctx.restore();
    }
  }
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------
interface TreemapProps {
  root: TreemapNode;
  selectedPath: string;
  selectedNode?: TreemapNode | null;
  onNodeClick: (node: TreemapNode) => void;
  onNodeHover: (node: TreemapNode) => void;
  onNodeUnhover: () => void;
  markedForDeletion?: Set<string>;
}

export function Treemap({
  root,
  selectedPath,
  selectedNode,
  onNodeClick,
  onNodeHover,
  onNodeUnhover,
  markedForDeletion,
}: TreemapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const tooltipRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });

  // Tooltip state (the only React state that causes re-render on hover)
  const [tooltip, setTooltip] = useState<{
    node: TreemapNode;
    x: number;
    y: number;
  } | null>(null);

  // Refs for imperative canvas redraw (no React re-render needed)
  const hoveredIndexRef = useRef(-1);
  const layoutRectsRef = useRef<RecursiveLayoutRect[]>([]);
  const prevPathRef = useRef(selectedPath);

  // ResizeObserver for container sizing
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const observer = new ResizeObserver((entries) => {
      const { width, height } = entries[0].contentRect;
      setSize({ width, height });
    });
    observer.observe(container);
    return () => observer.disconnect();
  }, []);

  // Clear layout cache when root changes (new scan)
  useEffect(() => {
    if (cachedRootRef !== root) {
      layoutCache.clear();
      cachedRootRef = root;
    }
  }, [root]);

  // Find the visible subtree based on selectedPath
  const visibleRoot = useMemo(() => {
    if (!selectedPath) return root;
    return findNodeByPath(root, selectedPath) || root;
  }, [root, selectedPath]);

  // Compute layout (with cache + rounded dimensions)
  const layoutRects = useMemo(() => {
    if (!visibleRoot.children || size.width === 0 || size.height === 0)
      return [];

    const w = Math.round(size.width);
    const h = Math.round(size.height);
    const cacheKey = `${visibleRoot.path}|${w}|${h}`;
    const cached = getCachedLayout(cacheKey);
    if (cached) return cached;

    const rects = computeRecursiveTreemapLayout(
      visibleRoot.children,
      { x: 0, y: 0, width: w, height: h }
    );
    setCachedLayout(cacheKey, rects);
    return rects;
  }, [visibleRoot, size.width, size.height]);

  // Keep ref in sync for imperative draw calls
  layoutRectsRef.current = layoutRects;

  // Imperative redraw — called on hover changes without triggering React re-render
  const redraw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const w = Math.round(size.width);
    const h = Math.round(size.height);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    let labelInset = 2;
    const container = containerRef.current;
    if (container) {
      const raw = getComputedStyle(container).getPropertyValue("--treemap-label-inset");
      if (raw) labelInset = parseInt(raw, 10) || 2;
    }

    drawTreemap(
      ctx,
      layoutRectsRef.current,
      hoveredIndexRef.current,
      selectedNode?.path,
      markedForDeletion,
      labelInset
    );
  }, [size.width, size.height, selectedNode?.path, markedForDeletion]);

  // Set up canvas dimensions (high DPI) and draw whenever layout/size/selection changes
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const dpr = window.devicePixelRatio || 1;
    const w = Math.round(size.width);
    const h = Math.round(size.height);
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;

    redraw();
  }, [layoutRects, size.width, size.height, redraw]);

  // Enter animation: CSS opacity fade on path change
  useEffect(() => {
    if (prevPathRef.current !== selectedPath) {
      const canvas = canvasRef.current;
      if (canvas) {
        canvas.style.opacity = "0";
        requestAnimationFrame(() => {
          canvas.style.transition = "opacity 150ms ease-out";
          canvas.style.opacity = "1";
          // Clean up transition after animation completes
          const cleanup = () => {
            canvas.style.transition = "";
            canvas.removeEventListener("transitionend", cleanup);
          };
          canvas.addEventListener("transitionend", cleanup);
        });
      }
      prevPathRef.current = selectedPath;
    }
  }, [selectedPath]);

  // --- Event handlers (all on the canvas) ---

  const getCanvasPoint = useCallback(
    (e: React.MouseEvent): { cx: number; cy: number } | null => {
      const canvas = canvasRef.current;
      if (!canvas) return null;
      const bounds = canvas.getBoundingClientRect();
      return {
        cx: e.clientX - bounds.left,
        cy: e.clientY - bounds.top,
      };
    },
    []
  );

  const handleClick = useCallback(
    (e: React.MouseEvent) => {
      const pt = getCanvasPoint(e);
      if (!pt) return;
      const hit = hitTest(layoutRects, pt.cx, pt.cy);
      if (hit) {
        onNodeClick(hit.rect.node);
      }
    },
    [layoutRects, onNodeClick, getCanvasPoint]
  );

  const handleMouseMove = useCallback(
    (e: React.MouseEvent) => {
      const pt = getCanvasPoint(e);
      if (!pt) return;

      const hit = hitTest(layoutRects, pt.cx, pt.cy);

      if (!hit) {
        if (hoveredIndexRef.current !== -1) {
          hoveredIndexRef.current = -1;
          redraw();
          setTooltip(null);
          onNodeUnhover();
        }
        return;
      }

      // Update hover highlight imperatively (no React state)
      if (hoveredIndexRef.current !== hit.index) {
        hoveredIndexRef.current = hit.index;
        redraw();
        onNodeHover(hit.rect.node);
      }

      // Position tooltip (React state — updates only the tooltip DOM element)
      const containerBounds = containerRef.current?.getBoundingClientRect();
      if (containerBounds) {
        let tx = e.clientX - containerBounds.left + 12;
        let ty = e.clientY - containerBounds.top + 12;

        const tt = tooltipRef.current;
        if (tt) {
          const tw = tt.offsetWidth;
          const th = tt.offsetHeight;
          if (tx + tw > containerBounds.width) {
            tx = e.clientX - containerBounds.left - tw - 12;
          }
          if (tx < 0) {
            tx = 0;
          }
          if (ty + th > containerBounds.height) {
            ty = e.clientY - containerBounds.top - th - 12;
          }
          if (ty < 0) {
            ty = 0;
          }
        }

        setTooltip({ node: hit.rect.node, x: tx, y: ty });
      }
    },
    [layoutRects, onNodeHover, onNodeUnhover, redraw, getCanvasPoint]
  );

  const handleMouseLeave = useCallback(() => {
    if (hoveredIndexRef.current !== -1) {
      hoveredIndexRef.current = -1;
      redraw();
    }
    setTooltip(null);
    onNodeUnhover();
  }, [onNodeUnhover, redraw]);

  return (
    <div
      ref={containerRef}
      className="treemap-container"
      onClick={handleClick}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
    >
      <canvas
        ref={canvasRef}
        style={{ display: "block", cursor: "pointer" }}
      />

      {/* Spinner for depth-truncated directories being lazy-loaded */}
      {visibleRoot.is_dir && !visibleRoot.children && (
        <div style={{
          position: "absolute",
          inset: 0,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}>
          <Spinner />
        </div>
      )}

      {/* Tooltip */}
      {tooltip && (
        <div
          ref={tooltipRef}
          className="treemap-tooltip"
          style={{
            left: tooltip.x,
            top: tooltip.y,
          }}
        >
          <div className="treemap-tooltip-name">{tooltip.node.name}</div>
          <div className="treemap-tooltip-size">
            {tooltip.node.size_formatted}
          </div>
          <div className="treemap-tooltip-path">
            {truncateForTooltip(tooltip.node.path)}
          </div>
        </div>
      )}
    </div>
  );
}

export default Treemap;
