import { useState, useEffect, useCallback, useRef, useMemo } from "react";
import { invoke } from "@tauri-apps/api/core";
import { AlertTriangle, Sparkles, ChevronLeft, ChevronRight, Copy } from "lucide-react";
import { Checkbox, Banner, EmptyState, Badge, Button, Dropdown } from "@vulpes/index";
import { ContextMenu, type ContextMenuState } from "./ContextMenu";
import { ScrollText } from "./ScrollText";
import { useListKeyboardNav } from "../hooks/useListKeyboardNav";
import { createLogger } from "../logger";

const log = createLogger("Duplicates");

const IMAGE_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.gif', '.webp', '.bmp', '.tiff', '.tif', '.heic', '.heif'];

function isImageFile(filename: string): boolean {
  const ext = filename.toLowerCase().slice(filename.lastIndexOf('.'));
  return IMAGE_EXTENSIONS.includes(ext);
}

// Check if icon is an image (data URL or path)
function isImageIcon(icon: string): boolean {
  return icon.startsWith('data:') || icon.startsWith('/') || icon.startsWith('http');
}

// Simple icon component for group list - shows file icon only (no image loading)
function GroupIcon({ group }: { group: DuplicateGroup }) {
  const firstFile = group.files[0];

  if (firstFile?.icon) {
    // Show file icon if it's an image (data URL or path)
    if (isImageIcon(firstFile.icon)) {
      return (
        <div className="duplicates-group-icon">
          <img src={firstFile.icon} alt="" className="file-icon-img" />
        </div>
      );
    }
    // Show emoji icon
    return <div className="duplicates-group-icon">{firstFile.icon}</div>;
  }

  // Fallback to Copy icon
  return <div className="duplicates-group-icon"><Copy size={18} /></div>;
}
import type { DuplicateScanResult, DeleteResult, DuplicateGroup } from "../types";
import { formatBytes } from "../utils";
import "../styles/Explorer.css";
import "../styles/Duplicates.css";

type KeepStrategy = "all" | "newest" | "oldest" | "custom";
type SelectableStrategy = "all" | "newest" | "oldest";

interface DuplicatesPageProps {
  duplicatesResult: DuplicateScanResult;
  selectedDuplicates: Set<string>;
  activeGroup: string | null;
  onToggleDuplicate: (path: string) => void;
  onSetActiveGroup: (groupId: string) => void;
  onSelectAllByStrategy: (strategy: SelectableStrategy) => void;
  onSelectGroupByStrategy: (groupId: string, strategy: SelectableStrategy) => void;
  onBack: () => void;
  onContinue?: () => void;
  error: string | null;
  deleteResult: DeleteResult | null;
}

// Calculate current strategy for a group based on selections
function getGroupStrategy(group: DuplicateGroup, selectedDuplicates: Set<string>): KeepStrategy {
  const sortedFiles = [...group.files].sort((a, b) => a.date_added_timestamp - b.date_added_timestamp);
  if (sortedFiles.length < 2) return "all";
  
  // Check if "keep newest" pattern (all selected except newest)
  const allExceptNewestSelected = sortedFiles.every((f, i) => 
    i === sortedFiles.length - 1 ? !selectedDuplicates.has(f.path) : selectedDuplicates.has(f.path)
  );
  if (allExceptNewestSelected) return "newest";
  
  // Check if "keep oldest" pattern (all selected except oldest)
  const allExceptOldestSelected = sortedFiles.every((f, i) => 
    i === 0 ? !selectedDuplicates.has(f.path) : selectedDuplicates.has(f.path)
  );
  if (allExceptOldestSelected) return "oldest";
  
  // Check if nothing selected
  const noneSelected = sortedFiles.every(f => !selectedDuplicates.has(f.path));
  if (noneSelected) return "all";
  
  // Mixed selection - return "custom"
  return "custom";
}

// Custom dropdown component
function StrategyDropdown({
  value,
  onChange,
  label
}: {
  value: KeepStrategy;
  onChange: (strategy: SelectableStrategy) => void;
  label: string;
}) {
  const items = [
    { value: "all", label: "All" },
    { value: "newest", label: "Newest" },
    { value: "oldest", label: "Oldest" },
    ...(value === "custom" ? [{ value: "custom", label: "Custom" }] : []),
  ];

  return (
    <div className="duplicates-quick-actions">
      <label className="quick-actions-label">{label}</label>
      <Dropdown
        items={items}
        value={value}
        onChange={(v) => {
          if (v !== "custom") onChange(v as SelectableStrategy);
        }}
      />
    </div>
  );
}

export function DuplicatesPage({
  duplicatesResult,
  selectedDuplicates,
  activeGroup,
  onToggleDuplicate,
  onSetActiveGroup,
  onSelectAllByStrategy,
  onSelectGroupByStrategy,
  onBack,
  onContinue,
  error,
  deleteResult,
}: DuplicatesPageProps) {
  const [previewImage, setPreviewImage] = useState<string | null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [contextMenu, setContextMenu] = useState<ContextMenuState | null>(null);

  const closeContextMenu = useCallback(() => setContextMenu(null), []);

  useEffect(() => {
    log.info(`Duplicates page viewed - ${duplicatesResult.groups.length} groups, ${duplicatesResult.total_wasted_space} bytes wasted`);
  }, []);
  
  const selectedSize = duplicatesResult.groups
    .flatMap(g => g.files)
    .filter(f => selectedDuplicates.has(f.path))
    .reduce((acc, f) => acc + f.size, 0);
  
  const activeGroupData = duplicatesResult.groups.find(g => g.id === activeGroup);
  
  // Load image preview when active group changes
  useEffect(() => {
    if (activeGroupData && isImageFile(activeGroupData.preview_name) && activeGroupData.files.length > 0) {
      const filePath = activeGroupData.files[0].path;
      
      // Check if this is demo mode (paths start with /Users/demo)
      if (filePath.startsWith("/Users/demo") && activeGroupData.demo_preview_image) {
        // Use demo image preview
        setPreviewImage(activeGroupData.demo_preview_image);
        setPreviewLoading(false);
      } else {
        // Load real image from disk
        setPreviewLoading(true);
        setPreviewImage(null);
        invoke<string>("read_image_base64", { path: filePath })
          .then(dataUrl => {
            setPreviewImage(dataUrl);
            setPreviewLoading(false);
          })
          .catch(err => {
            console.error("Failed to load image preview:", err);
            setPreviewLoading(false);
          });
      }
    } else {
      setPreviewImage(null);
    }
  }, [activeGroupData?.id]);
  
  // Calculate current strategy for active group
  const activeGroupStrategy = activeGroupData 
    ? getGroupStrategy(activeGroupData, selectedDuplicates) 
    : "all";
  
  // Calculate global strategy (if all groups match)
  const globalStrategy = (() => {
    if (duplicatesResult.groups.length === 0) return "all";
    const strategies = duplicatesResult.groups.map(g => getGroupStrategy(g, selectedDuplicates));
    const allSame = strategies.every(s => s === strategies[0]);
    // If all groups have the same strategy, use it; otherwise it's "custom"
    return allSame ? strategies[0] : "custom";
  })();

  const leftColRef = useRef<HTMLDivElement>(null);
  const rightColRef = useRef<HTMLDivElement>(null);

  const initialGroupIndex = activeGroup ? duplicatesResult.groups.findIndex(g => g.id === activeGroup) : null;

  const { containerProps: leftContainerProps, getRowProps: getLeftRowProps } = useListKeyboardNav({
    itemCount: duplicatesResult.groups.length,
    initialIndex: initialGroupIndex !== null && initialGroupIndex >= 0 ? initialGroupIndex : null,
    capturePageKeys: true,
    onSelect: (index) => onSetActiveGroup(duplicatesResult.groups[index].id),
    onActivate: (index) => onSetActiveGroup(duplicatesResult.groups[index].id),
    onFocusChange: (index) => onSetActiveGroup(duplicatesResult.groups[index].id),
    onDrillIn: (index) => {
      onSetActiveGroup(duplicatesResult.groups[index].id);
      setTimeout(() => rightColRef.current?.focus(), 0);
    },
    onSelectAll: () => onSelectAllByStrategy("newest"),
    onDeselectAll: () => onSelectAllByStrategy("all"),
  });

  const rightFiles = useMemo(() =>
    activeGroupData
      ? [...activeGroupData.files].sort((a, b) => a.date_added_timestamp - b.date_added_timestamp)
      : [],
    [activeGroupData]
  );

  const { containerProps: rightContainerProps, getRowProps: getRightRowProps } = useListKeyboardNav({
    itemCount: rightFiles.length,
    onSelect: (index) => onToggleDuplicate(rightFiles[index].path),
    onDrillOut: () => leftColRef.current?.focus(),
    onSelectAll: () => {
      if (activeGroupData) onSelectGroupByStrategy(activeGroupData.id, "newest");
    },
    onDeselectAll: () => {
      if (activeGroupData) onSelectGroupByStrategy(activeGroupData.id, "all");
    },
  });

  return (
    <div className="explorer-page app duplicates-app">
      <header className="explorer-header">
        <button className="back-chevron" onClick={onBack} aria-label="Back"><ChevronLeft size={20} /></button>
        <div className="explorer-header-title">
          <span>Duplicates</span>
        </div>
        <div className="explorer-header-right">
          <div className="explorer-header-selection">
            <span className="explorer-header-selection-label">{selectedDuplicates.size} files selected</span>
            <span className="explorer-header-selection-dot">•</span>
            <span className="explorer-header-selection-size">{formatBytes(selectedSize)}</span>
          </div>
          {onContinue && (
            <Button variant="primary" size="sm" onClick={onContinue} className="explorer-btn-next">
              Next: Large Files
              <ChevronRight size={14} />
            </Button>
          )}
        </div>
      </header>

      {error && (
        <div className="error">
          <p><AlertTriangle size={16} /> {error}</p>
        </div>
      )}

      {deleteResult && (
        <>
          {deleteResult.deleted_count > 0 && (
            <Banner
              variant="success"
              title={`Deleted ${formatBytes(deleteResult.deleted_size)} (${deleteResult.deleted_count} files)`}
            />
          )}
          {deleteResult.failed.length > 0 && (
            <Banner
              variant="error"
              title={`${deleteResult.failed.length} files couldn't be deleted`}
            />
          )}
        </>
      )}

      {duplicatesResult.groups.length === 0 ? (
        <EmptyState
          icon={<Sparkles size={48} />}
          title="No Duplicates Found"
          description="Great news! No duplicate files were detected."
        />
      ) : (
        <>

          {/* Column Explorer */}
          <div className="two-col-explorer duplicates-explorer">
            {/* Groups Column */}
            <div className="explorer-col explorer-col-left duplicates-groups-column">
              <div className="duplicates-column-header">
                <div className="duplicates-column-header-top">
                  <div className="duplicates-column-header-info">
                    <h3>{duplicatesResult.total_groups} Groups</h3>
                    <span className="duplicates-column-count">
                      {formatBytes(duplicatesResult.total_wasted_space)} wasted
                    </span>
                  </div>
                  <StrategyDropdown
                    label="Keep:"
                    value={globalStrategy}
                    onChange={onSelectAllByStrategy}
                  />
                </div>
              </div>
              <div className="explorer-col-content" ref={(el) => { leftColRef.current = el; leftContainerProps.ref.current = el; }} tabIndex={leftContainerProps.tabIndex} onKeyDown={leftContainerProps.onKeyDown} onFocus={leftContainerProps.onFocus}>
                {duplicatesResult.groups.map((group, index) => {
                  const rowProps = getLeftRowProps(index);
                  const selectedCount = group.files.filter(f => selectedDuplicates.has(f.path)).length;

                  return (
                    <div
                      key={group.id}
                      className={`explorer-row duplicates-group-row ${rowProps.className}`}
                      ref={rowProps.ref}
                      onClick={() => { rowProps.onClick(); onSetActiveGroup(group.id); }}
                    >
                      <GroupIcon group={group} />
                      <div className="explorer-cell-info duplicates-group-info">
                        <span className="explorer-cell-name duplicates-group-name">{group.preview_name}</span>
                        <span className="explorer-cell-meta duplicates-group-meta">
                          {group.file_count} copies • {group.size_formatted} each
                        </span>
                        {selectedCount > 0 && (
                          <Badge variant="danger">{selectedCount} to delete</Badge>
                        )}
                      </div>
                      <div className="explorer-cell-chevron">›</div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Files Column */}
            <div className="explorer-col explorer-col-right duplicates-files-column">
              {activeGroupData ? (
                <>
                  <div className="duplicates-column-header">
                    {isImageFile(activeGroupData.preview_name) && (
                      <div className="duplicates-image-preview">
                        {previewLoading ? (
                          <div className="preview-loading">Loading preview...</div>
                        ) : previewImage ? (
                          <img 
                            src={previewImage} 
                            alt={activeGroupData.preview_name}
                          />
                        ) : null}
                      </div>
                    )}
                    <div className="duplicates-column-header-top">
                      <div className="duplicates-column-title">
                        <h3>{activeGroupData.preview_name}</h3>
                      </div>
                      <StrategyDropdown
                        label="Keep:"
                        value={activeGroupStrategy}
                        onChange={(strategy) => onSelectGroupByStrategy(activeGroupData.id, strategy)}
                      />
                    </div>
                    <div className="duplicates-column-stats">
                      <span className="duplicates-file-size-badge">{activeGroupData.size_formatted}</span>
                      <span className="duplicates-column-count">{activeGroupData.file_count} copies</span>
                    </div>
                  </div>
                  <div className="explorer-table-header duplicates-files-header">
                    <div className="duplicates-files-header-checkbox">Delete</div>
                    <div className="duplicates-files-header-icon"></div>
                    <div className="duplicates-files-header-info">File</div>
                    <div className="duplicates-files-header-date">Date Added</div>
                    <div className="duplicates-files-header-date">Accessed</div>
                  </div>
                  <div className="explorer-col-content" ref={(el) => { rightColRef.current = el; rightContainerProps.ref.current = el; }} tabIndex={rightContainerProps.tabIndex} onKeyDown={rightContainerProps.onKeyDown} onFocus={rightContainerProps.onFocus}>
                    {rightFiles.map((file, index) => {
                      const rowProps = getRightRowProps(index);
                      const isSelected = selectedDuplicates.has(file.path);
                      const isNewest = index === rightFiles.length - 1;
                      const isOldest = index === 0;

                      return (
                        <div
                          key={file.path}
                          className={`explorer-row duplicates-file-row ${isSelected ? 'selected' : ''} ${isNewest ? 'newest' : ''} ${isOldest ? 'oldest' : ''} ${rowProps.className}`}
                          ref={rowProps.ref}
                          onClick={() => { rowProps.onClick(); onToggleDuplicate(file.path); }}
                          onContextMenu={(e) => {
                            e.preventDefault();
                            setContextMenu({
                              x: e.clientX,
                              y: e.clientY,
                              items: [{ label: "Reveal in Finder", onClick: () => invoke("reveal_in_finder", { path: file.path }) }],
                            });
                          }}
                        >
                          <div className="explorer-cell-checkbox" onClick={(e) => e.stopPropagation()}>
                            <Checkbox
                              checked={isSelected}
                              onChange={() => onToggleDuplicate(file.path)}
                              size="sm"
                            />
                          </div>
                          <div className="explorer-cell-icon duplicates-file-icon">
                            {isImageIcon(file.icon) ? (
                              <img src={file.icon} alt="" className="file-icon-img" />
                            ) : (
                              file.icon
                            )}
                          </div>
                          <div className="explorer-cell-info duplicates-file-info">
                            <div className="explorer-cell-name duplicates-file-name">
                              <ScrollText className="explorer-cell-name-text">{file.name}</ScrollText>
                              {isNewest && <Badge variant="success" size="sm">Newest</Badge>}
                              {isOldest && !isNewest && <Badge variant="accent" size="sm">Oldest</Badge>}
                            </div>
                            <ScrollText className="explorer-cell-path duplicates-file-path">{file.path}</ScrollText>
                          </div>
                          <div className="explorer-cell-date">{file.date_added}</div>
                          <div className="explorer-cell-date">{file.last_accessed}</div>
                        </div>
                      );
                    })}
                  </div>
                </>
              ) : (
                <EmptyState icon={<span>👈</span>} title="Select a group to see duplicate files" />
              )}
            </div>
          </div>
        </>
      )}

      <ContextMenu menu={contextMenu} onClose={closeContextMenu} />
    </div>
  );
}

export default DuplicatesPage;
