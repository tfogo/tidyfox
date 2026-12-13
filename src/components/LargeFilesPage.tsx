import { useState, useMemo, useEffect, useCallback } from "react";
import { invoke } from "@tauri-apps/api/core";
import { AlertTriangle, Sparkles, ChevronLeft, ChevronRight, ChevronDown } from "lucide-react";
import { Checkbox, Banner, EmptyState, Button } from "@vulpes/index";
import { ContextMenu, type ContextMenuState } from "./ContextMenu";
import { ScrollText } from "./ScrollText";
import { useListKeyboardNav } from "../hooks/useListKeyboardNav";
import type { LargeFilesResult, DeleteResult } from "../types";
import { formatBytes } from "../utils";
import { createLogger } from "../logger";
import "../styles/Explorer.css";
import "../styles/LargeFiles.css";

const log = createLogger("LargeFiles");

type SortField = "size" | "accessed" | "name";
type SortDirection = "asc" | "desc";

interface LargeFilesPageProps {
  largeFilesResult: LargeFilesResult;
  selectedFiles: Set<string>;
  onToggleFile: (path: string) => void;
  onBack: () => void;
  onContinue?: () => void;
  error: string | null;
  deleteResult: DeleteResult | null;
}

export function LargeFilesPage({
  largeFilesResult,
  selectedFiles,
  onToggleFile,
  onBack,
  onContinue,
  error,
  deleteResult,
}: LargeFilesPageProps) {
  const [sortField, setSortField] = useState<SortField>("size");
  const [sortDirection, setSortDirection] = useState<SortDirection>("desc");
  const [contextMenu, setContextMenu] = useState<ContextMenuState | null>(null);

  const closeContextMenu = useCallback(() => setContextMenu(null), []);

  useEffect(() => {
    log.info(`Large Files page viewed - ${largeFilesResult.files.length} files found`);
  }, []);
  
  const selectedSize = largeFilesResult.files
    .filter(f => selectedFiles.has(f.path))
    .reduce((acc, f) => acc + f.size, 0);
  
  const sortedFiles = useMemo(() => {
    const files = [...largeFilesResult.files];
    files.sort((a, b) => {
      let comparison = 0;
      switch (sortField) {
        case "size":
          comparison = a.size - b.size;
          break;
        case "accessed":
          comparison = a.last_accessed.localeCompare(b.last_accessed);
          break;
        case "name":
          comparison = a.name.localeCompare(b.name);
          break;
      }
      return sortDirection === "asc" ? comparison : -comparison;
    });
    return files;
  }, [largeFilesResult.files, sortField, sortDirection]);
  
  const handleSortChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const [field, direction] = e.target.value.split("-") as [SortField, SortDirection];
    setSortField(field);
    setSortDirection(direction);
  };

  const { containerProps: listContainerProps, getRowProps } = useListKeyboardNav({
    itemCount: sortedFiles.length,
    capturePageKeys: true,
    onSelect: (index) => onToggleFile(sortedFiles[index].path),
    onSelectAll: () => sortedFiles.forEach((f) => { if (!selectedFiles.has(f.path)) onToggleFile(f.path); }),
    onDeselectAll: () => sortedFiles.forEach((f) => { if (selectedFiles.has(f.path)) onToggleFile(f.path); }),
  });

  return (
    <div className="explorer-page app large-files-app">
      <header className="explorer-header">
        <button className="back-chevron" onClick={onBack} aria-label="Back"><ChevronLeft size={20} /></button>
        <div className="explorer-header-title">
          <span>Large Files</span>
        </div>
        <div className="explorer-header-right">
          <div className="explorer-header-selection">
            <span className="explorer-header-selection-label">{selectedFiles.size} files selected</span>
            <span className="explorer-header-selection-dot">•</span>
            <span className="explorer-header-selection-size">{formatBytes(selectedSize)}</span>
          </div>
          {onContinue && (
            <Button variant="primary" size="sm" onClick={onContinue} className="explorer-btn-next">
              Finish Review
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
            >
              <details className="failure-details">
                <summary>Show details</summary>
                <ul>
                  {deleteResult.failed.slice(0, 10).map((msg, i) => (
                    <li key={i}>{msg}</li>
                  ))}
                  {deleteResult.failed.length > 10 && (
                    <li>...and {deleteResult.failed.length - 10} more</li>
                  )}
                </ul>
              </details>
            </Banner>
          )}
        </>
      )}

      {/* File Explorer */}
      <div className="large-files-explorer">
        {/* Summary Header */}
        <div className="explorer-col-header large-files-column-header">
          <div className="summary-stats">
            <span className="summary-count">{largeFilesResult.total_count} files</span>
            <span className="summary-total">Total: {formatBytes(largeFilesResult.total_size)}</span>
          </div>
          <div className="summary-actions">
            <label className="sort-label">Sort by:</label>
            <div className="sort-dropdown">
              <select 
                value={`${sortField}-${sortDirection}`}
                onChange={handleSortChange}
              >
                <option value="size-desc">Size (Largest)</option>
                <option value="size-asc">Size (Smallest)</option>
                <option value="accessed-desc">Accessed (Newest)</option>
                <option value="accessed-asc">Accessed (Oldest)</option>
                <option value="name-asc">Name (A-Z)</option>
                <option value="name-desc">Name (Z-A)</option>
              </select>
              <ChevronDown size={14} className="sort-dropdown-icon" />
            </div>
          </div>
        </div>

        {/* Files List */}
        <div className="large-files-list" {...listContainerProps}>
        {largeFilesResult.files.length === 0 ? (
          <EmptyState
            icon={<Sparkles size={48} />}
            title="No Large Files Found"
            description="No files larger than 100 MB were found."
          />
        ) : (
          <>
            {/* Table Header */}
            <div className="explorer-table-header large-files-header">
              <div className="large-files-header-checkbox">Delete</div>
              <div className="large-files-header-icon"></div>
              <div className="large-files-header-info">File</div>
              <div className="large-files-header-date">Created</div>
              <div className="large-files-header-date">Accessed</div>
              <div className="large-files-header-size">Size</div>
            </div>
            {sortedFiles.map((file, index) => {
              const rowProps = getRowProps(index);
              return (
              <div
                key={file.path}
                className={`explorer-row large-file-row ${selectedFiles.has(file.path) ? 'selected' : ''} ${rowProps.className}`}
                ref={rowProps.ref}
                onClick={() => { rowProps.onClick(); onToggleFile(file.path); }}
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
                    checked={selectedFiles.has(file.path)}
                    onChange={() => onToggleFile(file.path)}
                    size="sm"
                  />
                </div>
                <div className="explorer-cell-icon large-file-icon">
                  {file.icon.startsWith('data:') ? (
                    <img src={file.icon} alt="" className="file-icon-img" />
                  ) : (
                    file.icon
                  )}
                </div>
                <div className="explorer-cell-info">
                  <ScrollText className="explorer-cell-name">{file.name}</ScrollText>
                  <ScrollText className="explorer-cell-path large-file-path">{file.path}</ScrollText>
                </div>
                <div className="explorer-cell-date">{file.created}</div>
                <div className="explorer-cell-date">{file.last_accessed}</div>
                <div className="large-file-size">{file.size_formatted}</div>
              </div>
              );
            })}
          </>
        )}
        </div>
      </div>

      <ContextMenu menu={contextMenu} onClose={closeContextMenu} />
    </div>
  );
}

export default LargeFilesPage;
