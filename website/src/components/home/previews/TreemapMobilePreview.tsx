/**
 * Lightweight, non-interactive canvas treemap for mobile previews.
 * Reuses the app's layout algorithm and drawing approach but strips
 * all interactivity (no hover, click, tooltip).
 */

import { useEffect, useRef } from 'react'
import { getDemoDiskExplorerResult } from '@app/demoData'
import { CATEGORY_COLORS } from '@app/types'
import { computeRecursiveTreemapLayout, type RecursiveLayoutRect } from '@app/lib/treemapLayout'

// ---------------------------------------------------------------------------
// Color helpers (adapted from Treemap.tsx)
// ---------------------------------------------------------------------------
interface RGB { r: number; g: number; b: number }

function hexToRgb(hex: string): RGB {
  const n = parseInt(hex.slice(1), 16)
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 }
}

const PARSED_COLORS: Record<string, RGB> = {}
for (const [key, hex] of Object.entries(CATEGORY_COLORS)) {
  PARSED_COLORS[key] = hexToRgb(hex)
}
const FALLBACK_COLOR = PARSED_COLORS.other

function getColor(category: string): RGB {
  return PARSED_COLORS[category] ?? FALLBACK_COLOR
}

function isNodeMarked(path: string, markedSet?: Set<string>): boolean {
  if (!markedSet || markedSet.size === 0) return false
  let p = path
  while (p) {
    if (markedSet.has(p)) return true
    const idx = p.lastIndexOf('/')
    if (idx <= 0) break
    p = p.substring(0, idx)
  }
  return false
}

// ---------------------------------------------------------------------------
// Canvas drawing (simplified from Treemap.tsx:126-287)
// ---------------------------------------------------------------------------
function drawTreemap(
  ctx: CanvasRenderingContext2D,
  rects: RecursiveLayoutRect[],
  markedSet?: Set<string>,
): void {
  for (let i = 0; i < rects.length; i++) {
    const r = rects[i]
    const { x, y, width: w, height: h } = r
    if (w < 1 || h < 1) continue

    const rgb = getColor(r.node.category)
    const isMarked = isNodeMarked(r.node.path, markedSet)

    // --- Fill ---
    let fillR = rgb.r, fillG = rgb.g, fillB = rgb.b
    let alpha = r.isLeaf ? 1.0 : 0.4

    if (isMarked) {
      fillR = Math.min(255, Math.round(fillR * 0.3 + 200 * 0.7))
      fillG = Math.round(fillG * 0.25)
      fillB = Math.round(fillB * 0.25)
      alpha = r.isLeaf ? 0.85 : 0.4
    }

    ctx.fillStyle = `rgba(${fillR},${fillG},${fillB},${alpha})`
    ctx.fillRect(x, y, w, h)

    // --- Cushion gradient (leaf cells > 20px) ---
    if (r.isLeaf && w > 20 && h > 20) {
      const grad = ctx.createLinearGradient(x, y, x + w, y + h)
      grad.addColorStop(0, 'rgba(255,255,255,0.18)')
      grad.addColorStop(0.4, 'rgba(255,255,255,0.04)')
      grad.addColorStop(0.55, 'transparent')
      grad.addColorStop(0.85, 'rgba(0,0,0,0.12)')
      grad.addColorStop(1, 'rgba(0,0,0,0.22)')
      ctx.fillStyle = grad
      ctx.fillRect(x, y, w, h)
    }

    // --- Diagonal stripes for marked cells ---
    if (isMarked && w > 4 && h > 4) {
      ctx.save()
      ctx.beginPath()
      ctx.rect(x, y, w, h)
      ctx.clip()
      ctx.strokeStyle = 'rgba(0,0,0,0.2)'
      ctx.lineWidth = 1
      const step = 8
      const maxDist = w + h
      for (let d = step; d < maxDist; d += step) {
        ctx.beginPath()
        ctx.moveTo(x + d, y)
        ctx.lineTo(x, y + d)
        ctx.stroke()
      }
      ctx.restore()
    }

    // --- Border ---
    ctx.save()
    if (isMarked) {
      ctx.lineWidth = 2
      ctx.strokeStyle = 'rgba(239,68,68,0.7)'
      ctx.shadowColor = 'rgba(239,68,68,0.3)'
      ctx.shadowBlur = 10
    } else {
      ctx.lineWidth = 1
      ctx.strokeStyle = 'rgba(255,255,255,0.08)'
      ctx.shadowBlur = 0
    }
    ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1)
    ctx.restore()

    // --- Labels ---
    const showLabel = r.isLeaf ? w >= 40 && h >= 18 : r.hasLabel
    if (showLabel) {
      ctx.save()
      ctx.beginPath()
      ctx.rect(x + 2, y, w - 4, h)
      ctx.clip()
      ctx.font = "500 10px -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif"
      ctx.fillStyle = 'rgba(255,255,255,0.95)'
      ctx.shadowColor = 'rgba(0,0,0,0.6)'
      ctx.shadowBlur = 3
      ctx.shadowOffsetY = 1
      ctx.textBaseline = r.isLeaf ? 'bottom' : 'top'
      const textX = x + 5
      const textY = r.isLeaf ? y + h - 5 : y + 5
      const maxTextWidth = w - 10
      let label = r.node.name
      if (ctx.measureText(label).width > maxTextWidth) {
        while (label.length > 1 && ctx.measureText(label + '\u2026').width > maxTextWidth) {
          label = label.slice(0, -1)
        }
        label += '\u2026'
      }
      ctx.fillText(label, textX, textY)
      ctx.restore()
    }
  }
}

// ---------------------------------------------------------------------------
// Get the Downloads folder node from demo data
// ---------------------------------------------------------------------------
let cachedDownloadsNode: ReturnType<typeof getDemoDiskExplorerResult>['root'] | null = null

function getDownloadsNode() {
  if (cachedDownloadsNode) return cachedDownloadsNode
  const result = getDemoDiskExplorerResult()
  const downloads = result.root.children?.find(c => c.name === 'Downloads')
  cachedDownloadsNode = downloads ?? result.root
  return cachedDownloadsNode
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------
interface TreemapMobilePreviewProps {
  markedForDeletion?: Set<string>
}

const CANVAS_HEIGHT = 260

export default function TreemapMobilePreview({ markedForDeletion }: TreemapMobilePreviewProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    const draw = () => {
      const canvas = canvasRef.current
      if (!canvas) return

      const width = container.clientWidth
      if (width === 0) return // still hidden

      const dpr = window.devicePixelRatio || 1
      const height = CANVAS_HEIGHT

      canvas.width = width * dpr
      canvas.height = height * dpr
      canvas.style.width = `${width}px`
      canvas.style.height = `${height}px`

      const ctx = canvas.getContext('2d')
      if (!ctx) return

      ctx.scale(dpr, dpr)
      ctx.clearRect(0, 0, width, height)

      const downloadsNode = getDownloadsNode()
      const children = downloadsNode.children ?? []
      const rects = computeRecursiveTreemapLayout(
        children,
        { x: 0, y: 0, width, height },
      )

      drawTreemap(ctx, rects, markedForDeletion)
    }

    // Use ResizeObserver to draw when container becomes visible/resizes
    const observer = new ResizeObserver(() => draw())
    observer.observe(container)
    draw()

    return () => observer.disconnect()
  }, [markedForDeletion])

  return (
    <div className="app-preview-embed" ref={containerRef}>
      <canvas ref={canvasRef} style={{ display: 'block' }} />
    </div>
  )
}
