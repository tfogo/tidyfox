import { Search, Map as MapIcon, Trash2, ChevronLeft } from "lucide-react";
import { Spinner, ProgressBar, Code } from "@vulpes/index";
import type { TaskType, ScanProgress } from "../types";
import { formatBytes } from "../utils";

// Truncate path in the middle to fit within maxLength characters
function truncatePathMiddle(path: string, maxLength: number = 60): string {
  if (path.length <= maxLength) return path;

  const ellipsis = "…";
  const availableLength = maxLength - ellipsis.length;

  // Keep more of the end (filename) than the beginning
  const startLength = Math.floor(availableLength * 0.35);
  const endLength = availableLength - startLength;

  return path.slice(0, startLength) + ellipsis + path.slice(-endLength);
}

interface LoadingScreenProps {
  selectedTask: TaskType;
  scanProgress: string;
  explorerScanProgress: ScanProgress | null;
  onCancelExplorerScan: () => void;
}

export function LoadingScreen({
  selectedTask,
  scanProgress,
  explorerScanProgress,
  onCancelExplorerScan,
}: LoadingScreenProps) {
  let scanIcon: React.ReactNode = <Search size={32} />;
  let scanTitle = "Scanning your Mac...";

  if (selectedTask === "disk-explorer") {
    scanIcon = <MapIcon size={32} />;
    scanTitle = "Mapping Your Disk...";
  }

  // Special loading screen for disk explorer with progress
  if (selectedTask === "disk-explorer" && explorerScanProgress) {
    return (
      <div className="explorer-page app disk-explorer-app">
        <header className="explorer-header">
          <button className="back-chevron" onClick={onCancelExplorerScan}><ChevronLeft size={20} /></button>
          <div className="explorer-header-title">
            <span>Disk Explorer</span>
          </div>
        </header>
        <div className="loading-page explorer-loading">
          <p className="scan-title">{scanTitle}</p>
          <div className="explorer-progress">
            <ProgressBar value={Math.min(explorerScanProgress.percent_complete, 99)} />
            <span className="explorer-progress-percent">{Math.min(Math.round(explorerScanProgress.percent_complete), 99)}%</span>
          </div>
          <div className="explorer-progress-details">
            <p className="explorer-current-path">
              <span className="label">Scanning:</span>
              <Code block truncate className="path">{truncatePathMiddle(explorerScanProgress.current_file || explorerScanProgress.current_folder)}</Code>
            </p>
            <div className="explorer-stats">
              <span>{explorerScanProgress.folders_scanned.toLocaleString()} folders</span>
              <span>•</span>
              <span>{explorerScanProgress.files_scanned.toLocaleString()} files</span>
              <span>•</span>
              <span>{formatBytes(explorerScanProgress.bytes_scanned)}</span>
            </div>
          </div>
        </div>
      </div>
    );
  }
  
  // Standard loading screen
  return (
    <div className="app">
      <div className="loading-page">
        <div className="scan-animation">
          <div className="scan-circles">
            <div className="scan-circle scan-circle-1"></div>
            <div className="scan-circle scan-circle-2"></div>
            <div className="scan-circle scan-circle-3"></div>
          </div>
          <div className="scan-icon-center">{scanIcon}</div>
        </div>
        <p className="scan-title">{scanTitle}</p>
        <p className="scan-status">{scanProgress || "Initializing..."}</p>
        <div className="progress-bar">
          <div className="progress-bar-fill"></div>
        </div>
      </div>
    </div>
  );
}

interface DeletingScreenProps {}

export function DeletingScreen(_props: DeletingScreenProps) {
  return (
    <div className="app">
      <div className="loading-page">
        <div className="scan-animation">
          <div className="delete-animation"><Trash2 size={24} /></div>
        </div>
        <p className="scan-title">Cleaning up...</p>
        <p className="scan-status">Removing selected files</p>
      </div>
    </div>
  );
}

interface StartupScreenProps {}

export function StartupScreen(_props: StartupScreenProps) {
  return (
    <div className="app">
      <div className="loading-page">
        <Spinner size="lg" />
        <p>Starting TidyFox...</p>
      </div>
    </div>
  );
}

export default LoadingScreen;
