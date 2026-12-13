/**
 * Squarified Treemap Layout Algorithm
 *
 * Pure function implementation based on Bruls, Huizing, van Wijk (2000).
 * Takes a list of TreemapNode children and a bounding rectangle,
 * returns positioned rectangles sized proportionally to node sizes.
 */

import type { TreemapNode } from "../types";

export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface LayoutRect {
  node: TreemapNode;
  x: number;
  y: number;
  width: number;
  height: number;
}

interface NormalizedItem {
  node: TreemapNode;
  area: number; // normalized area in pixels²
}

const CELL_PADDING = 2;

/**
 * Compute the worst aspect ratio from tracked stats (avoids allocating candidate arrays).
 * Items are sorted descending by area, so worst ratio is at max (first) or min (last) item.
 */
function worstRatioFromStats(maxArea: number, minArea: number, sumArea: number, w: number): number {
  if (sumArea === 0 || w === 0) return Infinity;
  const w2 = w * w;
  const s2 = sumArea * sumArea;
  return Math.max(
    Math.max((w2 * maxArea) / s2, s2 / (w2 * maxArea)),
    Math.max((w2 * minArea) / s2, s2 / (w2 * minArea))
  );
}

/**
 * Lay out a finalized row of items within the remaining rectangle.
 * Returns the positioned rects and the remaining rectangle after this row.
 */
function layoutRow(
  row: NormalizedItem[],
  remaining: Rect
): { rects: LayoutRect[]; newRemaining: Rect } {
  const rects: LayoutRect[] = [];
  let rowArea = 0;
  for (let i = 0; i < row.length; i++) {
    rowArea += row[i].area;
  }

  if (rowArea === 0 || remaining.width === 0 || remaining.height === 0) {
    return { rects, newRemaining: remaining };
  }

  const horizontal = remaining.width >= remaining.height;

  if (horizontal) {
    // Vertical strip on the left; items stack top-to-bottom
    const stripWidth = rowArea / remaining.height;
    let y = remaining.y;

    for (let i = 0; i < row.length; i++) {
      const itemHeight =
        i === row.length - 1
          ? remaining.y + remaining.height - y // clamp last item to fill edge
          : row[i].area / stripWidth;

      rects.push({
        node: row[i].node,
        x: remaining.x,
        y,
        width: stripWidth,
        height: itemHeight,
      });
      y += itemHeight;
    }

    return {
      rects,
      newRemaining: {
        x: remaining.x + stripWidth,
        y: remaining.y,
        width: remaining.width - stripWidth,
        height: remaining.height,
      },
    };
  } else {
    // Horizontal strip on top; items arranged left-to-right
    const stripHeight = rowArea / remaining.width;
    let x = remaining.x;

    for (let i = 0; i < row.length; i++) {
      const itemWidth =
        i === row.length - 1
          ? remaining.x + remaining.width - x // clamp last item to fill edge
          : row[i].area / stripHeight;

      rects.push({
        node: row[i].node,
        x,
        y: remaining.y,
        width: itemWidth,
        height: stripHeight,
      });
      x += itemWidth;
    }

    return {
      rects,
      newRemaining: {
        x: remaining.x,
        y: remaining.y + stripHeight,
        width: remaining.width,
        height: remaining.height - stripHeight,
      },
    };
  }
}

export interface RecursiveLayoutRect {
  node: TreemapNode;
  x: number;
  y: number;
  width: number;
  height: number;
  depth: number;   // 0 = direct children of visible root, 1 = grandchildren, etc.
  isLeaf: boolean; // true if file, or directory too small/no children to subdivide
  hasLabel: boolean; // true if layout reserved header space for a directory label
}

const DEFAULT_NEST_PADDING = 2;
const MIN_RECURSIVE_CELL = 6;
const MAX_RECTS = 5000;

const DIR_LABEL_HEIGHT = 18;     // px reserved for folder name at top
const MIN_DIR_LABEL_WIDTH = 40;  // min directory width to show label
const MIN_DIR_LABEL_HEIGHT = 36; // min directory height to show label (18 label + 18 children)

/**
 * Internal helper — squarify + apply padding + filter sub-pixel rects.
 */
function squarifyNodes(
  nodes: TreemapNode[],
  bounds: Rect,
  cellPadding: number
): LayoutRect[] {
  // Filter out zero-size items and sort descending by size
  const validNodes = nodes.filter((n) => n.size > 0);
  if (validNodes.length === 0) return [];

  validNodes.sort((a, b) => b.size - a.size);

  // Compute total size and area
  let totalSize = 0;
  for (let i = 0; i < validNodes.length; i++) {
    totalSize += validNodes[i].size;
  }

  const totalArea = bounds.width * bounds.height;

  // Normalize items: convert size to pixel area
  const items: NormalizedItem[] = validNodes.map((node) => ({
    node,
    area: (node.size / totalSize) * totalArea,
  }));

  // Squarify algorithm (iterative)
  const allRects: LayoutRect[] = [];
  let remaining: Rect = { ...bounds };
  let i = 0;

  while (i < items.length) {
    const w = Math.min(remaining.width, remaining.height);
    if (w <= 0) break;

    // Start a new row with the current item, tracking stats to avoid array copies
    const row: NormalizedItem[] = [items[i]];
    let rowSum = items[i].area;
    let currentWorst = worstRatioFromStats(items[i].area, items[i].area, rowSum, w);
    i++;

    // Greedily extend the row
    while (i < items.length) {
      const newSum = rowSum + items[i].area;
      // items sorted descending: row[0] is max, items[i] is candidate min
      const newWorst = worstRatioFromStats(row[0].area, items[i].area, newSum, w);

      if (newWorst <= currentWorst) {
        row.push(items[i]);
        rowSum = newSum;
        currentWorst = newWorst;
        i++;
      } else {
        break;
      }
    }

    // Lay out the finalized row
    const { rects, newRemaining } = layoutRow(row, remaining);
    allRects.push(...rects);
    remaining = newRemaining;
  }

  // Apply padding (post-layout inset) and filter sub-pixel rects
  const paddedRects: LayoutRect[] = [];
  const halfPad = cellPadding / 2;

  for (let j = 0; j < allRects.length; j++) {
    const r = allRects[j];
    const px = r.x + halfPad;
    const py = r.y + halfPad;
    const pw = Math.max(0, r.width - cellPadding);
    const ph = Math.max(0, r.height - cellPadding);

    // Filter out rects that are too small to be visible
    if (pw >= 2 && ph >= 2) {
      paddedRects.push({
        node: r.node,
        x: px,
        y: py,
        width: pw,
        height: ph,
      });
    }
  }

  return paddedRects;
}

/**
 * Compute a squarified treemap layout.
 *
 * @param nodes - Child nodes to lay out (not the root itself)
 * @param bounds - Bounding rectangle in pixels
 * @param padding - Total gap between cells (default 2px = 1px per side)
 * @returns Positioned rectangles for each node
 */
export function computeTreemapLayout(
  nodes: TreemapNode[],
  bounds: Rect,
  padding: number = CELL_PADDING
): LayoutRect[] {
  if (!nodes || nodes.length === 0) return [];
  if (bounds.width <= 0 || bounds.height <= 0) return [];
  return squarifyNodes(nodes, bounds, padding);
}

/**
 * Compute a recursive squarified treemap layout.
 * Subdivides each directory cell to show its children, all the way down to leaf nodes.
 *
 * @param nodes - Child nodes to lay out (not the root itself)
 * @param bounds - Bounding rectangle in pixels
 * @param cellPadding - Gap between sibling cells (default 2px)
 * @param nestPadding - Inner border inside directory cells before subdividing (default 2px)
 * @param minCellSize - Minimum cell dimension to recurse into (default 4px)
 * @returns Positioned rectangles for all descendants, depth-first order
 */
export function computeRecursiveTreemapLayout(
  nodes: TreemapNode[],
  bounds: Rect,
  cellPadding: number = CELL_PADDING,
  nestPadding: number = DEFAULT_NEST_PADDING,
  minCellSize: number = MIN_RECURSIVE_CELL
): RecursiveLayoutRect[] {
  if (!nodes || nodes.length === 0) return [];
  if (bounds.width <= 0 || bounds.height <= 0) return [];

  const result: RecursiveLayoutRect[] = [];

  function recurse(
    children: TreemapNode[],
    parentBounds: Rect,
    depth: number
  ): void {
    if (result.length >= MAX_RECTS) return;

    const rects = squarifyNodes(children, parentBounds, cellPadding);

    // Track directories that need child recursion
    const dirsToRecurse: { node: TreemapNode; innerBounds: Rect }[] = [];

    // Phase 1: Push all frames/leaves at this level first
    // This ensures every sibling gets drawn before any children consume the budget
    for (const rect of rects) {
      if (result.length >= MAX_RECTS) return;

      const node = rect.node;
      const isDir =
        node.is_dir && node.children && node.children.length > 0;

      if (
        isDir &&
        rect.width >= minCellSize &&
        rect.height >= minCellSize
      ) {
        const canShowLabel =
          rect.width >= MIN_DIR_LABEL_WIDTH &&
          rect.height >= MIN_DIR_LABEL_HEIGHT;

        result.push({
          node,
          x: rect.x,
          y: rect.y,
          width: rect.width,
          height: rect.height,
          depth,
          isLeaf: false,
          hasLabel: canShowLabel,
        });

        const topInset = canShowLabel ? DIR_LABEL_HEIGHT : nestPadding;
        const innerX = rect.x + nestPadding;
        const innerY = rect.y + topInset;
        const innerW = rect.width - nestPadding * 2;
        const innerH = rect.height - topInset - nestPadding;

        if (innerW >= minCellSize && innerH >= minCellSize) {
          dirsToRecurse.push({
            node,
            innerBounds: { x: innerX, y: innerY, width: innerW, height: innerH },
          });
        }
      } else {
        result.push({
          node,
          x: rect.x,
          y: rect.y,
          width: rect.width,
          height: rect.height,
          depth,
          isLeaf: true,
          hasLabel: false,
        });
      }
    }

    // Phase 2: Recurse into children (after all siblings have their frames)
    for (const { node, innerBounds } of dirsToRecurse) {
      if (result.length >= MAX_RECTS) return;
      recurse(node.children!, innerBounds, depth + 1);
    }
  }

  recurse(nodes, bounds, 0);
  return result;
}

/**
 * Find a node by path within a tree.
 * Uses path-segment-based descent — O(depth × branching_factor) instead of O(N²) BFS.
 */
export function findNodeByPath(
  root: TreemapNode,
  path: string
): TreemapNode | null {
  if (root.path === path) return root;

  // Fast path: walk down using path segments when the target is under root
  if (path.startsWith(root.path)) {
    const suffix = path.slice(root.path.length);
    const segments = suffix.split('/').filter(Boolean);

    let current = root;
    for (const segment of segments) {
      if (!current.children) return null;
      const child = current.children.find(c => c.name === segment);
      if (!child) return null;
      current = child;
    }

    if (current.path === path) return current;
  }

  // Fallback: direct child lookup by path (handles children like /Applications
  // whose path doesn't start with the root's path)
  if (root.children) {
    const child = root.children.find(c => c.path === path);
    if (child) return child;
  }

  return null;
}

/**
 * Merge a lazily-loaded subtree into the existing tree (immutable update).
 * Walks to the node at `path` and replaces its children with those from `subtreeNode`.
 */
export function mergeSubtree(
  root: TreemapNode,
  path: string,
  subtreeNode: TreemapNode
): TreemapNode {
  if (root.path === path) {
    return { ...root, children: subtreeNode.children };
  }

  if (!root.children) return root;

  const newChildren = root.children.map((child) => {
    if (path.startsWith(child.path + "/") || path === child.path) {
      return mergeSubtree(child, path, subtreeNode);
    }
    return child;
  });

  return { ...root, children: newChildren };
}
