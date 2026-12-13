import { useEffect } from "react";
import {
  Trash2,
  Copy,
  FileWarning,
  Sparkles,
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Check,
} from "lucide-react";
import type {
  ScanEverythingState,
  DeleteResult,
  SizeWithUnit,
  SectionCleanupState,
} from "../types";
import { formatBytes, formatSizeWithUnit } from "../utils";
import { createLogger } from "../logger";
import { Banner, Button, Spinner, ProgressBar } from "@vulpes/index";
import "../styles/ScanEverything.css";

const log = createLogger("ScanEverything");

// Truncate path in the middle to fit within maxLength characters
// Keeps both the root and filename visible — more informative than end-truncation
const truncatePathMiddle = (path: string, maxLength: number = 50): string => {
  if (path.length <= maxLength) return path;
  const ellipsis = "\u2026";
  const availableLength = maxLength - ellipsis.length;
  const startLength = Math.floor(availableLength * 0.35);
  const endLength = availableLength - startLength;
  return path.slice(0, startLength) + ellipsis + path.slice(-endLength);
};

type DetailView = "summary" | "junk" | "duplicates" | "large-files";

// Review flow order: Junk → Duplicates → Large Files
export const REVIEW_STEPS: DetailView[] = ["junk", "duplicates", "large-files"];

// Format number with locale-appropriate separators (commas)
const formatNumber = (num: number): string => {
  return num.toLocaleString();
};

interface ScanEverythingPageProps {
  scanEverything: ScanEverythingState;
  deleteResult: DeleteResult | null;
  error: string | null;
  isDeleting: boolean;
  largeFilesMinSize: SizeWithUnit | undefined;
  reviewedSections: Set<string>;
  sectionCleanup: SectionCleanupState;
  onBack: () => void;
  onStartReview: () => void;
  onSetActiveDetailView: (view: DetailView) => void;
  onCleanAll: () => Promise<void>;
}

export function ScanEverythingPage({
  scanEverything,
  deleteResult,
  error,
  isDeleting,
  largeFilesMinSize,
  reviewedSections,
  sectionCleanup,
  onBack,
  onStartReview,
  onSetActiveDetailView,
  onCleanAll,
}: ScanEverythingPageProps) {
  useEffect(() => {
    log.info("Smart Scan results page viewed");
  }, []);

  const {
    junkResult: seJunkResult,
    largeFilesResult: seLargeFilesResult,
    duplicatesResult: seDuplicatesResult,
    phase,
    selectedJunkItems,
    selectedDuplicates,
    selectedLargeFiles,
  } = scanEverything;

  // Determine which items are still loading (result-based: each section loads independently)
  const isScanning = phase === "scanning";
  const isJunkLoading = isScanning && !seJunkResult;
  const isDuplicatesLoading = isScanning && !seDuplicatesResult;
  const isLargeFilesLoading = isScanning && !seLargeFilesResult;
  const isComplete = phase === "complete";

  // Calculate totals - use backend's total_files which counts all files inside folders
  // This gives the accurate count of files that will be deleted
  const totalJunkFiles = seJunkResult?.total_files || 0;
  const totalJunkSize = seJunkResult?.total_size || 0;
  const totalLargeFilesCount = seLargeFilesResult?.total_count || 0;
  const totalDuplicatesWasted = seDuplicatesResult?.total_wasted_space || 0;
  const totalDuplicatesCount = seDuplicatesResult?.total_duplicates || 0;

  // Calculate selected sizes
  const selectedJunkCategoriesSet = new Set(scanEverything.selectedJunkCategories);
  const selectedJunkItemsSet = new Set(selectedJunkItems);
  
  let selectedJunkSize = 0;
  let selectedJunkCount = 0;  // Actual file count (includes files inside folders)
  const countedJunkPaths = new Set<string>();
  
  seJunkResult?.categories.forEach(cat => {
    if (selectedJunkCategoriesSet.has(cat.id)) {
      cat.items.forEach(item => {
        if (!countedJunkPaths.has(item.path)) {
          selectedJunkSize += item.size;
          selectedJunkCount += item.file_count;  // Use actual file count
          countedJunkPaths.add(item.path);
        }
      });
    }
  });
  
  seJunkResult?.categories.forEach(cat => {
    cat.items.forEach(item => {
      if (selectedJunkItemsSet.has(item.path) && !countedJunkPaths.has(item.path)) {
        selectedJunkSize += item.size;
        selectedJunkCount += item.file_count;  // Use actual file count
        countedJunkPaths.add(item.path);
      }
    });
  });

  const selectedDuplicatesSet = new Set(selectedDuplicates);
  const selectedDuplicatesSize = seDuplicatesResult?.groups.reduce((sum, group) => {
    return sum + group.files.filter(f => selectedDuplicatesSet.has(f.path)).reduce((s, f) => s + f.size, 0);
  }, 0) || 0;
  const selectedDuplicatesCount = selectedDuplicates.length;

  const selectedLargeFilesSet = new Set(selectedLargeFiles);
  const selectedLargeFilesSize = seLargeFilesResult?.files.filter(f => selectedLargeFilesSet.has(f.path)).reduce((s, f) => s + f.size, 0) || 0;
  const selectedLargeFilesCount = selectedLargeFiles.length;
  
  // Large files only count toward cleanable space when user explicitly selects them
  const totalCleanableSpace = totalJunkSize + totalDuplicatesWasted + selectedLargeFilesSize;
  const selectedCleanableSpace = selectedJunkSize + selectedDuplicatesSize + selectedLargeFilesSize;

  const handleItemClick = (sectionId: string) => {
    onSetActiveDetailView(sectionId as DetailView);
  };

  // Items data
  const items = [
    {
      id: "junk" as const,
      icon: <Trash2 size={20} />,
      title: "Junk Files",
      color: "#EF4444",
      isLoading: isJunkLoading,
      isReviewed: reviewedSections.has("junk"),
      selectedCount: selectedJunkCount,
      selectedSize: selectedJunkSize,
      foundText: `${formatBytes(totalJunkSize)} across ${formatNumber(totalJunkFiles)} files`,
      cleanupStatus: sectionCleanup.junk.status,
      cleanupResult: sectionCleanup.junk.result,
      progress: scanEverything.junkProgress,
    },
    {
      id: "duplicates" as const,
      icon: <Copy size={20} />,
      title: "Duplicates",
      color: "#8B5CF6",
      isLoading: isDuplicatesLoading,
      isReviewed: reviewedSections.has("duplicates"),
      selectedCount: selectedDuplicatesCount,
      selectedSize: selectedDuplicatesSize,
      foundText: `${formatBytes(totalDuplicatesWasted)} wasted by ${formatNumber(totalDuplicatesCount)} files`,
      cleanupStatus: sectionCleanup.duplicates.status,
      cleanupResult: sectionCleanup.duplicates.result,
      progress: scanEverything.duplicatesProgress,
    },
    {
      id: "large-files" as const,
      icon: <FileWarning size={20} />,
      title: "Large Files",
      color: "#F59E0B",
      isLoading: isLargeFilesLoading,
      isReviewed: reviewedSections.has("large-files"),
      selectedCount: selectedLargeFilesCount,
      selectedSize: selectedLargeFilesSize,
      foundText: `${formatNumber(totalLargeFilesCount)} files over ${formatSizeWithUnit(largeFilesMinSize)}`,
      cleanupStatus: sectionCleanup["large-files"].status,
      cleanupResult: sectionCleanup["large-files"].result,
      progress: scanEverything.largeFilesProgress,
    },
  ];

  const totalItemsCount = 3;
  const reviewedCount = reviewedSections.size;
  const allReviewed = reviewedCount === totalItemsCount;
  const hasAnythingSelected = selectedJunkCount > 0 || selectedDuplicatesCount > 0 || selectedLargeFilesCount > 0;
  
  // Cleanup state
  const isAnyCleaning = sectionCleanup.junk.status === "cleaning" || 
                         sectionCleanup.duplicates.status === "cleaning" || 
                         sectionCleanup["large-files"].status === "cleaning";
  const isAnyDone = sectionCleanup.junk.status === "done" || 
                    sectionCleanup.duplicates.status === "done" || 
                    sectionCleanup["large-files"].status === "done";
  const cleanupComplete = !isAnyCleaning && isAnyDone;
  
  // Calculate total cleaned size from section results
  const totalCleanedSize = (sectionCleanup.junk.result?.deleted_size || 0) +
                           (sectionCleanup.duplicates.result?.deleted_size || 0) +
                           (sectionCleanup["large-files"].result?.deleted_size || 0);
  const totalFailedCount = (sectionCleanup.junk.result?.failed.length || 0) +
                           (sectionCleanup.duplicates.result?.failed.length || 0) +
                           (sectionCleanup["large-files"].result?.failed.length || 0);

  return (
    <div className="app scan-page">
      <header className="scan-header">
        <button className="back-chevron" onClick={onBack}>
          <ChevronLeft size={20} />
        </button>
        <div className="scan-header-title">
          <span>Smart Scan</span>
        </div>
      </header>

      <div className="scan-content">
        {error && (
          <Banner variant="error" title={error} />
        )}

        {/* Show top result notification only when not showing per-section results */}
        {deleteResult && !isDeleting && sectionCleanup.junk.status === "idle" && sectionCleanup.duplicates.status === "idle" && sectionCleanup["large-files"].status === "idle" && (
          <div className={`result-notification ${deleteResult.failed.length > 0 ? 'has-failures' : 'success'}`}>
            {deleteResult.deleted_count > 0 && (
              <div className="notification-success">
                <Sparkles size={16} />
                <span>Cleaned <strong>{formatBytes(deleteResult.deleted_size)}</strong></span>
              </div>
            )}
            {deleteResult.failed.length > 0 && (
              <div className="notification-warning">
                <AlertTriangle size={16} />
                <span>{formatNumber(deleteResult.failed.length)} items failed</span>
                <details className="failure-details">
                  <summary>Show details</summary>
                  <ul>
                    {deleteResult.failed.slice(0, 20).map((msg, i) => (
                      <li key={i}>{msg}</li>
                    ))}
                    {deleteResult.failed.length > 20 && (
                      <li className="more-items">...and {deleteResult.failed.length - 20} more</li>
                    )}
                  </ul>
                </details>
              </div>
            )}
          </div>
        )}

        {/* Hero Section */}
        <div className={`scan-hero ${isScanning ? 'scanning' : ''}`}>
          {isAnyCleaning ? (
            <div className="scan-hero-cleaning">
              <div className="scan-hero-cleaning-animation">
                <Spinner size="md" />
              </div>
              <div className="scan-hero-cleaning-text">
                <span className="scan-hero-found-value">Cleaning...</span>
              </div>
            </div>
          ) : cleanupComplete ? (
            <div className="scan-hero-complete">
              <div className="scan-hero-complete-icon">
                <Sparkles size={28} />
              </div>
              <div className="scan-hero-found">
                <span className="scan-hero-found-value">{formatBytes(totalCleanedSize)}</span>
                <span className="scan-hero-found-text"> cleaned!</span>
              </div>
              {totalFailedCount > 0 && (
                <div className="scan-hero-failures">
                  <AlertTriangle size={14} />
                  <span>{totalFailedCount} items failed</span>
                </div>
              )}
            </div>
          ) : isComplete ? (
            <>
              <div className="scan-hero-found">
                <span className="scan-hero-found-value">{formatBytes(totalCleanableSpace)}</span>
                <span className="scan-hero-found-text"> can be cleaned!</span>
              </div>
              <div className="scan-hero-selected">
                <span className="scan-hero-selected-value">{formatBytes(selectedCleanableSpace)}</span>
                <span className="scan-hero-selected-text"> selected</span>
              </div>
            </>
          ) : (
            <>
              <div className="scan-hero-found">
                <span className="scan-hero-found-value">Scanning...</span>
              </div>
              {totalCleanableSpace > 0 && (
                <div className="scan-hero-selected">
                  <span className="scan-hero-selected-value">{formatBytes(totalCleanableSpace)}</span>
                  <span className="scan-hero-selected-text"> found so far</span>
                </div>
              )}
            </>
          )}
        </div>

        {/* Item List */}
        <div className="scan-list">
          {items.map((item, index) => {
            const isCleaning = item.cleanupStatus === "cleaning";
            const isDone = item.cleanupStatus === "done" && item.cleanupResult;
            const hasFailures = isDone && item.cleanupResult && item.cleanupResult.failed.length > 0;
            const hasSuccess = isDone && item.cleanupResult && item.cleanupResult.deleted_count > 0;

            return (
              <button
                key={item.id}
                className={`scan-item ${item.isLoading ? 'scan-active' : ''} ${item.isReviewed ? 'reviewed' : ''} ${isCleaning ? 'cleaning' : ''} ${isDone ? 'cleanup-done' : ''} ${hasFailures ? 'has-failures' : ''}`}
                onClick={() => !item.isLoading && !isCleaning && handleItemClick(item.id)}
                disabled={item.isLoading || isCleaning}
                style={{ '--item-color': item.color, '--item-index': index } as React.CSSProperties}
              >
                <div className="scan-item-row">
                  <div className="scan-item-left">
                    <div className={`scan-item-icon ${isCleaning ? 'cleaning-pulse' : ''}`}>
                      {isCleaning ? (
                        <Spinner size="sm" />
                      ) : (
                        item.icon
                      )}
                      {item.isReviewed && !isCleaning && (
                        <div className="scan-item-check">
                          <Check size={12} />
                        </div>
                      )}
                    </div>
                    <div className="scan-item-info">
                      <span className="scan-item-title">{item.title}</span>
                      {item.isLoading ? (
                        <span className="scan-item-found">Scanning...</span>
                      ) : isCleaning ? (
                        <span className="scan-item-cleaning">
                          <span className="loading-dots">
                            <span></span><span></span><span></span>
                          </span>
                          Cleaning
                        </span>
                      ) : (
                        <span className="scan-item-found">{item.foundText}</span>
                      )}
                    </div>
                  </div>
                  {!item.isLoading && !isCleaning && (
                    <div className="scan-item-right">
                      {isDone && item.cleanupResult ? (
                        <div className="scan-item-result">
                          {hasSuccess && (
                            <span className="cleanup-success">
                              <Check size={14} />
                              {formatBytes(item.cleanupResult.deleted_size)}
                            </span>
                          )}
                          {hasFailures && (
                            <span className="cleanup-failed">
                              <AlertTriangle size={14} />
                              {item.cleanupResult.failed.length} failed
                            </span>
                          )}
                        </div>
                      ) : (
                        <>
                          <span className={`scan-item-selected ${item.selectedCount > 0 ? 'has-selection' : ''}`}>
                            {item.selectedSize > 0 ? formatBytes(item.selectedSize) : formatNumber(item.selectedCount)}
                          </span>
                          <span className="scan-item-label">Selected</span>
                        </>
                      )}
                    </div>
                  )}
                </div>
                {item.isLoading && (
                  <div className="scan-item-progress">
                    <div className="scan-item-progress-bar-row">
                      <ProgressBar
                        value={item.progress ? Math.min(item.progress.percent_complete, 99) : undefined}
                        indeterminate={!item.progress}
                        size="md"
                      />
                      <span className="scan-item-progress-percent">
                        {item.progress ? `${Math.min(Math.round(item.progress.percent_complete), 99)}%` : ''}
                      </span>
                    </div>
                    <span className="scan-item-progress-path">
                      {item.progress?.current_path ? truncatePathMiddle(item.progress.current_path, 50) : 'Initializing...'}
                    </span>
                  </div>
                )}
                {isCleaning && (
                  <div className="scan-item-loader cleaning">
                    <div className="loader-bar"></div>
                  </div>
                )}
              </button>
            );
          })}
        </div>

        {/* Action Button */}
        {isComplete && !isAnyCleaning && (
          <div className="clean-action">
            {cleanupComplete ? (
              <Button variant="primary" fullWidth icon={<Check size={18} />} onClick={onBack}>
                Done
              </Button>
            ) : reviewedCount === 0 ? (
              <Button variant="primary" fullWidth className="clean-action-btn" onClick={onStartReview}>
                Start Review
                <ChevronRight size={18} />
              </Button>
            ) : !allReviewed ? (
              <Button variant="primary" fullWidth className="clean-action-btn" onClick={onStartReview}>
                Continue Review
                <ChevronRight size={18} />
              </Button>
            ) : hasAnythingSelected ? (
              <Button
                variant="primary"
                fullWidth
                icon={<Sparkles size={18} />}
                onClick={onCleanAll}
                disabled={isDeleting}
                loading={isDeleting}
              >
                {isDeleting ? "Cleaning..." : `Clean ${formatBytes(selectedCleanableSpace)}`}
              </Button>
            ) : (
              <div className="all-clear-message">
                <Sparkles size={20} />
                <span>Nothing selected to clean</span>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default ScanEverythingPage;
