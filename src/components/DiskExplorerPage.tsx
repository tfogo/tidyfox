/**
 * Disk Explorer Page
 *
 * Custom squarified treemap with breadcrumb navigation and detail sidebar.
 */

import { useRef, useEffect, useState } from "react";
import { AlertTriangle, ExternalLink, ChevronLeft, Home, HardDrive, RefreshCw, X, Trash2, Folder } from "lucide-react";
import { Modal, Button, Breadcrumb, IconButton, Code, SplitButton } from "@vulpes/index";
import { type DiskExplorerResult, type DiskVolume, type TreemapNode, type FileInfo } from "../types";
import { formatBytes, isImportantUserFolder, isProtectedPath } from "../utils";
import { createLogger } from "../logger";
import { Treemap } from "./Treemap";
import "../styles/Explorer.css";
import "../styles/DiskExplorer.css";

const log = createLogger("DiskExplorer");

interface BreadcrumbItem {
  name: string;
  path: string;
}

interface DiskExplorerPageProps {
  diskExplorerResult: DiskExplorerResult;
  availableVolumes: DiskVolume[];
  selectedVolume: string;
  selectedNode: TreemapNode | null;
  breadcrumbs: BreadcrumbItem[];
  error: string | null;
  onBack: () => void;
  onVolumeChange: (volume: string) => void;
  onRescan: () => void;
  onPlotlyHover: (node: TreemapNode) => void;
  onPlotlyUnhover: () => void;
  onTreemapClick: (node: TreemapNode) => void;
  onBreadcrumbClick: (path: string) => void;
  onRevealInFinder: (path: string) => void;
  fileInfo?: FileInfo | null;
  onDeselectNode?: () => void;
  // Debug props
  selectedPath?: string;
  showDebugPanel?: boolean;
  // Mark for deletion props
  markedForDeletion?: Set<string>;
  markedDeletionSummary?: { selected: number; count: number; totalSize: number };
  onToggleMarkForDeletion?: (path: string) => void;
  onClearMarkedForDeletion?: () => void;
  onDeleteMarked?: () => void;
  isDeleting?: boolean;
}

export function DiskExplorerPage({
  diskExplorerResult,
  availableVolumes,
  selectedVolume,
  selectedNode,
  breadcrumbs,
  error,
  onBack,
  onVolumeChange,
  onRescan,
  onPlotlyHover,
  onPlotlyUnhover,
  onTreemapClick,
  onBreadcrumbClick,
  onRevealInFinder,
  fileInfo,
  onDeselectNode: _onDeselectNode,
  selectedPath = '',
  showDebugPanel = false,
  markedForDeletion,
  markedDeletionSummary,
  onToggleMarkForDeletion,
  onClearMarkedForDeletion,
  onDeleteMarked,
  isDeleting = false,
}: DiskExplorerPageProps) {
  const breadcrumbsRef = useRef<HTMLElement>(null);
  const [sidebarVisible, setSidebarVisible] = useState(false);
  const [smallItemsConfirmPath, setSmallItemsConfirmPath] = useState<string | null>(null);
  
  // Re-open sidebar when a new node is selected
  useEffect(() => {
    if (selectedNode) {
      setSidebarVisible(true);
    }
  }, [selectedNode]);


  return (
    <div className="explorer-page app disk-explorer-app">
      {/* Header */}
      <header className="explorer-header">
        <button className="back-chevron" onClick={onBack}><ChevronLeft size={20} /></button>
        <div className="explorer-header-title">
          <span>Disk Explorer</span>
        </div>
        <div className="explorer-header-right">
          {markedDeletionSummary && markedDeletionSummary.count > 0 && (
            <>
              <div className="explorer-header-selection">
                <span className="explorer-header-selection-label">
                  {markedDeletionSummary.selected} {markedDeletionSummary.selected === 1 ? 'item' : 'items'} selected{markedDeletionSummary.count !== markedDeletionSummary.selected && ` (${markedDeletionSummary.count.toLocaleString()} ${markedDeletionSummary.count === 1 ? 'item' : 'items'} total)`}
                </span>
                <span className="explorer-header-selection-dot">&bull;</span>
                <span className="explorer-header-selection-size">{formatBytes(markedDeletionSummary.totalSize)}</span>
              </div>
              <Button variant="danger" size="sm" onClick={onDeleteMarked} loading={isDeleting}>
                Delete
              </Button>
              <Button variant="secondary" size="sm" onClick={onClearMarkedForDeletion}>
                Clear
              </Button>
            </>
          )}
          <SplitButton
            label="Rescan"
            icon={<RefreshCw size={14} />}
            items={[
              { label: "Home", value: "home", icon: <Home size={16} /> },
              ...availableVolumes.filter(v => !v.is_home).map(v => ({
                label: v.name,
                value: v.path,
                icon: <HardDrive size={16} />,
              })),
            ]}
            value={selectedVolume}
            onChange={onVolumeChange}
            onClick={onRescan}
            variant="secondary"
            size="sm"
          />
        </div>
      </header>

      {/* Error display */}
      {error && (
        <div className="error">
          <p><AlertTriangle size={16} /> {error}</p>
        </div>
      )}

      {/* Debug Panel - only shown when enabled in settings */}
      {showDebugPanel && (
        <div style={{
          background: '#1e1e2e',
          border: '2px solid #f59e0b',
          borderRadius: '4px',
          padding: '12px',
          margin: '8px 16px',
          fontSize: '12px',
          fontFamily: 'monospace',
          color: '#e5e7eb',
        }}>
          <div style={{ fontWeight: 'bold', color: '#f59e0b', marginBottom: '8px' }}>🔍 DEBUG PANEL</div>
          <div><strong>selectedPath:</strong> "{selectedPath || '(empty)'}"</div>
          <div><strong>breadcrumbs count:</strong> {breadcrumbs.length}</div>
          <div><strong>breadcrumbs:</strong> {breadcrumbs.map(b => `"${b.name}"`).join(' → ')}</div>
          <div><strong>root path:</strong> {diskExplorerResult?.root?.path || '(none)'}</div>
          <div><strong>selectedNode:</strong> {selectedNode ? selectedNode.path : '(none)'}</div>
          
          {/* Test buttons to manually trigger click handler */}
          <div style={{ marginTop: '8px', display: 'flex', gap: '8px' }}>
            <button 
              style={{ padding: '4px 8px', cursor: 'pointer', background: '#3b82f6', color: 'white', border: 'none', borderRadius: '4px' }}
              onClick={() => {
                log.debug('[DEBUG] Test button clicked - calling onTreemapClick with root path');
                onTreemapClick({
                  name: diskExplorerResult?.root?.name || 'Test',
                  path: diskExplorerResult?.root?.path || '/test',
                  size: 1000,
                  size_formatted: '1 KB',
                  is_dir: true,
                  category: '',
                  total_files: 0,
                  total_folders: 1,
                });
                log.debug('[DEBUG] onTreemapClick call completed');
              }}
            >
              Test Click (Root)
            </button>
            <button 
              style={{ padding: '4px 8px', cursor: 'pointer', background: '#10b981', color: 'white', border: 'none', borderRadius: '4px' }}
              onClick={() => {
                const testPath = (diskExplorerResult?.root?.path || '') + '/Downloads';
                log.debug(`[DEBUG] Test button clicked - calling onTreemapClick with: ${testPath}`);
                onTreemapClick({
                  name: 'Downloads',
                  path: testPath,
                  size: 1000,
                  size_formatted: '1 KB',
                  is_dir: true,
                  category: '',
                  total_files: 0,
                  total_folders: 1,
                });
                log.debug('[DEBUG] onTreemapClick call completed');
              }}
            >
              Test Click (Downloads)
            </button>
          </div>
        </div>
      )}

      {/* Treemap Panel */}
      <div className="treemap-panel">
        
        {/* Breadcrumb Navigation */}
        <div className="explorer-breadcrumbs">
          <Breadcrumb
            ref={breadcrumbsRef}
            items={breadcrumbs.map((crumb, index) => {
              let icon;
              if (index === 0) {
                icon = selectedVolume === "home" ? <Home size={14} /> : <HardDrive size={14} />;
              } else {
                icon = <Folder size={14} />;
              }
              return {
                label: crumb.name,
                icon,
                onClick: () => onBreadcrumbClick(crumb.path),
              };
            })}
          />
        </div>

        {/* Treemap content area: treemap + optional detail panel */}
        <div className="treemap-content-area">
          {/* Treemap */}
          <div className="treemap-container-wrapper">
            <Treemap
              root={diskExplorerResult.root}
              selectedPath={selectedPath}
              selectedNode={selectedNode}
              onNodeClick={onTreemapClick}
              onNodeHover={onPlotlyHover}
              onNodeUnhover={onPlotlyUnhover}
              markedForDeletion={markedForDeletion}
            />
          </div>

          {/* File/folder detail side panel */}
          {fileInfo && sidebarVisible && (
            <div className="treemap-detail-panel">
            <div className="detail-panel-header">
              <h3 title={fileInfo.name}>{fileInfo.name}</h3>
              <IconButton
                icon={<X size={16} />}
                variant="ghost"
                size="sm"
                onClick={() => setSidebarVisible(false)}
                tooltip="Close"
              />
            </div>
            <div className="detail-panel-content">
              <div className="detail-row">
                <span className="detail-row-label">Size</span>
                <span className="detail-row-value accent">{fileInfo.size_formatted}</span>
              </div>
              <div className="detail-row">
                <span className="detail-row-label">Type</span>
                <span className="detail-row-value">{fileInfo.file_type}</span>
              </div>
              {fileInfo.item_count != null && (
                <div className="detail-row">
                  <span className="detail-row-label">Items</span>
                  <span className="detail-row-value">{fileInfo.item_count.toLocaleString()}</span>
                </div>
              )}
              {fileInfo.created && (
                <div className="detail-row">
                  <span className="detail-row-label">Created</span>
                  <span className="detail-row-value">{fileInfo.created}</span>
                </div>
              )}
              {fileInfo.modified && (
                <div className="detail-row">
                  <span className="detail-row-label">Modified</span>
                  <span className="detail-row-value">{fileInfo.modified}</span>
                </div>
              )}
              {fileInfo.last_accessed && (
                <div className="detail-row">
                  <span className="detail-row-label">Last Accessed</span>
                  <span className="detail-row-value">{fileInfo.last_accessed}</span>
                </div>
              )}
              <div className="detail-row">
                <span className="detail-row-label">Path</span>
                <span className="detail-row-value"><Code>{fileInfo.path}</Code></span>
              </div>
            </div>
            <div className="detail-panel-footer">
              {!(fileInfo.path.endsWith("/[small items]") || fileInfo.path.endsWith("/[small files]")) && (
                <Button
                  variant="secondary"
                  size="sm"
                  fullWidth
                  icon={<ExternalLink size={14} />}
                  onClick={() => onRevealInFinder(fileInfo.path)}
                >
                  Reveal in Finder
                </Button>
              )}
              {onToggleMarkForDeletion && !isProtectedPath(fileInfo.path) && !isImportantUserFolder(fileInfo.path) && (() => {
                const isSmallItems = fileInfo.path.endsWith("/[small items]") || fileInfo.path.endsWith("/[small files]");
                // Check if a parent folder is marked for deletion
                const isParentMarked = (() => {
                  if (!markedForDeletion || markedForDeletion.size === 0) return false;
                  let p = fileInfo.path;
                  while (true) {
                    const idx = p.lastIndexOf("/");
                    if (idx <= 0) break;
                    p = p.substring(0, idx);
                    if (markedForDeletion.has(p)) return true;
                  }
                  return false;
                })();
                if (isParentMarked) {
                  return (
                    <Button variant="danger" size="sm" fullWidth icon={<Trash2 size={14} />} disabled>
                      Parent marked for deletion
                    </Button>
                  );
                }
                const isMarked = markedForDeletion?.has(fileInfo.path) ?? false;
                if (isSmallItems && !isMarked) {
                  return (
                    <Button
                      variant="danger"
                      size="sm"
                      fullWidth
                      icon={<Trash2 size={14} />}
                      onClick={() => setSmallItemsConfirmPath(fileInfo.path)}
                    >
                      Mark for Deletion
                    </Button>
                  );
                }
                return (
                  <Button
                    variant="danger"
                    size="sm"
                    fullWidth
                    icon={<Trash2 size={14} />}
                    onClick={() => onToggleMarkForDeletion(fileInfo.path)}
                  >
                    {isMarked ? "Unmark" : "Mark for Deletion"}
                  </Button>
                );
              })()}
            </div>
          </div>
          )}
        </div>

      </div>

      {/* Small items confirmation dialog */}
      <Modal
        open={!!smallItemsConfirmPath && !!onToggleMarkForDeletion}
        onClose={() => setSmallItemsConfirmPath(null)}
        title="Mark small items for deletion?"
        actions={
          <>
            <Button variant="secondary" onClick={() => setSmallItemsConfirmPath(null)}>Cancel</Button>
            <Button variant="danger" onClick={() => {
              if (smallItemsConfirmPath && onToggleMarkForDeletion) {
                onToggleMarkForDeletion(smallItemsConfirmPath);
                setSmallItemsConfirmPath(null);
              }
            }}>Mark for Deletion</Button>
          </>
        }
      >
        <p>
          This covers {selectedNode?.name || "multiple small files"} ({selectedNode?.size_formatted}).
          These items are too small to display individually in the treemap.
        </p>
      </Modal>
    </div>
  );
}

export default DiskExplorerPage;
