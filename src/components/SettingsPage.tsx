import { useCallback, useEffect, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { getVersion } from "@tauri-apps/api/app";
import {
  ChevronLeft,
  Map as MapIcon,
  BarChart3,
  Copy,
  Database,
  FlaskConical,
  Wrench,
  FolderOpen,
  RotateCcw,
  Info,
} from "lucide-react";
import { createLogger } from "../logger";
import { PermissionScreen } from "./PermissionScreen";
import { Toggle, Button, Badge, Select, Code } from "@vulpes/index";
import type { AppSettings, SizeUnit } from "../types";
import { DEFAULT_SETTINGS } from "../constants";
import "../styles/Settings.css";

const log = createLogger("Settings");

const SIZE_UNIT_OPTIONS = [
  { label: "B", value: "B" },
  { label: "KB", value: "KB" },
  { label: "MB", value: "MB" },
  { label: "GB", value: "GB" },
];

interface SettingsPageProps {
  onBack: () => void;
  settings: AppSettings;
  onSettingsChange: (settings: Partial<AppSettings>) => void;
  isDevMode: boolean;
  onClearCache?: () => void;
}

export function SettingsPage({
  onBack,
  settings,
  onSettingsChange,
  isDevMode,
  onClearCache,
}: SettingsPageProps) {
  const [scanCacheCount, setScanCacheCount] = useState(0);
  const [logPath, setLogPath] = useState<string>("");
  const [appVersion, setAppVersion] = useState<string>("");
  const [showPermissionsTest, setShowPermissionsTest] = useState(false);
  const [debugLoggingEnabled, setDebugLoggingEnabled] = useState(false);

  // Load settings-related data when mounted
  useEffect(() => {
    log.info("Settings page opened");
    
    // Count cached scans
    try {
      const cached = localStorage.getItem('tidyfox_scan_cache');
      if (cached) {
        const parsed = JSON.parse(cached);
        setScanCacheCount(Object.keys(parsed).length);
      }
    } catch (e) {
      console.error('Failed to load cache count:', e);
    }
    
    // Get log path
    invoke<string>("get_log_path")
      .then(setLogPath)
      .catch(console.error);
    
    // Get app version
    getVersion()
      .then(setAppVersion)
      .catch(console.error);
    
    // Get debug logging status
    invoke<boolean>("is_debug_logging_enabled")
      .then(setDebugLoggingEnabled)
      .catch(console.error);
  }, []);

  const clearCache = useCallback(() => {
    if (onClearCache) onClearCache();
    setScanCacheCount(0);
  }, [onClearCache]);

  const resetSettings = useCallback(() => {
    onSettingsChange(DEFAULT_SETTINGS);
    localStorage.removeItem('tidyfox_settings');
  }, [onSettingsChange]);

  const openLogFolder = useCallback(async () => {
    try {
      await invoke("open_log_folder");
    } catch (e) {
      console.error('Failed to open log folder:', e);
    }
  }, []);

  return (
    <div className="settings-page">
      <div className="settings-header">
        <button className="back-chevron" onClick={onBack}>
          <ChevronLeft size={20} />
        </button>
        <h1>Settings</h1>
      </div>

      <div className="settings-content">
        {/* Disk Explorer Section */}
        <div className="settings-section">
          <div className="settings-section-header">
            <MapIcon size={18} />
            <h2>Disk Explorer</h2>
          </div>
          <div className="settings-section-content">
            <div className="setting-row">
              <div className="setting-info">
                <span className="setting-label">Minimum File Size</span>
                <span className="setting-description">Files smaller than this will be grouped</span>
              </div>
              <div className="setting-input-group">
                <input
                  type="number"
                  className="setting-input"
                  value={settings?.diskExplorer?.minFileSize?.value ?? DEFAULT_SETTINGS.diskExplorer.minFileSize.value}
                  onChange={(e) => onSettingsChange({
                    diskExplorer: { 
                      ...DEFAULT_SETTINGS.diskExplorer,
                      ...settings?.diskExplorer, 
                      minFileSize: { 
                        ...(settings?.diskExplorer?.minFileSize ?? DEFAULT_SETTINGS.diskExplorer.minFileSize), 
                        value: Math.max(0.01, Number(e.target.value) || 0.01) 
                      } 
                    }
                  })}
                  min={0.01}
                  step={0.1}
                />
                <Select
                  options={SIZE_UNIT_OPTIONS}
                  value={settings?.diskExplorer?.minFileSize?.unit ?? DEFAULT_SETTINGS.diskExplorer.minFileSize.unit}
                  onChange={(value) => onSettingsChange({
                    diskExplorer: {
                      ...DEFAULT_SETTINGS.diskExplorer,
                      ...settings?.diskExplorer,
                      minFileSize: {
                        ...(settings?.diskExplorer?.minFileSize ?? DEFAULT_SETTINGS.diskExplorer.minFileSize),
                        unit: value as SizeUnit
                      }
                    }
                  })}
                />
              </div>
            </div>
            <div className="setting-row">
              <div className="setting-info">
                <span className="setting-label">Maximum Scan Depth</span>
                <span className="setting-description">How deep to scan folder hierarchies</span>
              </div>
              <div className="setting-input-group">
                <input
                  type="number"
                  className="setting-input"
                  value={settings?.diskExplorer?.maxDepth ?? DEFAULT_SETTINGS.diskExplorer.maxDepth}
                  onChange={(e) => onSettingsChange({
                    diskExplorer: { 
                      ...DEFAULT_SETTINGS.diskExplorer,
                      ...settings?.diskExplorer, 
                      maxDepth: Math.max(1, Math.floor(Number(e.target.value) || 1)) 
                    }
                  })}
                  min={1}
                  step={1}
                />
                <span className="setting-unit">levels</span>
              </div>
            </div>
          </div>
        </div>

        {/* Large Files Section */}
        <div className="settings-section">
          <div className="settings-section-header">
            <BarChart3 size={18} />
            <h2>Large Files</h2>
          </div>
          <div className="settings-section-content">
            <div className="setting-row">
              <div className="setting-info">
                <span className="setting-label">Minimum Size</span>
                <span className="setting-description">Files larger than this will be shown</span>
              </div>
              <div className="setting-input-group">
                <input
                  type="number"
                  className="setting-input"
                  value={settings?.largeFiles?.minSize?.value ?? DEFAULT_SETTINGS.largeFiles.minSize.value}
                  onChange={(e) => onSettingsChange({
                    largeFiles: { 
                      ...DEFAULT_SETTINGS.largeFiles,
                      ...settings?.largeFiles, 
                      minSize: { 
                        ...(settings?.largeFiles?.minSize ?? DEFAULT_SETTINGS.largeFiles.minSize), 
                        value: Math.max(1, Number(e.target.value) || 1) 
                      } 
                    }
                  })}
                  min={1}
                  step={1}
                />
                <Select
                  options={SIZE_UNIT_OPTIONS}
                  value={settings?.largeFiles?.minSize?.unit ?? DEFAULT_SETTINGS.largeFiles.minSize.unit}
                  onChange={(value) => onSettingsChange({
                    largeFiles: {
                      ...DEFAULT_SETTINGS.largeFiles,
                      ...settings?.largeFiles,
                      minSize: {
                        ...(settings?.largeFiles?.minSize ?? DEFAULT_SETTINGS.largeFiles.minSize),
                        unit: value as SizeUnit
                      }
                    }
                  })}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Duplicates Section */}
        <div className="settings-section">
          <div className="settings-section-header">
            <Copy size={18} />
            <h2>Duplicates</h2>
          </div>
          <div className="settings-section-content">
            <div className="setting-row">
              <div className="setting-info">
                <span className="setting-label">Minimum File Size</span>
                <span className="setting-description">Only check files larger than this</span>
              </div>
              <div className="setting-input-group">
                <input
                  type="number"
                  className="setting-input"
                  value={settings?.duplicates?.minSize?.value ?? DEFAULT_SETTINGS.duplicates.minSize.value}
                  onChange={(e) => onSettingsChange({
                    duplicates: { 
                      ...DEFAULT_SETTINGS.duplicates,
                      ...settings?.duplicates, 
                      minSize: { 
                        ...(settings?.duplicates?.minSize ?? DEFAULT_SETTINGS.duplicates.minSize), 
                        value: Math.max(1, Number(e.target.value) || 1) 
                      } 
                    }
                  })}
                  min={1}
                  step={1}
                />
                <Select
                  options={SIZE_UNIT_OPTIONS}
                  value={settings?.duplicates?.minSize?.unit ?? DEFAULT_SETTINGS.duplicates.minSize.unit}
                  onChange={(value) => onSettingsChange({
                    duplicates: {
                      ...DEFAULT_SETTINGS.duplicates,
                      ...settings?.duplicates,
                      minSize: {
                        ...(settings?.duplicates?.minSize ?? DEFAULT_SETTINGS.duplicates.minSize),
                        unit: value as SizeUnit
                      }
                    }
                  })}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Cache Section */}
        <div className="settings-section">
          <div className="settings-section-header">
            <Database size={18} />
            <h2>Cache</h2>
          </div>
          <div className="settings-section-content">
            <div className="setting-row">
              <div className="setting-info">
                <span className="setting-label">Cache Scans</span>
                <span className="setting-description">Persist scan cache for faster reloads</span>
              </div>
              <Toggle
                checked={settings.general.cacheEnabled}
                onChange={(checked) => onSettingsChange({
                  general: { ...settings.general, cacheEnabled: checked }
                })}
              />
            </div>
            <div className="setting-row">
              <div className="setting-info">
                <span className="setting-label">Cached Scans</span>
                <span className="setting-description">
                  {scanCacheCount > 0 
                    ? `${scanCacheCount} cached scan(s)` 
                    : 'No cached scans'}
                </span>
              </div>
              <Button
                variant="danger"
                size="sm"
                onClick={clearCache}
                disabled={scanCacheCount === 0}
              >
                Clear
              </Button>
            </div>
          </div>
        </div>

        {/* Developer Section */}
        {isDevMode && (
          <div className="settings-section">
            <div className="settings-section-header">
              <FlaskConical size={18} />
              <h2>Development</h2>
            </div>
            <div className="settings-section-content">
              <div className="setting-row">
                <div className="setting-info">
                  <span className="setting-label">Demo Mode</span>
                  <span className="setting-description">Use mock data for screenshots and recordings</span>
                </div>
                <Toggle
                  checked={settings?.general?.demoModeEnabled ?? false}
                  onChange={(checked) => onSettingsChange({
                    general: {
                      ...DEFAULT_SETTINGS.general,
                      ...settings?.general,
                      demoModeEnabled: checked
                    }
                  })}
                />
              </div>
              <div className="setting-row">
                <div className="setting-info">
                  <span className="setting-label">Treemap Debug Panel</span>
                  <span className="setting-description">Show debug info in Disk Explorer</span>
                </div>
                <Toggle
                  checked={settings?.diskExplorer?.showDebugPanel ?? false}
                  onChange={(checked) => onSettingsChange({
                    diskExplorer: {
                      ...DEFAULT_SETTINGS.diskExplorer,
                      ...settings?.diskExplorer,
                      showDebugPanel: checked
                    }
                  })}
                />
              </div>
              <div className="setting-row">
                <div className="setting-info">
                  <span className="setting-label">Test Permission Screen</span>
                  <span className="setting-description">Show the Full Disk Access screen</span>
                </div>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setShowPermissionsTest(true)}
                >
                  Test
                </Button>
              </div>
              <div className="setting-row">
                <div className="setting-info">
                  <span className="setting-label">Dev Mode Active</span>
                  <span className="setting-description">Debug build: demo data and developer tools are available</span>
                </div>
                <Badge variant="accent">DEV</Badge>
              </div>
            </div>
          </div>
        )}

        {/* Advanced Section */}
        <div className="settings-section">
          <div className="settings-section-header">
            <Wrench size={18} />
            <h2>Advanced</h2>
          </div>
          <div className="settings-section-content">
            <div className="setting-row">
              <div className="setting-info">
                <span className="setting-label">Debug Logging</span>
                <span className="setting-description">
                  Enable verbose logs for troubleshooting (includes file paths).
                  {debugLoggingEnabled && " Debug logs: tidyfox-debug.log.*"}
                  {!debugLoggingEnabled && " Standard logs: tidyfox.log.*"}
                </span>
              </div>
              <Toggle
                checked={debugLoggingEnabled}
                onChange={async (checked) => {
                  try {
                    await invoke("set_debug_logging", { enabled: checked });
                    setDebugLoggingEnabled(checked);
                    log.info(`Debug logging ${checked ? "enabled" : "disabled"} - takes effect on restart`);
                  } catch (err) {
                    console.error('Failed to set debug logging:', err);
                  }
                }}
              />
            </div>
            <div className="setting-row">
              <div className="setting-info">
                <span className="setting-label">Log Files</span>
                <span className="setting-description mono">{logPath || "Loading..."}</span>
              </div>
              <Button
                variant="secondary"
                size="sm"
                icon={<FolderOpen size={14} />}
                onClick={openLogFolder}
              >
                Open
              </Button>
            </div>
            <div className="setting-row">
              <div className="setting-info">
                <span className="setting-label">Reset All Settings</span>
                <span className="setting-description">Restore to defaults</span>
              </div>
              <Button
                variant="danger"
                size="sm"
                icon={<RotateCcw size={14} />}
                onClick={resetSettings}
              >
                Reset
              </Button>
            </div>
          </div>
        </div>

        {/* About Section */}
        <div className="settings-section">
          <div className="settings-section-header">
            <Info size={18} />
            <h2>About</h2>
          </div>
          <div className="settings-section-content">
            <div className="setting-row">
              <div className="setting-info">
                <span className="setting-label">Version</span>
              </div>
              <span className="setting-value"><Code>{appVersion || "Loading..."}</Code></span>
            </div>
            <div className="setting-row">
              <div className="setting-info">
                <span className="setting-label">Website</span>
              </div>
              <a 
                href="https://tidyfox.app" 
                target="_blank" 
                rel="noopener noreferrer"
                className="setting-link"
              >
                tidyfox.app
              </a>
            </div>
            <div className="setting-row">
              <div className="setting-info">
                <span className="setting-label">Source code</span>
              </div>
              <a 
                href="https://github.com/tfogo/tidyfox" 
                target="_blank" 
                rel="noopener noreferrer"
                className="setting-link"
              >
                github.com/tfogo/tidyfox
              </a>
            </div>
            <div className="setting-row">
              <div className="setting-info">
                <span className="setting-label">License</span>
              </div>
              <a 
                href="https://github.com/tfogo/tidyfox/blob/main/LICENSE" 
                target="_blank" 
                rel="noopener noreferrer"
                className="setting-link"
              >
                MIT (no warranty)
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* Permission Screen Test Full Screen */}
      {showPermissionsTest && (
        <div className="permissions-test-fullscreen">
          <button 
            className="permissions-test-close"
            onClick={() => setShowPermissionsTest(false)}
          >
            ✕
          </button>
          <PermissionScreen onPermissionGranted={() => setShowPermissionsTest(false)} />
        </div>
      )}
    </div>
  );
}
