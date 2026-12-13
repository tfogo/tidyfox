import { useMemo, useState, useCallback, useEffect, useRef } from 'react'
import { DiskExplorerPage } from '@app/components/DiskExplorerPage'
import { getDemoDiskExplorerResult } from '@app/demoData'
import { buildBreadcrumbs } from '@app/lib/breadcrumbs'
import type { TreemapNode, DiskVolume, FileInfo } from '@app/types'

const DELETION_PATHS = [
  '/Users/demo/Downloads/InstallAssistant.pkg',
  '/Users/demo/Projects/chromium',
  '/Users/demo/Movies/GoPro',
  '/Applications/Logic Pro.app',
  '/Applications/DaVinci Resolve.app',
]

function findNode(node: TreemapNode, path: string): TreemapNode | null {
  if (node.path === path) return node
  if (node.children) {
    for (const child of node.children) {
      const found = findNode(child, path)
      if (found) return found
    }
  }
  return null
}

const MOCK_VOLUMES: DiskVolume[] = [
  {
    name: 'Home',
    path: '/Users/demo',
    total_space: 500_000_000_000,
    available_space: 200_000_000_000,
    is_home: true,
  },
]

interface DiskExplorerPreviewProps {
  showDeletion?: boolean
}

export default function DiskExplorerPreview({ showDeletion }: DiskExplorerPreviewProps) {
  const diskExplorerResult = useMemo(() => getDemoDiskExplorerResult(), [])

  const rootInfo = useMemo(
    () => ({
      name: diskExplorerResult.root.name,
      path: diskExplorerResult.root.path,
    }),
    [diskExplorerResult],
  )

  const [selectedPath, setSelectedPath] = useState(diskExplorerResult.root.path)
  const [selectedNode, setSelectedNode] = useState<TreemapNode | null>(null)
  const [markedForDeletion, setMarkedForDeletion] = useState<Set<string>>(new Set())

  const FADE_MS = 150
  const embedRef = useRef<HTMLDivElement>(null)
  const prevShowDeletion = useRef(showDeletion)

  useEffect(() => {
    if (showDeletion === prevShowDeletion.current) return
    prevShowDeletion.current = showDeletion

    const el = embedRef.current
    if (!el) return

    // Fade out
    el.style.transition = `opacity ${FADE_MS}ms ease`
    el.style.opacity = '0'

    const timer = setTimeout(() => {
      // Apply state change at the midpoint
      if (showDeletion) {
        setMarkedForDeletion(new Set(DELETION_PATHS))
        const node = findNode(diskExplorerResult.root, DELETION_PATHS[0])
        setSelectedNode(node)
      } else {
        setMarkedForDeletion(new Set())
        setSelectedNode(null)
      }
      // Fade back in on next frame so the DOM updates first
      requestAnimationFrame(() => {
        el.style.opacity = '1'
      })
    }, FADE_MS)

    return () => clearTimeout(timer)
  }, [showDeletion, diskExplorerResult])

  const breadcrumbs = useMemo(
    () => buildBreadcrumbs(selectedPath, rootInfo),
    [selectedPath, rootInfo],
  )

  const onTreemapClick = useCallback((node: TreemapNode) => {
    if (node.is_dir) {
      setSelectedPath(node.path)
    }
    // Always show info panel for clicked node (files and folders)
    setSelectedNode(node)
  }, [])

  const onBreadcrumbClick = useCallback((path: string) => {
    setSelectedPath(path)
    const node = findNode(diskExplorerResult.root, path)
    setSelectedNode(node)
  }, [diskExplorerResult])

  const handleToggleMarkForDeletion = useCallback((path: string) => {
    setMarkedForDeletion(prev => {
      const next = new Set(prev)
      if (next.has(path)) {
        next.delete(path)
        // Also remove any children that were individually marked
        for (const p of prev) {
          if (p.startsWith(path + '/')) next.delete(p)
        }
      } else {
        next.add(path)
      }
      return next
    })
  }, [])

  const markedDeletionSummary = useMemo(() => {
    if (markedForDeletion.size === 0) return { selected: 0, count: 0, totalSize: 0 }
    const root = diskExplorerResult.root
    let count = 0
    let totalSize = 0
    const findNodes = (node: TreemapNode) => {
      if (markedForDeletion.has(node.path)) {
        count++
        totalSize += node.size
        return // don't double-count children
      }
      if (node.children) {
        for (const child of node.children) findNodes(child)
      }
    }
    findNodes(root)
    return { selected: markedForDeletion.size, count, totalSize }
  }, [markedForDeletion, diskExplorerResult])

  const fileInfo = useMemo<FileInfo | null>(() => {
    if (!selectedNode) return null
    const ext = selectedNode.name.includes('.')
      ? selectedNode.name.split('.').pop()?.toUpperCase() ?? ''
      : ''
    return {
      name: selectedNode.name,
      path: selectedNode.path,
      size: selectedNode.size,
      size_formatted: selectedNode.size_formatted,
      is_dir: selectedNode.is_dir,
      file_type: selectedNode.is_dir ? 'Folder' : ext ? `${ext} File` : 'File',
      modified: null,
      created: null,
      last_accessed: null,
      item_count: selectedNode.is_dir
        ? selectedNode.total_files + selectedNode.total_folders
        : null,
    }
  }, [selectedNode])

  return (
    <div className="app-preview-embed" ref={embedRef}>
      <DiskExplorerPage
        diskExplorerResult={diskExplorerResult}
        availableVolumes={MOCK_VOLUMES}
        selectedVolume="home"
        selectedNode={selectedNode}
        fileInfo={fileInfo}
        breadcrumbs={breadcrumbs}
        error={null}
        onBack={() => {}}
        onVolumeChange={() => {}}
        onRescan={() => {}}
        onPlotlyHover={() => {}}
        onPlotlyUnhover={() => {}}
        onTreemapClick={onTreemapClick}
        onBreadcrumbClick={onBreadcrumbClick}
        onRevealInFinder={() => {}}
        selectedPath={selectedPath}
        markedForDeletion={markedForDeletion}
        markedDeletionSummary={markedDeletionSummary}
        onToggleMarkForDeletion={handleToggleMarkForDeletion}
        onClearMarkedForDeletion={() => setMarkedForDeletion(new Set())}
        onDeleteMarked={() => {}} // No-op in website preview
        isDeleting={false}
      />
    </div>
  )
}
