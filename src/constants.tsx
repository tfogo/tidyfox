// Constants for TidyFox

import { Trash2, Copy, FileWarning } from "lucide-react";
import type { AppSettings, TaskType } from "./types";

export const DEFAULT_SETTINGS: AppSettings = {
  diskExplorer: {
    minFileSize: { value: 1, unit: "MB" },
    maxDepth: 24,
    showDebugPanel: false,
  },
  largeFiles: {
    minSize: { value: 100, unit: "MB" },
  },
  duplicates: {
    minSize: { value: 1, unit: "MB" },
  },
  general: {
    devModeEnabled: false,
    demoModeEnabled: false,
    cacheEnabled: true,
    theme: "dark",
    debugLogging: false,
  },
};

export const TASKS = [
  {
    id: "junk" as TaskType,
    name: "Clean Up Junk",
    description: "Clear caches, logs, and temp files",
    icon: <Trash2 size={20} />,
  },
  {
    id: "duplicates" as TaskType,
    name: "Find Duplicates",
    description: "Find and remove duplicate files",
    icon: <Copy size={20} />,
  },
  {
    id: "large-files" as TaskType,
    name: "Find Large Files",
    description: "Find what's taking up the most space",
    icon: <FileWarning size={20} />,
  },
];
