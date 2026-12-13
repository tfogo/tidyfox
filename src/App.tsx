import { useState, useEffect, useCallback, useMemo, useRef, startTransition } from "react";
import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import { getVersion } from "@tauri-apps/api/app";
import { createLogger } from "./logger";
import { PermissionScreen } from "./components/PermissionScreen";
import { SettingsPage } from "./components/SettingsPage";
import { LargeFilesPage } from "./components/LargeFilesPage";
import { DuplicatesPage } from "./components/DuplicatesPage";
import { JunkScannerPage } from "./components/JunkScannerPage";
import { DiskExplorerPage } from "./components/DiskExplorerPage";
import { ScanEverythingPage, REVIEW_STEPS } from "./components/ScanEverythingPage";
import { HomePage } from "./components/HomePage";
import { LoadingScreen, StartupScreen } from "./components/LoadingScreen";
import { useSettings } from "./hooks/useSettings";
import { buildBreadcrumbs, getParentPath } from "./lib/breadcrumbs";
import { findNodeByPath, mergeSubtree } from "./lib/treemapLayout";
import { setHomeWindowSize, setFullWindowSize } from "./lib/windowSize";
import { CheckCircle } from "lucide-react";
import { Modal, Button } from "@vulpes/index";
import "@vulpes/tokens/index.css";
import "./compat-tokens.css";
import "./App.css";
import "./styles/Home.css";
import "./styles/JunkScanner.css";
import "./styles/LargeFiles.css";
import "./styles/Duplicates.css";
import "./styles/DiskExplorer.css";
import "./styles/ScanEverything.css";
import "./styles/Settings.css";

// Import types, constants, and utilities
import {
  type JunkScanResult,
  type DeleteResult,
  type LargeFilesResult,
  type DuplicateScanResult,
  type DiskExplorerResult,
  type DiskVolume,
  type ScanProgress,
  type SmartScanProgress,
  type ScanEverythingState,
  type SectionCleanupState,
  type TaskType,
  type TreemapNode,
  type FileInfo,
} from "./types";
import { DEFAULT_SETTINGS } from "./constants";
import { sizeToMB, sizeToKB, filterProtectedPaths, formatBytes, pruneDeletedPaths } from "./utils";
import {
  getDemoDiskExplorerResult,
  getDemoJunkScanResult,
  getDemoLargeFilesResult,
  getDemoDuplicateScanResult,
  simulateDemoProgress,
  simulateDemoDelete,
  delay,
} from "./demoData";

const log = createLogger("App");

function App() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedTask, setSelectedTask] = useState<TaskType>(null);
  const [hasScanned, setHasScanned] = useState(false);
  const [hasFullDiskAccess, setHasFullDiskAccess] = useState<boolean | null>(null);
  const [checkingPermission, setCheckingPermission] = useState(true);
  const [activeHomeTab, setActiveHomeTab] = useState<"smart-scan" | "disk-explorer">("smart-scan");
  // Guards the one-time first-run Smart Scan (StrictMode runs mount effects twice).
  const firstRunScanStartedRef = useRef(false);

  // Scanning/cleanup state
  const [scanProgress, _setScanProgress] = useState<string>("");
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const [activeGroup, setActiveGroup] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteResult, setDeleteResult] = useState<DeleteResult | null>(null);
  const [showDeleteSuccess, setShowDeleteSuccess] = useState(false);
  const [deletionSummarySnapshot, setDeletionSummarySnapshot] = useState<{ selected: number; count: number; totalSize: number } | null>(null);

  // Disk explorer state
  const [diskExplorerResult, setDiskExplorerResult] = useState<DiskExplorerResult | null>(null);
  const [explorerScanProgress, setExplorerScanProgress] = useState<ScanProgress | null>(null);
  const [, setHoveredNode] = useState<TreemapNode | null>(null);
  const [selectedNode, setSelectedNode] = useState<TreemapNode | null>(null);
  const [selectedPath, setSelectedPath] = useState<string>("");  // Current path for breadcrumbs
  const hoverTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [availableVolumes, setAvailableVolumes] = useState<DiskVolume[]>([]);
  const [selectedVolume, setSelectedVolume] = useState<string>("home");
  const [scanCache, setScanCache] = useState<Record<string, DiskExplorerResult>>({});
  const [fileInfo, setFileInfo] = useState<FileInfo | null>(null);
  const [, setSubtreeLoading] = useState(false);

  // Mark for deletion state
  const [markedForDeletion, setMarkedForDeletion] = useState<Set<string>>(new Set());
  const [showDeleteConfirmation, setShowDeleteConfirmation] = useState(false);
  
  // Scan Everything state
  const [scanEverything, setScanEverything] = useState<ScanEverythingState>({
    phase: "idle",
    junkResult: null,
    largeFilesResult: null,
    duplicatesResult: null,
    activeDetailView: "summary",
    reviewedSections: [],
    selectedJunkCategories: [],
    selectedJunkItems: [],
    selectedDuplicates: [],
    selectedLargeFiles: [],
    junkProgress: null,
    duplicatesProgress: null,
    largeFilesProgress: null,
  });
  
  // Per-section cleanup state for Smart Scan
  const initialCleanupState: SectionCleanupState = {
    junk: { status: "idle", result: null },
    duplicates: { status: "idle", result: null },
    "large-files": { status: "idle", result: null },
  };
  const [sectionCleanup, setSectionCleanup] = useState<SectionCleanupState>(initialCleanupState);

  // Settings state and handlers
  const { settings, showSettings, setShowSettings, isDevMode, updateSettings } = useSettings();


  // Load cached scan data when caching is enabled
  useEffect(() => {
    if (settings.general.cacheEnabled) {
      try {
        const cached = localStorage.getItem('tidyfox_scan_cache');
        if (cached) {
          const parsed = JSON.parse(cached);
          setScanCache(parsed);
          log.debug(`Loaded scan cache from localStorage: ${Object.keys(parsed).join(', ')}`);
        }
      } catch (e) {
        console.error('Failed to load scan cache:', e);
      }
    }
  }, [settings.general.cacheEnabled]);

  // Auto-select junk files when junk scan completes (only safe categories)
  useEffect(() => {
    if (scanEverything.junkResult && scanEverything.selectedJunkCategories.length === 0) {
      setScanEverything(prev => {
        if (!prev.junkResult) return prev;
        // Auto-select only categories marked as safe_to_delete AND that have items
        const autoSelectedJunkCategories = prev.junkResult.categories
          .filter(c => c.safe_to_delete && c.items.length > 0 && c.size > 0)
          .map(c => c.id);
        // Auto-select all items from safe categories only
        const autoSelectedJunkItems = prev.junkResult.categories
          .filter(c => c.safe_to_delete && c.items.length > 0 && c.size > 0)
          .flatMap(c => c.items.map(item => item.path));
        
        return {
          ...prev,
          selectedJunkCategories: autoSelectedJunkCategories,
          selectedJunkItems: autoSelectedJunkItems,
        };
      });
    }
  }, [scanEverything.junkResult, scanEverything.selectedJunkCategories.length]);


  // Debounced hover handler to prevent jumpy tooltips when moving between blocks
  const handlePlotlyHover = useCallback((node: TreemapNode) => {
    // Clear any pending hover update
    if (hoverTimeoutRef.current) {
      clearTimeout(hoverTimeoutRef.current);
    }
    // Only show tooltip after a brief delay (200ms)
    hoverTimeoutRef.current = setTimeout(() => {
      setHoveredNode(node);
    }, 200);
  }, []);

  const handlePlotlyUnhover = useCallback(() => {
    // Clear any pending hover update
    if (hoverTimeoutRef.current) {
      clearTimeout(hoverTimeoutRef.current);
      hoverTimeoutRef.current = null;
    }
    setHoveredNode(null);
  }, []);

  // Build breadcrumbs from the selected path
  const treemapBreadcrumbs = useMemo(() => {
    const rootInfo = diskExplorerResult 
      ? { name: diskExplorerResult.root.name, path: diskExplorerResult.root.path }
      : null;
    log.debug(`[Breadcrumbs] Building - selectedPath: ${selectedPath}`);
    const crumbs = buildBreadcrumbs(selectedPath, rootInfo);
    log.debug(`[Breadcrumbs] Result: ${crumbs.map(c => c.name).join(' > ')}`);
    return crumbs;
  }, [selectedPath, diskExplorerResult]);

  // Fetch file info when a node is selected, or fall back to root info.
  // We use get_file_info for metadata (dates, extension, item_count) but override
  // the size with the treemap node's block-based size to stay consistent with the treemap.
  // get_directory_size uses metadata.len() (logical size) which over-counts on APFS
  // due to clones/hard links, while the treemap uses metadata.blocks()*512 (disk usage).
  useEffect(() => {
    const treemapNode = selectedNode ?? diskExplorerResult?.root ?? null;
    const path = treemapNode?.path;
    if (!path) {
      setFileInfo(null);
      return;
    }
    // Synthetic entries like "[small items]" don't exist on disk
    if (path.endsWith("/[small items]") || path.endsWith("/[small files]")) {
      setFileInfo({
        name: treemapNode.name,
        path: treemapNode.path,
        size: treemapNode.size,
        size_formatted: treemapNode.size_formatted,
        is_dir: false,
        file_type: "",
        modified: null,
        created: null,
        last_accessed: null,
        item_count: null,
      });
      return;
    }
    // When no node is explicitly selected, use the root's precomputed data
    // to avoid an expensive recursive directory walk of the entire home dir
    if (!selectedNode) {
      const rootNode = diskExplorerResult?.root;
      if (!rootNode) { setFileInfo(null); return; }
      setFileInfo({
        name: rootNode.name,
        path: rootNode.path,
        size: rootNode.size,
        size_formatted: rootNode.size_formatted,
        is_dir: rootNode.is_dir,
        file_type: "",
        modified: null,
        created: null,
        last_accessed: null,
        item_count: rootNode.total_files + rootNode.total_folders,
      });
      return;
    }
    invoke<FileInfo>("get_file_info", { path })
      .then((info) => {
        // Override size with treemap's block-based value
        info.size = treemapNode.size;
        info.size_formatted = treemapNode.size_formatted;
        setFileInfo(info);
      })
      .catch(() => setFileInfo(null));
  }, [selectedNode, diskExplorerResult]);

  // Click handler - update selected node and path for breadcrumbs
  const handleTreemapClick = useCallback((node: TreemapNode) => {
    log.debug(`[Treemap] Click - path: ${node.path}, name: ${node.name}, is_dir: ${node.is_dir}`);
    log.debug(`[Treemap] Current selectedPath: ${selectedPath}`);

    const rootPath = diskExplorerResult?.root?.path || '';

    // If clicking the current level, zoom out to parent
    if (node.path === selectedPath) {
      log.debug('[Treemap] Clicked current level - zooming out to parent');
      const parentPath = getParentPath(selectedPath, rootPath);
      log.debug(`[Treemap] Parent path: ${parentPath}`);
      startTransition(() => setSelectedPath(parentPath));
    } else if (node.is_dir) {
      // Check if this directory was depth-truncated (is_dir but no children)
      const treeNode = diskExplorerResult?.root
        ? findNodeByPath(diskExplorerResult.root, node.path)
        : null;

      if (treeNode && treeNode.is_dir && !treeNode.children) {
        log.debug(`[Treemap] Depth-truncated directory - lazy loading: ${node.path}`);
        setSubtreeLoading(true);
        startTransition(() => setSelectedPath(node.path));

        invoke<TreemapNode>("scan_subtree_for_explorer", {
          path: node.path,
          minSizeMb: sizeToMB(settings?.diskExplorer?.minFileSize),
          maxDepth: settings?.diskExplorer?.maxDepth ?? DEFAULT_SETTINGS.diskExplorer.maxDepth,
        })
          .then((subtree) => {
            log.debug(`[Treemap] Subtree loaded for: ${node.path}`);
            if (diskExplorerResult) {
              const newRoot = mergeSubtree(diskExplorerResult.root, node.path, subtree);
              const newResult = { ...diskExplorerResult, root: newRoot };
              setDiskExplorerResult(newResult);

              // Update scanCache so the merge persists during the session
              setScanCache((prev) => {
                if (prev[selectedVolume]) {
                  return { ...prev, [selectedVolume]: newResult };
                }
                return prev;
              });
            }
          })
          .catch((err) => {
            log.error(`[Treemap] Failed to load subtree: ${err}`);
          })
          .finally(() => {
            setSubtreeLoading(false);
          });
      } else {
        log.debug(`[Treemap] Clicked directory - setting path to: ${node.path}`);
        startTransition(() => setSelectedPath(node.path));
      }
    }

    setSelectedNode(node);
    setHoveredNode(null);
  }, [selectedPath, diskExplorerResult, settings, selectedVolume]);

  // Breadcrumb click - navigate to that level, or show info panel for current folder
  const handleBreadcrumbClick = useCallback((path: string) => {
    log.debug(`[Breadcrumb] Clicked: ${path}`);
    startTransition(() => setSelectedPath(path));
    if (diskExplorerResult) {
      const node = findNodeByPath(diskExplorerResult.root, path);
      setSelectedNode(node ?? null);
    } else {
      setSelectedNode(null);
    }
  }, [diskExplorerResult]);

  // Toggle mark for deletion
  const handleToggleMarkForDeletion = useCallback((path: string) => {
    setMarkedForDeletion(prev => {
      const next = new Set(prev);
      if (next.has(path)) {
        next.delete(path);
        // Also unmark any children that were individually marked
        const prefix = path + '/';
        for (const p of prev) {
          if (p.startsWith(prefix)) next.delete(p);
        }
      } else {
        next.add(path);
      }
      return next;
    });
  }, []);

  // Computed summary of marked items using pre-calculated file/folder counts from the backend
  const markedDeletionSummary = useMemo(() => {
    if (markedForDeletion.size === 0) return { selected: 0, count: 0, totalSize: 0 };
    let totalSize = 0;
    let totalCount = 0;
    const walk = (node: TreemapNode) => {
      if (markedForDeletion.has(node.path)) {
        totalSize += node.size;
        totalCount += node.total_files + node.total_folders;
        return; // Don't recurse — children are included in the counts
      }
      node.children?.forEach(walk);
    };
    if (diskExplorerResult) walk(diskExplorerResult.root);
    return { selected: markedForDeletion.size, count: totalCount, totalSize };
  }, [markedForDeletion, diskExplorerResult]);

  async function checkPermissionsOnStartup() {
    // Log version on startup
    try {
      const version = await getVersion();
      log.info(`TidyFox starting - version ${version}`);
    } catch (e) {
      log.warn("Could not get app version");
    }

    log.info("Checking permissions");
    setCheckingPermission(true);

    try {
      const hasAccess = await invoke<boolean>("check_full_disk_access");
      setHasFullDiskAccess(hasAccess);
      log.info(`Full Disk Access: ${hasAccess ? "granted" : "not granted"}`);
      if (hasAccess) {
        // isDevMode resolves asynchronously and is still false in this mount-time closure,
        // so resolve demo mode explicitly for the first-run scan.
        const devMode = await invoke<boolean>("is_dev_mode").catch(() => false);
        maybeStartFirstRunScan(devMode && settings.general.demoModeEnabled);
      }
    } catch (e) {
      log.error(`Failed to check permissions: ${e}`);
      setHasFullDiskAccess(false);
    } finally {
      setCheckingPermission(false);
    }
  }

  // Start one Smart Scan on first run (no "first run done" marker yet), then set the marker.
  function maybeStartFirstRunScan(demo?: boolean) {
    if (firstRunScanStartedRef.current) return;
    firstRunScanStartedRef.current = true;
    if (localStorage.getItem("tidyfox_first_run_done") === "true") return;
    localStorage.setItem("tidyfox_first_run_done", "true");
    log.info("First run: starting Smart Scan");
    void runScanEverything(demo === undefined ? undefined : { demo });
  }

  // Scan Everything function - runs all scans concurrently, showing results as each completes
  async function runScanEverything(options?: { demo?: boolean }) {
    log.info("Starting Scan Everything");

    setSelectedTask("scan-everything");
    setError(null);
    setHasScanned(true); // Show results page immediately
    
    // Reset state - all three scans start concurrently
    setScanEverything({
      phase: "scanning",
      junkResult: null,
      largeFilesResult: null,
      duplicatesResult: null,
      activeDetailView: "summary",
      reviewedSections: [],
      selectedJunkCategories: [],
      selectedJunkItems: [],
      selectedDuplicates: [],
      selectedLargeFiles: [],
      junkProgress: null,
      duplicatesProgress: null,
      largeFilesProgress: null,
    });

    // Demo mode: use mock data with staggered delays and simulated progress
    const useDemo = typeof options?.demo === "boolean" ? options.demo : (isDevMode && settings?.general?.demoModeEnabled);
    if (useDemo) {
      log.info("Demo mode: using mock scan everything data");

      // Simulate progress for demo mode
      const simulateProgress = (field: 'junkProgress' | 'duplicatesProgress' | 'largeFilesProgress', duration: number) => {
        const steps = 10;
        const interval = duration / steps;
        let step = 0;
        const timer = setInterval(() => {
          step++;
          setScanEverything(prev => ({
            ...prev,
            [field]: { current_path: `Scanning mock data... (${step * 10}%)`, percent_complete: step * 10 },
          }));
          if (step >= steps) clearInterval(timer);
        }, interval);
        return timer;
      };

      const junkTimer = simulateProgress('junkProgress', 400);
      const dupTimer = simulateProgress('duplicatesProgress', 700);
      const largeTimer = simulateProgress('largeFilesProgress', 500);

      const junkPromise = delay(500).then(() => {
        clearInterval(junkTimer);
        setScanEverything(prev => ({ ...prev, junkResult: getDemoJunkScanResult(), junkProgress: null }));
      });
      const dupPromise = delay(800).then(() => {
        clearInterval(dupTimer);
        setScanEverything(prev => ({ ...prev, duplicatesResult: getDemoDuplicateScanResult(), duplicatesProgress: null }));
      });
      const largePromise = delay(600).then(() => {
        clearInterval(largeTimer);
        setScanEverything(prev => ({ ...prev, largeFilesResult: getDemoLargeFilesResult(), largeFilesProgress: null }));
      });

      await Promise.all([junkPromise, dupPromise, largePromise]);
      setScanEverything(prev => ({ ...prev, phase: "complete" }));
      log.info("Demo mode: Scan Everything Complete");
      return;
    }

    // Set up progress listeners before starting scans
    const unlistenJunkProgress = await listen<SmartScanProgress>("junk_scan_progress", (event) => {
      setScanEverything(prev => ({ ...prev, junkProgress: event.payload }));
    });
    const unlistenDupProgress = await listen<SmartScanProgress>("duplicates_scan_progress", (event) => {
      setScanEverything(prev => ({ ...prev, duplicatesProgress: event.payload }));
    });
    const unlistenLargeProgress = await listen<SmartScanProgress>("large_files_scan_progress", (event) => {
      setScanEverything(prev => ({ ...prev, largeFilesProgress: event.payload }));
    });

    try {
      // Run all three scans concurrently — results pop in as each finishes
      log.info("Scan Everything: Starting all scans concurrently");

      const junkPromise = invoke<JunkScanResult>("scan_junk_files")
        .then(result => {
          setScanEverything(prev => ({ ...prev, junkResult: result, junkProgress: null }));
          log.info("Scan Everything: Junk scan complete");
        })
        .catch(e => log.error(`Failed to scan junk files: ${e}`));

      const dupPromise = invoke<DuplicateScanResult>("scan_duplicate_files", { minSizeKb: sizeToKB(settings?.duplicates?.minSize) })
        .then(result => {
          setScanEverything(prev => ({ ...prev, duplicatesResult: result, duplicatesProgress: null }));
          log.info("Scan Everything: Duplicates scan complete");
        })
        .catch(e => log.error(`Failed to scan duplicates: ${e}`));

      const largePromise = invoke<LargeFilesResult>("scan_large_files", { minSizeMb: sizeToMB(settings?.largeFiles?.minSize) })
        .then(result => {
          setScanEverything(prev => ({ ...prev, largeFilesResult: result, largeFilesProgress: null }));
          log.info("Scan Everything: Large files scan complete");
        })
        .catch(e => log.error(`Failed to scan large files: ${e}`));

      await Promise.all([junkPromise, dupPromise, largePromise]);
      setScanEverything(prev => ({ ...prev, phase: "complete" }));
      log.info("Scan Everything: All scans complete");
    } finally {
      // Clean up progress listeners
      unlistenJunkProgress();
      unlistenDupProgress();
      unlistenLargeProgress();
    }
  }

  // Disk explorer functions
  async function loadVolumes() {
    try {
      const volumes = await invoke<DiskVolume[]>("list_volumes");
      setAvailableVolumes(volumes);
    } catch (e) {
      console.error("Failed to load volumes:", e);
    }
  }

  async function runDiskExplorerScan(targetPath?: string, forceRescan: boolean = false) {
    const volumePath = targetPath || selectedVolume;
    log.info(`Starting disk explorer scan for: ${volumePath}`, forceRescan ? "forceRescan" : undefined);

    // Demo mode: return mock data with simulated progress
    if (isDevMode && settings?.general?.demoModeEnabled) {
      log.info("Demo mode: using mock disk explorer data");
      setLoading(true);
      setError(null);
      setDiskExplorerResult(null);
      
      await simulateDemoProgress(setExplorerScanProgress, 1500);
      
      const result = getDemoDiskExplorerResult();
      setDiskExplorerResult(result);
      setHasScanned(true);
      setLoading(false);
      setExplorerScanProgress(null);
      return;
    }
    
    // Check cache first (unless force rescan or caching disabled)
    if (!forceRescan && settings.general.cacheEnabled && scanCache[volumePath]) {
      log.debug(`Using cached scan data for: ${volumePath}`);
      setDiskExplorerResult(scanCache[volumePath]);
      setHasScanned(true);
      return;
    }
    
    setLoading(true);
    setError(null);
    setDiskExplorerResult(null);
    setExplorerScanProgress(null);
    setHomeWindowSize().catch(() => {});
    // Set up progress listener
    const unlisten = await listen<ScanProgress>("scan_progress", (event) => {
      setExplorerScanProgress(event.payload);
    });
    
    try {
      const result = await invoke<DiskExplorerResult>("scan_disk_for_explorer", {
        targetPath: volumePath,
        minSizeMb: sizeToMB(settings?.diskExplorer?.minFileSize),
        maxDepth: settings?.diskExplorer?.maxDepth ?? DEFAULT_SETTINGS.diskExplorer.maxDepth,
        forceRescan: forceRescan || !settings.general.cacheEnabled
      });
      // Clear progress and set result atomically (React 19 batches these)
      // This ensures a single transition: loading screen at ≤99% → treemap page
      setExplorerScanProgress(null);
      setDiskExplorerResult(result);
      setHasScanned(true);
      setLoading(false);

      // Then do non-rendering work: update cache when caching is enabled
      if (settings.general.cacheEnabled) {
        const newCache = { ...scanCache, [volumePath]: result };
        setScanCache(newCache);

        // Persist to localStorage
        try {
          localStorage.setItem('tidyfox_scan_cache', JSON.stringify(newCache));
          log.debug('Saved scan cache to localStorage');
        } catch (e) {
          log.error(`Failed to save scan cache: ${e}`);
        }
      }
    } catch (e) {
      const msg = String(e);
      if (msg.includes("cancelled")) {
        // Scan was cancelled by user — not an error to display
      } else {
        setError(msg);
      }
      setLoading(false);
      setExplorerScanProgress(null);
    } finally {
      unlisten();
    }
  }

  function goBack() {
    setHomeWindowSize().catch(() => {});
    setLoading(false);
    setHasScanned(false);
    setSelectedTask(null);
    setDeleteResult(null);
    setActiveCategory(null);
    setActiveGroup(null);
    setDiskExplorerResult(null);
    setExplorerScanProgress(null);
    setHoveredNode(null);
    setSelectedNode(null);
    setFileInfo(null);
    setMarkedForDeletion(new Set());
    setScanEverything({
      phase: "idle",
      junkResult: null,
      largeFilesResult: null,
      duplicatesResult: null,
      activeDetailView: "summary",
      reviewedSections: [],
      selectedJunkCategories: [],
      selectedJunkItems: [],
      selectedDuplicates: [],
      selectedLargeFiles: [],
      junkProgress: null,
      duplicatesProgress: null,
      largeFilesProgress: null,
    });
    setSectionCleanup(initialCleanupState);
  }

  // Scan Everything: Review flow helpers
  const getNextReviewStep = useCallback((): string | null => {
    const reviewedSet = new Set(scanEverything.reviewedSections);
    // Find the first unreviewed step
    for (const step of REVIEW_STEPS) {
      if (!reviewedSet.has(step)) {
        return step;
      }
    }
    return null; // All reviewed
  }, [scanEverything.reviewedSections]);

  const handleStartReview = useCallback(() => {
    const nextStep = getNextReviewStep();
    if (nextStep) {
      setScanEverything(prev => ({ ...prev, activeDetailView: nextStep as typeof prev.activeDetailView }));
      // Auto-select first junk category when entering junk view
      if (nextStep === "junk" && scanEverything.junkResult?.categories.length) {
        setActiveCategory(null);
      }
      // Auto-select first duplicates group when entering duplicates view
      if (nextStep === "duplicates" && scanEverything.duplicatesResult?.groups.length) {
        setActiveGroup(scanEverything.duplicatesResult.groups[0].id);
      }
    }
  }, [getNextReviewStep, scanEverything.junkResult, scanEverything.duplicatesResult]);

  const handleContinueReview = useCallback((currentStep: string) => {
    // Mark current step as reviewed
    const newReviewed = scanEverything.reviewedSections.includes(currentStep)
      ? scanEverything.reviewedSections
      : [...scanEverything.reviewedSections, currentStep];

    // Find next step
    const currentIndex = REVIEW_STEPS.indexOf(currentStep as typeof REVIEW_STEPS[number]);
    const nextStep = REVIEW_STEPS[currentIndex + 1] || null;

    if (nextStep) {
      // Go to next step
      setScanEverything(prev => ({
        ...prev,
        reviewedSections: newReviewed,
        activeDetailView: nextStep as typeof prev.activeDetailView,
      }));
      // Auto-select first junk category when entering junk view
      if (nextStep === "junk" && scanEverything.junkResult?.categories.length) {
        setActiveCategory(null);
      }
      // Auto-select first duplicates group when entering duplicates view
      if (nextStep === "duplicates" && scanEverything.duplicatesResult?.groups.length) {
        setActiveGroup(scanEverything.duplicatesResult.groups[0].id);
      }
    } else {
      // All done - return to summary
      setScanEverything(prev => ({
        ...prev,
        reviewedSections: newReviewed,
        activeDetailView: "summary",
      }));
    }
  }, [scanEverything.reviewedSections, scanEverything.junkResult, scanEverything.duplicatesResult]);

  const handleBackFromReview = useCallback((currentStep: string) => {
    // Mark as reviewed and go back to summary
    const newReviewed = scanEverything.reviewedSections.includes(currentStep)
      ? scanEverything.reviewedSections
      : [...scanEverything.reviewedSections, currentStep];
    
    setScanEverything(prev => ({
      ...prev,
      reviewedSections: newReviewed,
      activeDetailView: "summary",
    }));
  }, [scanEverything.reviewedSections]);

  // Scan Everything: Selection handlers for each section
  // Note: For junk, selectedCategories controls category-level selection, 
  // and selectedItems controls individual item selection.
  // When deleting, items from selected categories + individually selected items are deleted.
  const seToggleJunkCategory = useCallback((categoryId: string) => {
    setScanEverything(prev => {
      if (!prev.junkResult) return prev;
      
      const category = prev.junkResult.categories.find(c => c.id === categoryId);
      if (!category) return prev;
      
      const categoryFullySelected = prev.selectedJunkCategories.includes(categoryId);
      
      // Check if all items are individually selected
      const allItemsSelected = category.items.length > 0 && 
        category.items.every(item => prev.selectedJunkItems.includes(item.path));
      
      const nextCategories = new Set(prev.selectedJunkCategories);
      const nextItems = new Set(prev.selectedJunkItems);
      
      if (categoryFullySelected || allItemsSelected) {
        // Deselect: remove category and all its items
        nextCategories.delete(categoryId);
        category.items.forEach(item => nextItems.delete(item.path));
      } else {
        // Select all: add category, remove individual items (they're now covered by category)
        nextCategories.add(categoryId);
        category.items.forEach(item => nextItems.delete(item.path));
      }
      
      return { 
        ...prev, 
        selectedJunkCategories: Array.from(nextCategories),
        selectedJunkItems: Array.from(nextItems),
      };
    });
  }, []);

  const seToggleJunkItem = useCallback((itemPath: string) => {
    setScanEverything(prev => {
      if (!prev.junkResult) return prev;
      
      // Find which category this item belongs to
      const category = prev.junkResult.categories.find(c => 
        c.items.some(item => item.path === itemPath)
      );
      
      if (!category) return prev;
      
      const categorySelected = prev.selectedJunkCategories.includes(category.id);
      const itemSelected = prev.selectedJunkItems.includes(itemPath);
      
      // If category is selected and we're clicking an item, we need to:
      // 1. Remove the category from selected categories
      // 2. Add all OTHER items from that category to selected items
      if (categorySelected) {
        const nextCategories = prev.selectedJunkCategories.filter(id => id !== category.id);
        const nextItems = new Set(prev.selectedJunkItems);
        // Add all items from category except the one being toggled
        category.items.forEach(item => {
          if (item.path !== itemPath) {
            nextItems.add(item.path);
          }
        });
        return { 
          ...prev, 
          selectedJunkCategories: nextCategories,
          selectedJunkItems: Array.from(nextItems),
        };
      }
      
      // Normal toggle for individual items
      const nextItems = new Set(prev.selectedJunkItems);
      if (itemSelected) {
        nextItems.delete(itemPath);
      } else {
        nextItems.add(itemPath);
      }
      return { ...prev, selectedJunkItems: Array.from(nextItems) };
    });
  }, []);

  const seToggleDuplicate = useCallback((path: string) => {
    setScanEverything(prev => {
      const next = new Set(prev.selectedDuplicates);
      if (next.has(path)) {
        next.delete(path);
      } else {
        next.add(path);
      }
      return { ...prev, selectedDuplicates: Array.from(next) };
    });
  }, []);

  const seSelectDuplicatesByStrategy = useCallback((strategy: "all" | "newest" | "oldest") => {
    setScanEverything(prev => {
      if (!prev.duplicatesResult) return prev;
      
      if (strategy === "all") {
        return { ...prev, selectedDuplicates: [] };
      }
      
      const newSelection: string[] = [];
      for (const group of prev.duplicatesResult.groups) {
        // Files are sorted by date_added_timestamp (oldest first, newest last)
        const sortedFiles = [...group.files].sort((a, b) => a.date_added_timestamp - b.date_added_timestamp);
        
        if (strategy === "newest") {
          // Keep newest (last in sorted array), select all others
          for (let i = 0; i < sortedFiles.length - 1; i++) {
            newSelection.push(sortedFiles[i].path);
          }
        } else {
          // Keep oldest (first in sorted array), select all others
          for (let i = 1; i < sortedFiles.length; i++) {
            newSelection.push(sortedFiles[i].path);
          }
        }
      }
      return { ...prev, selectedDuplicates: newSelection };
    });
  }, []);

  const seSelectDuplicateGroupByStrategy = useCallback((groupId: string, strategy: "all" | "newest" | "oldest") => {
    setScanEverything(prev => {
      if (!prev.duplicatesResult) return prev;
      
      const group = prev.duplicatesResult.groups.find(g => g.id === groupId);
      if (!group) return prev;
      
      const next = new Set(prev.selectedDuplicates);
      // First, remove all files from this group from selection
      for (const file of group.files) {
        next.delete(file.path);
      }
      
      // If "all", just clear this group's selections (already done above)
      if (strategy === "all") {
        return { ...prev, selectedDuplicates: Array.from(next) };
      }
      
      // Files are sorted by date_added_timestamp (oldest first, newest last)
      const sortedFiles = [...group.files].sort((a, b) => a.date_added_timestamp - b.date_added_timestamp);
      
      if (strategy === "newest") {
        // Keep newest (last in sorted array), select all others
        for (let i = 0; i < sortedFiles.length - 1; i++) {
          next.add(sortedFiles[i].path);
        }
      } else {
        // Keep oldest (first in sorted array), select all others
        for (let i = 1; i < sortedFiles.length; i++) {
          next.add(sortedFiles[i].path);
        }
      }
      return { ...prev, selectedDuplicates: Array.from(next) };
    });
  }, []);

  const seToggleLargeFile = useCallback((path: string) => {
    setScanEverything(prev => {
      const next = new Set(prev.selectedLargeFiles);
      if (next.has(path)) {
        next.delete(path);
      } else {
        next.add(path);
      }
      return { ...prev, selectedLargeFiles: Array.from(next) };
    });
  }, []);

  // Scan Everything: Clean All handler - deletes selected items section by section
  const handleScanEverythingCleanAll = useCallback(async () => {
    const {
      junkResult: seJunkResult,
      selectedJunkCategories: seSelectedJunkCategories,
      selectedJunkItems: seSelectedJunkItems,
      selectedDuplicates: seSelectedDuplicates,
      selectedLargeFiles: seSelectedLargeFiles,
    } = scanEverything;
    
    // Collect junk paths: items from selected categories + individually selected items
    const junkPaths: string[] = [];
    const selectedCats = new Set(seSelectedJunkCategories);
    
    seJunkResult?.categories.forEach(category => {
      if (selectedCats.has(category.id)) {
        category.items.forEach(item => {
          if (!junkPaths.includes(item.path)) {
            junkPaths.push(item.path);
          }
        });
      }
    });
    seSelectedJunkItems.forEach(path => {
      if (!junkPaths.includes(path)) {
        junkPaths.push(path);
      }
    });
    
    const hasJunk = junkPaths.length > 0;
    const hasDuplicates = seSelectedDuplicates.length > 0;
    const hasLargeFiles = seSelectedLargeFiles.length > 0;
    
    if (!hasJunk && !hasDuplicates && !hasLargeFiles) return;
    
    setIsDeleting(true);
    setError(null);
    setDeleteResult(null);
    
    // Reset section cleanup state
    setSectionCleanup({
      junk: { status: hasJunk ? "cleaning" : "idle", result: null },
      duplicates: { status: hasDuplicates ? "cleaning" : "idle", result: null },
      "large-files": { status: hasLargeFiles ? "cleaning" : "idle", result: null },
    });
    
    let totalResult: DeleteResult = { deleted_count: 0, deleted_size: 0, failed: [] };
    
    // Check if in demo mode
    const isDemoMode = isDevMode && settings?.general?.demoModeEnabled;
    
    try {
      // Clean junk files
      if (hasJunk) {
        try {
          // Calculate junk size for demo
          const junkSize = seJunkResult?.categories
            .filter(c => seSelectedJunkCategories.includes(c.id))
            .reduce((sum, c) => sum + c.size, 0) || 0;
          
          const safePaths = filterProtectedPaths(junkPaths);
          const junkResult = isDemoMode
            ? await simulateDemoDelete(safePaths, junkSize, 600)
            : await invoke<DeleteResult>("delete_files", { paths: safePaths });
          setSectionCleanup(prev => ({
            ...prev,
            junk: { status: "done", result: junkResult },
          }));
          totalResult.deleted_count += junkResult.deleted_count;
          totalResult.deleted_size += junkResult.deleted_size;
          totalResult.failed.push(...junkResult.failed);
        } catch (e) {
          setSectionCleanup(prev => ({
            ...prev,
            junk: { status: "done", result: { deleted_count: 0, deleted_size: 0, failed: [String(e)] } },
          }));
        }
      }
      
      // Clean duplicates
      if (hasDuplicates) {
        try {
          // Calculate duplicates size for demo
          const dupSize = scanEverything.duplicatesResult?.groups
            .flatMap(g => g.files)
            .filter(f => seSelectedDuplicates.includes(f.path))
            .reduce((sum, f) => sum + f.size, 0) || 0;
          
          const safeDupPaths = filterProtectedPaths(seSelectedDuplicates);
          const dupResult = isDemoMode
            ? await simulateDemoDelete(safeDupPaths, dupSize, 500)
            : await invoke<DeleteResult>("delete_files", { paths: safeDupPaths });
          setSectionCleanup(prev => ({
            ...prev,
            duplicates: { status: "done", result: dupResult },
          }));
          totalResult.deleted_count += dupResult.deleted_count;
          totalResult.deleted_size += dupResult.deleted_size;
          totalResult.failed.push(...dupResult.failed);
        } catch (e) {
          setSectionCleanup(prev => ({
            ...prev,
            duplicates: { status: "done", result: { deleted_count: 0, deleted_size: 0, failed: [String(e)] } },
          }));
        }
      }
      
      // Clean large files
      if (hasLargeFiles) {
        try {
          // Calculate large files size for demo
          const largeSize = scanEverything.largeFilesResult?.files
            .filter(f => seSelectedLargeFiles.includes(f.path))
            .reduce((sum, f) => sum + f.size, 0) || 0;
          
          const safeLargePaths = filterProtectedPaths(seSelectedLargeFiles);
          const largeResult = isDemoMode
            ? await simulateDemoDelete(safeLargePaths, largeSize, 400)
            : await invoke<DeleteResult>("delete_files", { paths: safeLargePaths });
          setSectionCleanup(prev => ({
            ...prev,
            "large-files": { status: "done", result: largeResult },
          }));
          totalResult.deleted_count += largeResult.deleted_count;
          totalResult.deleted_size += largeResult.deleted_size;
          totalResult.failed.push(...largeResult.failed);
        } catch (e) {
          setSectionCleanup(prev => ({
            ...prev,
            "large-files": { status: "done", result: { deleted_count: 0, deleted_size: 0, failed: [String(e)] } },
          }));
        }
      }
      
      setDeleteResult(totalResult);

      // Clear selections since items are now deleted
      setScanEverything(prev => ({
        ...prev,
        selectedJunkCategories: [],
        selectedJunkItems: [],
        selectedDuplicates: [],
        selectedLargeFiles: [],
      }));
      
      // Note: We don't auto-rescan so user can see per-section results.
      // They can go back and start a new scan if they want fresh data.
    } catch (e) {
      setError(String(e));
    } finally {
      setIsDeleting(false);
    }
  }, [scanEverything]);

  // Handle "Delete All" click - show confirmation
  const handleDeleteMarked = useCallback(() => {
    if (markedForDeletion.size === 0) return;
    setShowDeleteConfirmation(true);
  }, [markedForDeletion]);

  // Confirm and execute deletion
  const handleConfirmDelete = useCallback(async () => {
    setShowDeleteConfirmation(false);
    const paths = filterProtectedPaths(Array.from(markedForDeletion));
    if (paths.length === 0) return;

    setIsDeleting(true);
    setError(null);
    setDeleteResult(null);

    const isDemoMode = isDevMode && settings?.general?.demoModeEnabled;

    try {
      const result = isDemoMode
        ? await simulateDemoDelete(paths, markedDeletionSummary.totalSize, 600)
        : await invoke<DeleteResult>("delete_files", { paths });

      setDeleteResult(result);

      // Save summary before clearing, then show success modal
      setDeletionSummarySnapshot({ ...markedDeletionSummary });

      // Prune deleted paths from the tree instead of rescanning
      if (diskExplorerResult) {
        const pruned = pruneDeletedPaths(diskExplorerResult, markedForDeletion);
        setDiskExplorerResult(pruned);
      }

      setMarkedForDeletion(new Set());
      setSelectedNode(null);
      setFileInfo(null);
      setShowDeleteSuccess(true);
    } catch (e) {
      setError(String(e));
    } finally {
      setIsDeleting(false);
    }
  }, [markedForDeletion, markedDeletionSummary, isDevMode, settings, selectedVolume]);

  useEffect(() => {
    checkPermissionsOnStartup();
  }, []);

  // Resize window to near-fullscreen when disk explorer or scan detail views are shown
  useEffect(() => {
    const showingDiskExplorer = hasScanned && diskExplorerResult && selectedTask === "disk-explorer";
    const detailView = scanEverything.activeDetailView;
    const showingDetailView = selectedTask === "scan-everything" && !!detailView && detailView !== "summary";
    if (showingDiskExplorer || showingDetailView) {
      setFullWindowSize().catch(() => {});
    } else if (selectedTask === "scan-everything" && (!detailView || detailView === "summary") && scanEverything.phase !== "idle") {
      setHomeWindowSize().catch(() => {});
    }
  }, [hasScanned, diskExplorerResult, selectedTask, scanEverything.activeDetailView, scanEverything.phase]);

  // Delete confirmation dialog
  const deleteConfirmationDialog = (
    <Modal
      open={showDeleteConfirmation}
      onClose={() => setShowDeleteConfirmation(false)}
      title={`Delete ${markedDeletionSummary.selected} ${markedDeletionSummary.selected === 1 ? 'item' : 'items'}?`}
      actions={
        <>
          <Button variant="secondary" onClick={() => setShowDeleteConfirmation(false)}>Cancel</Button>
          <Button variant="danger" onClick={handleConfirmDelete}>Delete Permanently</Button>
        </>
      }
    >
      <p>
        <strong>{markedDeletionSummary.count.toLocaleString()} {markedDeletionSummary.count === 1 ? 'item' : 'items'}</strong> totalling <strong>{formatBytes(markedDeletionSummary.totalSize)}</strong> will be permanently deleted.
        <br />
        This action cannot be undone.
      </p>
    </Modal>
  );

  // Delete success modal
  const dismissDeleteSuccess = () => {
    setShowDeleteSuccess(false);
    setDeleteResult(null);
    setDeletionSummarySnapshot(null);
  };
  const deleteSuccessModal = (
    <Modal
      open={showDeleteSuccess && !!deleteResult && !!deletionSummarySnapshot}
      onClose={dismissDeleteSuccess}
      title="Space Recovered!"
      className="delete-success-modal"
      actions={<Button variant="secondary" onClick={dismissDeleteSuccess}>Done</Button>}
    >
      {deleteResult && deletionSummarySnapshot && (
        <div className="delete-success-body">
          <div className="delete-success-icon"><CheckCircle size={40} /></div>
          <div className="delete-success-size">{formatBytes(deleteResult.deleted_size)}</div>
          <div className="delete-success-label">
            freed from {deletionSummarySnapshot.count.toLocaleString()} {deletionSummarySnapshot.count === 1 ? 'item' : 'items'}
          </div>
          {deleteResult.failed.length > 0 && (
            <div className="delete-success-failures">
              {deleteResult.failed.length} {deleteResult.failed.length === 1 ? 'item' : 'items'} could not be deleted.
            </div>
          )}
        </div>
      )}
    </Modal>
  );

  // Show loading while checking
  if (checkingPermission) {
    return <StartupScreen />;
  }

  // Show Full Disk Access request screen if not granted
  if (!hasFullDiskAccess) {
    return (
      <PermissionScreen
        onPermissionGranted={() => {
          setHasFullDiskAccess(true);
          maybeStartFirstRunScan();
        }}
      />
    );
  }

  // Render Settings View (accessible from any page via menu/shortcut)
  if (showSettings) {
    return (
      <>
        <SettingsPage
          onBack={() => {
            setShowSettings(false);
          }}
          settings={settings}
          onSettingsChange={updateSettings}
          isDevMode={isDevMode}
          onClearCache={() => {
            setScanCache({});
            localStorage.removeItem('tidyfox_scan_cache');
          }}
        />
      </>
    );
  }

  // Show scanning state
  if (loading) {
      return (
      <LoadingScreen
        selectedTask={selectedTask}
        scanProgress={scanProgress}
        explorerScanProgress={explorerScanProgress}
        onCancelExplorerScan={async () => {
              // Signal Rust to stop scanning before updating UI
              await invoke("cancel_explorer_scan");
              // If we have cached data for this volume, go back to showing it
              // Otherwise go back to home
              if (scanCache[selectedVolume]) {
                setLoading(false);
                setExplorerScanProgress(null);
                setDiskExplorerResult(scanCache[selectedVolume]);
                setHasScanned(true);
              } else {
                goBack();
              }
        }}
      />
    );
  }

  // Show disk explorer results
  if (hasScanned && diskExplorerResult && selectedTask === "disk-explorer") {
    return (
      <>
        <DiskExplorerPage
          diskExplorerResult={diskExplorerResult}
          availableVolumes={availableVolumes}
          selectedVolume={selectedVolume}
          selectedNode={selectedNode}
          breadcrumbs={treemapBreadcrumbs}
          error={error}
          onBack={goBack}
          onVolumeChange={(volume) => {
            setSelectedVolume(volume);
            setSelectedNode(null);
            setSelectedPath("");  // Reset breadcrumbs
            setMarkedForDeletion(new Set());
            runDiskExplorerScan(volume);
          }}
          onRescan={() => {
            setSelectedNode(null);
            setSelectedPath("");  // Reset breadcrumbs
            setMarkedForDeletion(new Set());
            runDiskExplorerScan(selectedVolume, true);
          }}
          onPlotlyHover={handlePlotlyHover}
          onPlotlyUnhover={handlePlotlyUnhover}
          onTreemapClick={handleTreemapClick}
          onBreadcrumbClick={handleBreadcrumbClick}
          selectedPath={selectedPath}
          fileInfo={fileInfo}
          onDeselectNode={() => setSelectedNode(null)}
          onRevealInFinder={async (path) => {
            try {
              // For "X small items" entries, reveal the parent folder instead
              let revealPath = path;
              if (path.endsWith("/[small items]") || path.endsWith("/[small files]")) {
                revealPath = path.replace("/[small items]", "").replace("/[small files]", "");
              }
              log.info("Revealing in Finder:", revealPath);
              await invoke("reveal_in_finder", { path: revealPath });
            } catch (err) {
              log.error(`Failed to reveal in Finder: ${path} - ${err}`);
              console.error("Failed to reveal in Finder:", path, err);
            }
          }}
          showDebugPanel={isDevMode && (settings?.diskExplorer?.showDebugPanel ?? false)}
          markedForDeletion={markedForDeletion}
          markedDeletionSummary={markedDeletionSummary}
          onToggleMarkForDeletion={handleToggleMarkForDeletion}
          onClearMarkedForDeletion={() => setMarkedForDeletion(new Set())}
          onDeleteMarked={handleDeleteMarked}
          isDeleting={isDeleting}
        />
        {deleteConfirmationDialog}
        {deleteSuccessModal}
      </>
    );
  }

  // Show Scan Everything results
  if (hasScanned && selectedTask === "scan-everything" && scanEverything.phase !== "idle") {
    const { activeDetailView } = scanEverything;
    
    // Show detail views using existing page components with scan-everything specific selections
    if (activeDetailView === "junk" && scanEverything.junkResult) {
      // Collect paths to delete: items from selected categories + individually selected items
      const getJunkPathsToDelete = () => {
        const paths = new Set<string>();
        const selectedCats = new Set(scanEverything.selectedJunkCategories);
        
        scanEverything.junkResult?.categories.forEach(category => {
          if (selectedCats.has(category.id)) {
            category.items.forEach(item => paths.add(item.path));
          }
        });
        
        scanEverything.selectedJunkItems.forEach(path => paths.add(path));
        return Array.from(paths);
      };
      
      return (
        <>
          <JunkScannerPage
            junkResult={scanEverything.junkResult}
            selectedCategories={new Set(scanEverything.selectedJunkCategories)}
            selectedItems={new Set(scanEverything.selectedJunkItems)}
            activeCategory={activeCategory}
            onToggleCategory={seToggleJunkCategory}
            onToggleItem={seToggleJunkItem}
            onSetActiveCategory={setActiveCategory}
            onDelete={async () => {
              const pathsToDelete = filterProtectedPaths(getJunkPathsToDelete());
              if (pathsToDelete.length === 0) return;
              setIsDeleting(true);
              try {
                const result = await invoke<DeleteResult>("delete_files", { paths: pathsToDelete });
                setDeleteResult(result);
                await runScanEverything();
              } catch (e) {
                setError(String(e));
              } finally {
                setIsDeleting(false);
              }
            }}
            onBack={() => handleBackFromReview("junk")}
            onContinue={() => handleContinueReview("junk")}
            error={error}
            deleteResult={deleteResult}
            isDeleting={isDeleting}
          />
        </>
      );
    }
    
    if (activeDetailView === "large-files" && scanEverything.largeFilesResult) {
      return (
        <LargeFilesPage
          largeFilesResult={scanEverything.largeFilesResult}
          selectedFiles={new Set(scanEverything.selectedLargeFiles)}
          onToggleFile={seToggleLargeFile}
          onBack={() => handleBackFromReview("large-files")}
          onContinue={() => handleContinueReview("large-files")}
          error={error}
          deleteResult={deleteResult}
        />
      );
    }

    if (activeDetailView === "duplicates" && scanEverything.duplicatesResult) {
      return (
        <DuplicatesPage
          duplicatesResult={scanEverything.duplicatesResult}
          selectedDuplicates={new Set(scanEverything.selectedDuplicates)}
          activeGroup={activeGroup}
          onToggleDuplicate={seToggleDuplicate}
          onSetActiveGroup={setActiveGroup}
          onSelectAllByStrategy={seSelectDuplicatesByStrategy}
          onSelectGroupByStrategy={seSelectDuplicateGroupByStrategy}
          onBack={() => handleBackFromReview("duplicates")}
          onContinue={() => handleContinueReview("duplicates")}
          error={error}
          deleteResult={deleteResult}
        />
      );
    }
    
    // Default: show summary view
    return (
      <>
        <ScanEverythingPage
          scanEverything={scanEverything}
          deleteResult={deleteResult}
          error={error}
          isDeleting={isDeleting}
          largeFilesMinSize={settings.largeFiles.minSize}
          reviewedSections={new Set(scanEverything.reviewedSections)}
          sectionCleanup={sectionCleanup}
          onBack={goBack}
          onStartReview={handleStartReview}
          onSetActiveDetailView={(view) => {
            setScanEverything(prev => ({ ...prev, activeDetailView: view }));
            // Auto-select first item when entering a detail view
            if (view === "junk" && scanEverything.junkResult?.categories.length) {
              setActiveCategory(null);
            }
            if (view === "duplicates" && scanEverything.duplicatesResult?.groups.length) {
              setActiveGroup(scanEverything.duplicatesResult.groups[0].id);
            }
          }}
          onCleanAll={handleScanEverythingCleanAll}
        />
      </>
    );
  }

  // Main home screen with tabs
  return (
    <>
      <HomePage
        activeHomeTab={activeHomeTab}
        onSetActiveHomeTab={setActiveHomeTab}
        onShowSettings={() => {
          setShowSettings(true);
        }}
        onStartSmartScan={runScanEverything}
        onStartDiskExplorer={() => {
          setSelectedTask("disk-explorer");
          loadVolumes();
          runDiskExplorerScan();
        }}
      />
    </>
  );
}

export default App;
