// Demo data for screenshots and recordings
// This module provides mock data for Disk Explorer and Smart Scan features

import type {
  DiskExplorerResult,
  TreemapNode,
  JunkScanResult,
  JunkCategory,
  JunkItem,
  LargeFilesResult,
  LargeFile,
  DuplicateScanResult,
  DuplicateGroup,
  DuplicateFile,
  ScanProgress,
} from "./types";
import { formatBytes } from "./utils";

// Helper to create a TreemapNode
function createNode(
  name: string,
  path: string,
  size: number,
  isDir: boolean,
  category: string,
  children?: TreemapNode[]
): TreemapNode {
  // Compute total_files, total_folders, and size from children
  let total_files = isDir ? 0 : 1;
  let total_folders = isDir ? 1 : 0;
  let computedSize = size;
  if (children && children.length > 0) {
    computedSize = 0;
    for (const child of children) {
      total_files += child.total_files;
      total_folders += child.total_folders;
      computedSize += child.size;
    }
  }
  return {
    name,
    path,
    size: computedSize,
    size_formatted: formatBytes(computedSize),
    is_dir: isDir,
    category,
    children,
    total_files,
    total_folders,
  };
}

// Category identifiers matching the backend's get_folder_category
const CAT = {
  documents: "documents",
  downloads: "downloads",
  pictures: "pictures",
  movies: "movies",
  music: "music",
  desktop: "desktop",
  library: "library",
  applications: "applications",
  other: "other",
};

// Size constants (in bytes)
const GB = 1000 * 1000 * 1000;
const MB = 1000 * 1000;

// ============================================
// DISK EXPLORER DEMO DATA
// ============================================


export function getDemoDiskExplorerResult(): DiskExplorerResult {
  const homePath = "/Users/demo";
  const h = homePath;

  // Generate a batch of files with sequential names
  function filesBatch(basePath: string, prefix: string, ext: string, count: number, totalSize: number, cat: string): TreemapNode[] {
    const nodes: TreemapNode[] = [];
    let remaining = totalSize;
    for (let i = 1; i <= count; i++) {
      const size = i < count ? Math.round(totalSize / count * (0.7 + Math.random() * 0.6)) : Math.max(0, remaining);
      if (i < count) remaining -= size;
      const name = `${prefix}${String(i).padStart(4, '0')}.${ext}`;
      nodes.push(createNode(name, `${basePath}/${name}`, size, false, cat));
    }
    return nodes;
  }

  // Generate npm packages with realistic names and sizes
  function npmPackages(basePath: string, packages: [string, number][], cat: string): TreemapNode[] {
    return packages.map(([name, size]) => {
      const pkgPath = `${basePath}/${name}`;
      return createNode(name, pkgPath, size, true, cat, [
        createNode("package.json", `${pkgPath}/package.json`, Math.round(size * 0.01), false, cat),
        createNode("dist", `${pkgPath}/dist`, Math.round(size * 0.6), true, cat, [
          createNode("index.js", `${pkgPath}/dist/index.js`, Math.round(size * 0.35), false, cat),
          createNode("index.js.map", `${pkgPath}/dist/index.js.map`, Math.round(size * 0.25), false, cat),
        ]),
        createNode("node_modules", `${pkgPath}/node_modules`, size - Math.round(size * 0.01) - Math.round(size * 0.6), true, cat, [
          createNode(".package-lock.json", `${pkgPath}/node_modules/.package-lock.json`, size - Math.round(size * 0.01) - Math.round(size * 0.6), false, cat),
        ]),
      ]);
    });
  }

  // ── Library (~60 GB) ──────────────────────────────────────────────
  const library = createNode("Library", `${h}/Library`, 60 * GB, true, CAT.library, [
    // Application Support – 22 GB
    createNode("Application Support", `${h}/Library/Application Support`, 22 * GB, true, CAT.library, [
      createNode("Claude", `${h}/Library/Application Support/Claude`, 4.2 * GB, true, CAT.library, [
        createNode("Cache", `${h}/Library/Application Support/Claude/Cache`, 2.8 * GB, true, CAT.library, [
          createNode("data_0", `${h}/Library/Application Support/Claude/Cache/data_0`, 1.1 * GB, false, CAT.library),
          createNode("data_1", `${h}/Library/Application Support/Claude/Cache/data_1`, 950 * MB, false, CAT.library),
          createNode("data_2", `${h}/Library/Application Support/Claude/Cache/data_2`, 750 * MB, false, CAT.library),
        ]),
        createNode("Local Storage", `${h}/Library/Application Support/Claude/Local Storage`, 1.4 * GB, true, CAT.library, [
          createNode("leveldb", `${h}/Library/Application Support/Claude/Local Storage/leveldb`, 1.4 * GB, true, CAT.library, [
            createNode("000345.ldb", `${h}/Library/Application Support/Claude/Local Storage/leveldb/000345.ldb`, 820 * MB, false, CAT.library),
            createNode("000344.ldb", `${h}/Library/Application Support/Claude/Local Storage/leveldb/000344.ldb`, 580 * MB, false, CAT.library),
          ]),
        ]),
      ]),
      createNode("Cursor", `${h}/Library/Application Support/Cursor`, 3.8 * GB, true, CAT.library, [
        createNode("CachedExtensionVSIXs", `${h}/Library/Application Support/Cursor/CachedExtensionVSIXs`, 1.6 * GB, true, CAT.library, [
          createNode("rust-analyzer-0.4.1845.vsix", `${h}/Library/Application Support/Cursor/CachedExtensionVSIXs/rust-analyzer-0.4.1845.vsix`, 420 * MB, false, CAT.library),
          createNode("python-2024.2.vsix", `${h}/Library/Application Support/Cursor/CachedExtensionVSIXs/python-2024.2.vsix`, 380 * MB, false, CAT.library),
          createNode("prettier-10.1.0.vsix", `${h}/Library/Application Support/Cursor/CachedExtensionVSIXs/prettier-10.1.0.vsix`, 280 * MB, false, CAT.library),
          createNode("eslint-3.0.5.vsix", `${h}/Library/Application Support/Cursor/CachedExtensionVSIXs/eslint-3.0.5.vsix`, 260 * MB, false, CAT.library),
          createNode("tailwindcss-0.12.2.vsix", `${h}/Library/Application Support/Cursor/CachedExtensionVSIXs/tailwindcss-0.12.2.vsix`, 260 * MB, false, CAT.library),
        ]),
        createNode("User", `${h}/Library/Application Support/Cursor/User`, 1.2 * GB, true, CAT.library, [
          createNode("workspaceStorage", `${h}/Library/Application Support/Cursor/User/workspaceStorage`, 850 * MB, true, CAT.library, [
            createNode("abc123def456", `${h}/Library/Application Support/Cursor/User/workspaceStorage/abc123def456`, 320 * MB, false, CAT.library),
            createNode("789ghi012jkl", `${h}/Library/Application Support/Cursor/User/workspaceStorage/789ghi012jkl`, 280 * MB, false, CAT.library),
            createNode("mno345pqr678", `${h}/Library/Application Support/Cursor/User/workspaceStorage/mno345pqr678`, 250 * MB, false, CAT.library),
          ]),
          createNode("globalStorage", `${h}/Library/Application Support/Cursor/User/globalStorage`, 350 * MB, true, CAT.library, [
            createNode("state.vscdb", `${h}/Library/Application Support/Cursor/User/globalStorage/state.vscdb`, 210 * MB, false, CAT.library),
            createNode("state.vscdb.backup", `${h}/Library/Application Support/Cursor/User/globalStorage/state.vscdb.backup`, 140 * MB, false, CAT.library),
          ]),
        ]),
        createNode("Cache", `${h}/Library/Application Support/Cursor/Cache`, 1 * GB, true, CAT.library, [
          createNode("Cache_Data", `${h}/Library/Application Support/Cursor/Cache/Cache_Data`, 1 * GB, true, CAT.library, [
            createNode("data_0", `${h}/Library/Application Support/Cursor/Cache/Cache_Data/data_0`, 550 * MB, false, CAT.library),
            createNode("data_1", `${h}/Library/Application Support/Cursor/Cache/Cache_Data/data_1`, 450 * MB, false, CAT.library),
          ]),
        ]),
      ]),
      createNode("Google", `${h}/Library/Application Support/Google`, 3.5 * GB, true, CAT.library, [
        createNode("Chrome", `${h}/Library/Application Support/Google/Chrome`, 3.5 * GB, true, CAT.library, [
          createNode("Default", `${h}/Library/Application Support/Google/Chrome/Default`, 2.4 * GB, true, CAT.library, [
            createNode("Service Worker", `${h}/Library/Application Support/Google/Chrome/Default/Service Worker`, 680 * MB, true, CAT.library, [
              createNode("CacheStorage", `${h}/Library/Application Support/Google/Chrome/Default/Service Worker/CacheStorage`, 680 * MB, true, CAT.library, [
                createNode("ab12cd34ef56", `${h}/Library/Application Support/Google/Chrome/Default/Service Worker/CacheStorage/ab12cd34ef56`, 380 * MB, false, CAT.library),
                createNode("gh78ij90kl12", `${h}/Library/Application Support/Google/Chrome/Default/Service Worker/CacheStorage/gh78ij90kl12`, 300 * MB, false, CAT.library),
              ]),
            ]),
            createNode("Local Storage", `${h}/Library/Application Support/Google/Chrome/Default/Local Storage`, 420 * MB, true, CAT.library, [
              createNode("leveldb", `${h}/Library/Application Support/Google/Chrome/Default/Local Storage/leveldb`, 420 * MB, true, CAT.library, [
                createNode("000892.ldb", `${h}/Library/Application Support/Google/Chrome/Default/Local Storage/leveldb/000892.ldb`, 420 * MB, false, CAT.library),
              ]),
            ]),
            createNode("IndexedDB", `${h}/Library/Application Support/Google/Chrome/Default/IndexedDB`, 750 * MB, true, CAT.library, [
              createNode("https_github.com_0.indexeddb.leveldb", `${h}/Library/Application Support/Google/Chrome/Default/IndexedDB/https_github.com_0.indexeddb.leveldb`, 380 * MB, false, CAT.library),
              createNode("https_mail.google.com_0.indexeddb.leveldb", `${h}/Library/Application Support/Google/Chrome/Default/IndexedDB/https_mail.google.com_0.indexeddb.leveldb`, 370 * MB, false, CAT.library),
            ]),
            createNode("History", `${h}/Library/Application Support/Google/Chrome/Default/History`, 350 * MB, false, CAT.library),
            createNode("Cookies", `${h}/Library/Application Support/Google/Chrome/Default/Cookies`, 200 * MB, false, CAT.library),
          ]),
          createNode("Profile 1", `${h}/Library/Application Support/Google/Chrome/Profile 1`, 1.1 * GB, true, CAT.library, [
            createNode("IndexedDB", `${h}/Library/Application Support/Google/Chrome/Profile 1/IndexedDB`, 520 * MB, false, CAT.library),
            createNode("Local Storage", `${h}/Library/Application Support/Google/Chrome/Profile 1/Local Storage`, 340 * MB, false, CAT.library),
            createNode("History", `${h}/Library/Application Support/Google/Chrome/Profile 1/History`, 240 * MB, false, CAT.library),
          ]),
        ]),
      ]),
      createNode("Slack", `${h}/Library/Application Support/Slack`, 2.8 * GB, true, CAT.library, [
        createNode("Cache", `${h}/Library/Application Support/Slack/Cache`, 1.5 * GB, true, CAT.library, [
          createNode("Cache_Data", `${h}/Library/Application Support/Slack/Cache/Cache_Data`, 1.5 * GB, true, CAT.library, [
            createNode("data_0", `${h}/Library/Application Support/Slack/Cache/Cache_Data/data_0`, 800 * MB, false, CAT.library),
            createNode("data_1", `${h}/Library/Application Support/Slack/Cache/Cache_Data/data_1`, 700 * MB, false, CAT.library),
          ]),
        ]),
        createNode("Service Worker", `${h}/Library/Application Support/Slack/Service Worker`, 720 * MB, true, CAT.library, [
          createNode("CacheStorage", `${h}/Library/Application Support/Slack/Service Worker/CacheStorage`, 720 * MB, true, CAT.library, [
            createNode("cache_data", `${h}/Library/Application Support/Slack/Service Worker/CacheStorage/cache_data`, 720 * MB, false, CAT.library),
          ]),
        ]),
        createNode("Local Storage", `${h}/Library/Application Support/Slack/Local Storage`, 580 * MB, true, CAT.library, [
          createNode("leveldb", `${h}/Library/Application Support/Slack/Local Storage/leveldb`, 580 * MB, true, CAT.library, [
            createNode("000123.ldb", `${h}/Library/Application Support/Slack/Local Storage/leveldb/000123.ldb`, 580 * MB, false, CAT.library),
          ]),
        ]),
      ]),
      createNode("discord", `${h}/Library/Application Support/discord`, 2.2 * GB, true, CAT.library, [
        createNode("Cache", `${h}/Library/Application Support/discord/Cache`, 1.3 * GB, true, CAT.library, [
          createNode("Cache_Data", `${h}/Library/Application Support/discord/Cache/Cache_Data`, 1.3 * GB, true, CAT.library, [
            createNode("data_0", `${h}/Library/Application Support/discord/Cache/Cache_Data/data_0`, 720 * MB, false, CAT.library),
            createNode("data_1", `${h}/Library/Application Support/discord/Cache/Cache_Data/data_1`, 580 * MB, false, CAT.library),
          ]),
        ]),
        createNode("Local Storage", `${h}/Library/Application Support/discord/Local Storage`, 520 * MB, true, CAT.library, [
          createNode("leveldb", `${h}/Library/Application Support/discord/Local Storage/leveldb`, 520 * MB, true, CAT.library, [
            createNode("000456.ldb", `${h}/Library/Application Support/discord/Local Storage/leveldb/000456.ldb`, 520 * MB, false, CAT.library),
          ]),
        ]),
        createNode("Crashpad", `${h}/Library/Application Support/discord/Crashpad`, 380 * MB, true, CAT.library, [
          createNode("reports", `${h}/Library/Application Support/discord/Crashpad/reports`, 380 * MB, true, CAT.library, [
            createNode("pending", `${h}/Library/Application Support/discord/Crashpad/reports/pending`, 380 * MB, false, CAT.library),
          ]),
        ]),
      ]),
      createNode("Spotify", `${h}/Library/Application Support/Spotify`, 2.5 * GB, true, CAT.library, [
        createNode("PersistentCache", `${h}/Library/Application Support/Spotify/PersistentCache`, 1.8 * GB, true, CAT.library, [
          createNode("Storage", `${h}/Library/Application Support/Spotify/PersistentCache/Storage`, 1.8 * GB, true, CAT.library, [
            createNode("audio-cache-0", `${h}/Library/Application Support/Spotify/PersistentCache/Storage/audio-cache-0`, 950 * MB, false, CAT.library),
            createNode("audio-cache-1", `${h}/Library/Application Support/Spotify/PersistentCache/Storage/audio-cache-1`, 850 * MB, false, CAT.library),
          ]),
        ]),
        createNode("Users", `${h}/Library/Application Support/Spotify/Users`, 700 * MB, true, CAT.library, [
          createNode("user-default", `${h}/Library/Application Support/Spotify/Users/user-default`, 700 * MB, true, CAT.library, [
            createNode("local-files.bnk", `${h}/Library/Application Support/Spotify/Users/user-default/local-files.bnk`, 420 * MB, false, CAT.library),
            createNode("ad-state-storage.bnk", `${h}/Library/Application Support/Spotify/Users/user-default/ad-state-storage.bnk`, 280 * MB, false, CAT.library),
          ]),
        ]),
      ]),
      createNode("MobileSync", `${h}/Library/Application Support/MobileSync`, 0, true, CAT.library, [
        createNode("Backup", `${h}/Library/Application Support/MobileSync/Backup`, 0, true, CAT.library, [
          createNode("a1b2c3d4e5f6", `${h}/Library/Application Support/MobileSync/Backup/a1b2c3d4e5f6`, 0, true, CAT.library, [
            createNode("Snapshot", `${h}/Library/Application Support/MobileSync/Backup/a1b2c3d4e5f6/Snapshot`, 2.4 * GB, false, CAT.library),
            createNode("Manifest.db", `${h}/Library/Application Support/MobileSync/Backup/a1b2c3d4e5f6/Manifest.db`, 600 * MB, false, CAT.library),
          ]),
        ]),
      ]),
      createNode("com.docker.docker", `${h}/Library/Application Support/com.docker.docker`, 0, true, CAT.library, [
        createNode("Data", `${h}/Library/Application Support/com.docker.docker/Data`, 0, true, CAT.library, [
          createNode("vms", `${h}/Library/Application Support/com.docker.docker/Data/vms`, 0, true, CAT.library, [
            createNode("0", `${h}/Library/Application Support/com.docker.docker/Data/vms/0`, 0, true, CAT.library, [
              createNode("data", `${h}/Library/Application Support/com.docker.docker/Data/vms/0/data`, 0, true, CAT.library, [
                createNode("Docker.raw", `${h}/Library/Application Support/com.docker.docker/Data/vms/0/data/Docker.raw`, 8.5 * GB, false, CAT.library),
              ]),
            ]),
          ]),
        ]),
      ]),
      createNode("Figma", `${h}/Library/Application Support/Figma`, 0, true, CAT.library, [
        createNode("Cache", `${h}/Library/Application Support/Figma/Cache`, 0, true, CAT.library, [
          createNode("Cache_Data", `${h}/Library/Application Support/Figma/Cache/Cache_Data`, 0, true, CAT.library, [
            createNode("data_0", `${h}/Library/Application Support/Figma/Cache/Cache_Data/data_0`, 420 * MB, false, CAT.library),
            createNode("data_1", `${h}/Library/Application Support/Figma/Cache/Cache_Data/data_1`, 380 * MB, false, CAT.library),
          ]),
        ]),
        createNode("Local Storage", `${h}/Library/Application Support/Figma/Local Storage`, 0, true, CAT.library, [
          createNode("leveldb", `${h}/Library/Application Support/Figma/Local Storage/leveldb`, 0, true, CAT.library, [
            createNode("000123.ldb", `${h}/Library/Application Support/Figma/Local Storage/leveldb/000123.ldb`, 280 * MB, false, CAT.library),
          ]),
        ]),
      ]),
      createNode("zoom.us", `${h}/Library/Application Support/zoom.us`, 0, true, CAT.library, [
        createNode("data", `${h}/Library/Application Support/zoom.us/data`, 0, true, CAT.library, [
          createNode("VirtualBkgnd_Custom", `${h}/Library/Application Support/zoom.us/data/VirtualBkgnd_Custom`, 180 * MB, false, CAT.library),
          createNode("zoomLocale.db", `${h}/Library/Application Support/zoom.us/data/zoomLocale.db`, 45 * MB, false, CAT.library),
        ]),
      ]),
      createNode("Notion", `${h}/Library/Application Support/Notion`, 0, true, CAT.library, [
        createNode("Cache", `${h}/Library/Application Support/Notion/Cache`, 0, true, CAT.library, [
          createNode("Cache_Data", `${h}/Library/Application Support/Notion/Cache/Cache_Data`, 0, true, CAT.library, [
            createNode("data_0", `${h}/Library/Application Support/Notion/Cache/Cache_Data/data_0`, 350 * MB, false, CAT.library),
            createNode("data_1", `${h}/Library/Application Support/Notion/Cache/Cache_Data/data_1`, 290 * MB, false, CAT.library),
          ]),
        ]),
      ]),
      createNode("Arc", `${h}/Library/Application Support/Arc`, 0, true, CAT.library, [
        createNode("User Data", `${h}/Library/Application Support/Arc/User Data`, 0, true, CAT.library, [
          createNode("Default", `${h}/Library/Application Support/Arc/User Data/Default`, 0, true, CAT.library, [
            createNode("Service Worker", `${h}/Library/Application Support/Arc/User Data/Default/Service Worker`, 0, true, CAT.library, [
              createNode("CacheStorage", `${h}/Library/Application Support/Arc/User Data/Default/Service Worker/CacheStorage`, 520 * MB, false, CAT.library),
            ]),
            createNode("IndexedDB", `${h}/Library/Application Support/Arc/User Data/Default/IndexedDB`, 380 * MB, false, CAT.library),
            createNode("Local Storage", `${h}/Library/Application Support/Arc/User Data/Default/Local Storage`, 210 * MB, false, CAT.library),
          ]),
        ]),
      ]),
      createNode("Adobe", `${h}/Library/Application Support/Adobe`, 0, true, CAT.library, [
        createNode("Common", `${h}/Library/Application Support/Adobe/Common`, 0, true, CAT.library, [
          createNode("Media Cache Files", `${h}/Library/Application Support/Adobe/Common/Media Cache Files`, 0, true, CAT.library, [
            ...filesBatch(`${h}/Library/Application Support/Adobe/Common/Media Cache Files`, "media_cache_", "mcache", 35, 18 * GB, CAT.library),
          ]),
          createNode("Media Cache", `${h}/Library/Application Support/Adobe/Common/Media Cache`, 0, true, CAT.library, [
            ...filesBatch(`${h}/Library/Application Support/Adobe/Common/Media Cache`, "peak_", "pek", 40, 2.5 * GB, CAT.library),
          ]),
          createNode("Team Projects Cache", `${h}/Library/Application Support/Adobe/Common/Team Projects Cache`, 0, true, CAT.library, [
            ...filesBatch(`${h}/Library/Application Support/Adobe/Common/Team Projects Cache`, "tp_cache_", "dat", 10, 850 * MB, CAT.library),
          ]),
        ]),
        createNode("Adobe Photoshop 2024", `${h}/Library/Application Support/Adobe/Adobe Photoshop 2024`, 0, true, CAT.library, [
          createNode("AutoRecover", `${h}/Library/Application Support/Adobe/Adobe Photoshop 2024/AutoRecover`, 0, true, CAT.library, [
            ...filesBatch(`${h}/Library/Application Support/Adobe/Adobe Photoshop 2024/AutoRecover`, "autosave_", "psb", 5, 1.2 * GB, CAT.library),
          ]),
          createNode("Presets", `${h}/Library/Application Support/Adobe/Adobe Photoshop 2024/Presets`, 0, true, CAT.library, [
            createNode("Brushes", `${h}/Library/Application Support/Adobe/Adobe Photoshop 2024/Presets/Brushes`, 0, true, CAT.library, [
              ...filesBatch(`${h}/Library/Application Support/Adobe/Adobe Photoshop 2024/Presets/Brushes`, "brush_pack_", "abr", 8, 320 * MB, CAT.library),
            ]),
            createNode("Patterns", `${h}/Library/Application Support/Adobe/Adobe Photoshop 2024/Presets/Patterns`, 0, true, CAT.library, [
              ...filesBatch(`${h}/Library/Application Support/Adobe/Adobe Photoshop 2024/Presets/Patterns`, "pattern_", "pat", 6, 85 * MB, CAT.library),
            ]),
            createNode("Styles", `${h}/Library/Application Support/Adobe/Adobe Photoshop 2024/Presets/Styles`, 0, true, CAT.library, [
              ...filesBatch(`${h}/Library/Application Support/Adobe/Adobe Photoshop 2024/Presets/Styles`, "style_", "asl", 5, 45 * MB, CAT.library),
            ]),
          ]),
          createNode("CT Font Cache", `${h}/Library/Application Support/Adobe/Adobe Photoshop 2024/CT Font Cache`, 380 * MB, false, CAT.library),
        ]),
        createNode("Adobe Premiere Pro", `${h}/Library/Application Support/Adobe/Adobe Premiere Pro`, 0, true, CAT.library, [
          createNode("24.0", `${h}/Library/Application Support/Adobe/Adobe Premiere Pro/24.0`, 0, true, CAT.library, [
            createNode("Profile-demo", `${h}/Library/Application Support/Adobe/Adobe Premiere Pro/24.0/Profile-demo`, 0, true, CAT.library, [
              createNode("Layouts", `${h}/Library/Application Support/Adobe/Adobe Premiere Pro/24.0/Profile-demo/Layouts`, 45 * MB, false, CAT.library),
              createNode("Settings", `${h}/Library/Application Support/Adobe/Adobe Premiere Pro/24.0/Profile-demo/Settings`, 28 * MB, false, CAT.library),
              createNode("Effect Presets.prfpset", `${h}/Library/Application Support/Adobe/Adobe Premiere Pro/24.0/Profile-demo/Effect Presets.prfpset`, 15 * MB, false, CAT.library),
            ]),
          ]),
        ]),
        createNode("Adobe After Effects 2024", `${h}/Library/Application Support/Adobe/Adobe After Effects 2024`, 0, true, CAT.library, [
          createNode("Disk Cache", `${h}/Library/Application Support/Adobe/Adobe After Effects 2024/Disk Cache`, 0, true, CAT.library, [
            ...filesBatch(`${h}/Library/Application Support/Adobe/Adobe After Effects 2024/Disk Cache`, "ae_cache_", "aec", 25, 8.5 * GB, CAT.library),
          ]),
        ]),
        createNode("Adobe Illustrator 2024", `${h}/Library/Application Support/Adobe/Adobe Illustrator 2024`, 0, true, CAT.library, [
          createNode("en_US", `${h}/Library/Application Support/Adobe/Adobe Illustrator 2024/en_US`, 0, true, CAT.library, [
            createNode("Swatches", `${h}/Library/Application Support/Adobe/Adobe Illustrator 2024/en_US/Swatches`, 65 * MB, false, CAT.library),
            createNode("Symbols", `${h}/Library/Application Support/Adobe/Adobe Illustrator 2024/en_US/Symbols`, 42 * MB, false, CAT.library),
            createNode("Brushes", `${h}/Library/Application Support/Adobe/Adobe Illustrator 2024/en_US/Brushes`, 38 * MB, false, CAT.library),
          ]),
          createNode("CrashReports", `${h}/Library/Application Support/Adobe/Adobe Illustrator 2024/CrashReports`, 0, true, CAT.library, [
            ...filesBatch(`${h}/Library/Application Support/Adobe/Adobe Illustrator 2024/CrashReports`, "crash_", "dmp", 8, 120 * MB, CAT.library),
          ]),
        ]),
        createNode("Adobe Lightroom Classic", `${h}/Library/Application Support/Adobe/Adobe Lightroom Classic`, 0, true, CAT.library, [
          createNode("Lightroom Catalog.lrcat", `${h}/Library/Application Support/Adobe/Adobe Lightroom Classic/Lightroom Catalog.lrcat`, 1.8 * GB, false, CAT.library),
          createNode("Lightroom Catalog Previews.lrdata", `${h}/Library/Application Support/Adobe/Adobe Lightroom Classic/Lightroom Catalog Previews.lrdata`, 0, true, CAT.library, [
            ...filesBatch(`${h}/Library/Application Support/Adobe/Adobe Lightroom Classic/Lightroom Catalog Previews.lrdata`, "preview_", "lrprev", 50, 4.5 * GB, CAT.library),
          ]),
          createNode("Lightroom Catalog Smart Previews.lrdata", `${h}/Library/Application Support/Adobe/Adobe Lightroom Classic/Lightroom Catalog Smart Previews.lrdata`, 0, true, CAT.library, [
            ...filesBatch(`${h}/Library/Application Support/Adobe/Adobe Lightroom Classic/Lightroom Catalog Smart Previews.lrdata`, "smart_", "lrprev", 30, 2.2 * GB, CAT.library),
          ]),
        ]),
        createNode("CRLogs", `${h}/Library/Application Support/Adobe/CRLogs`, 0, true, CAT.library, [
          ...filesBatch(`${h}/Library/Application Support/Adobe/CRLogs`, "cr_log_", "log", 15, 180 * MB, CAT.library),
        ]),
      ]),
    ]),
    // Caches – 12 GB
    createNode("Caches", `${h}/Library/Caches`, 12 * GB, true, CAT.library, [
      createNode("com.google.Chrome", `${h}/Library/Caches/com.google.Chrome`, 2.8 * GB, true, CAT.library, [
        createNode("Default", `${h}/Library/Caches/com.google.Chrome/Default`, 2.8 * GB, true, CAT.library, [
          createNode("Cache", `${h}/Library/Caches/com.google.Chrome/Default/Cache`, 2.8 * GB, true, CAT.library, [
            createNode("data_0", `${h}/Library/Caches/com.google.Chrome/Default/Cache/data_0`, 1.2 * GB, false, CAT.library),
            createNode("data_1", `${h}/Library/Caches/com.google.Chrome/Default/Cache/data_1`, 950 * MB, false, CAT.library),
            createNode("data_2", `${h}/Library/Caches/com.google.Chrome/Default/Cache/data_2`, 650 * MB, false, CAT.library),
          ]),
        ]),
      ]),
      createNode("com.apple.Safari", `${h}/Library/Caches/com.apple.Safari`, 1.8 * GB, true, CAT.library, [
        createNode("WebKitCache", `${h}/Library/Caches/com.apple.Safari/WebKitCache`, 1.2 * GB, true, CAT.library, [
          createNode("Version 16", `${h}/Library/Caches/com.apple.Safari/WebKitCache/Version 16`, 1.2 * GB, true, CAT.library, [
            createNode("Blobs", `${h}/Library/Caches/com.apple.Safari/WebKitCache/Version 16/Blobs`, 780 * MB, false, CAT.library),
            createNode("Records", `${h}/Library/Caches/com.apple.Safari/WebKitCache/Version 16/Records`, 420 * MB, false, CAT.library),
          ]),
        ]),
        createNode("fsCachedData", `${h}/Library/Caches/com.apple.Safari/fsCachedData`, 600 * MB, true, CAT.library, [
          createNode("cache_001.data", `${h}/Library/Caches/com.apple.Safari/fsCachedData/cache_001.data`, 350 * MB, false, CAT.library),
          createNode("cache_002.data", `${h}/Library/Caches/com.apple.Safari/fsCachedData/cache_002.data`, 250 * MB, false, CAT.library),
        ]),
      ]),
      createNode("com.spotify.client", `${h}/Library/Caches/com.spotify.client`, 1.5 * GB, true, CAT.library, [
        createNode("Data", `${h}/Library/Caches/com.spotify.client/Data`, 1.5 * GB, true, CAT.library, [
          createNode("offline-cache", `${h}/Library/Caches/com.spotify.client/Data/offline-cache`, 980 * MB, false, CAT.library),
          createNode("image-cache", `${h}/Library/Caches/com.spotify.client/Data/image-cache`, 520 * MB, false, CAT.library),
        ]),
      ]),
      createNode("com.microsoft.VSCode", `${h}/Library/Caches/com.microsoft.VSCode`, 1.2 * GB, true, CAT.library, [
        createNode("Cache_Data", `${h}/Library/Caches/com.microsoft.VSCode/Cache_Data`, 1.2 * GB, true, CAT.library, [
          createNode("data_0", `${h}/Library/Caches/com.microsoft.VSCode/Cache_Data/data_0`, 680 * MB, false, CAT.library),
          createNode("data_1", `${h}/Library/Caches/com.microsoft.VSCode/Cache_Data/data_1`, 520 * MB, false, CAT.library),
        ]),
      ]),
      createNode("com.tinyspeck.slackmacgap", `${h}/Library/Caches/com.tinyspeck.slackmacgap`, 620 * MB, true, CAT.library, [
        createNode("Cache.db", `${h}/Library/Caches/com.tinyspeck.slackmacgap/Cache.db`, 380 * MB, false, CAT.library),
        createNode("fsCachedData", `${h}/Library/Caches/com.tinyspeck.slackmacgap/fsCachedData`, 240 * MB, false, CAT.library),
      ]),
      createNode("com.hnc.Discord", `${h}/Library/Caches/com.hnc.Discord`, 480 * MB, true, CAT.library, [
        createNode("Cache_Data", `${h}/Library/Caches/com.hnc.Discord/Cache_Data`, 480 * MB, true, CAT.library, [
          createNode("data_0", `${h}/Library/Caches/com.hnc.Discord/Cache_Data/data_0`, 280 * MB, false, CAT.library),
          createNode("data_1", `${h}/Library/Caches/com.hnc.Discord/Cache_Data/data_1`, 200 * MB, false, CAT.library),
        ]),
      ]),
      createNode("org.mozilla.firefox", `${h}/Library/Caches/org.mozilla.firefox`, 420 * MB, true, CAT.library, [
        createNode("profiles", `${h}/Library/Caches/org.mozilla.firefox/profiles`, 420 * MB, true, CAT.library, [
          createNode("cache2", `${h}/Library/Caches/org.mozilla.firefox/profiles/cache2`, 420 * MB, true, CAT.library, [
            createNode("entries", `${h}/Library/Caches/org.mozilla.firefox/profiles/cache2/entries`, 420 * MB, false, CAT.library),
          ]),
        ]),
      ]),
      createNode("Yarn", `${h}/Library/Caches/Yarn`, 580 * MB, true, CAT.library, [
        createNode("v6", `${h}/Library/Caches/Yarn/v6`, 580 * MB, true, CAT.library, [
          createNode("npm-react-19.0.0.tgz", `${h}/Library/Caches/Yarn/v6/npm-react-19.0.0.tgz`, 180 * MB, false, CAT.library),
          createNode("npm-typescript-5.4.2.tgz", `${h}/Library/Caches/Yarn/v6/npm-typescript-5.4.2.tgz`, 200 * MB, false, CAT.library),
          createNode("npm-webpack-5.90.0.tgz", `${h}/Library/Caches/Yarn/v6/npm-webpack-5.90.0.tgz`, 200 * MB, false, CAT.library),
        ]),
      ]),
      createNode("pip", `${h}/Library/Caches/pip`, 820 * MB, true, CAT.library, [
        createNode("http-v2", `${h}/Library/Caches/pip/http-v2`, 520 * MB, true, CAT.library, [
          createNode("cache.db", `${h}/Library/Caches/pip/http-v2/cache.db`, 520 * MB, false, CAT.library),
        ]),
        createNode("wheels", `${h}/Library/Caches/pip/wheels`, 300 * MB, true, CAT.library, [
          createNode("numpy-1.26.4.whl", `${h}/Library/Caches/pip/wheels/numpy-1.26.4.whl`, 180 * MB, false, CAT.library),
          createNode("torch-2.2.0.whl", `${h}/Library/Caches/pip/wheels/torch-2.2.0.whl`, 120 * MB, false, CAT.library),
        ]),
      ]),
      createNode("Homebrew", `${h}/Library/Caches/Homebrew`, 1.4 * GB, true, CAT.library, [
        createNode("downloads", `${h}/Library/Caches/Homebrew/downloads`, 1.4 * GB, true, CAT.library, [
          createNode("ffmpeg--7.0.tar.gz", `${h}/Library/Caches/Homebrew/downloads/ffmpeg--7.0.tar.gz`, 450 * MB, false, CAT.library),
          createNode("node--22.0.0.tar.xz", `${h}/Library/Caches/Homebrew/downloads/node--22.0.0.tar.xz`, 380 * MB, false, CAT.library),
          createNode("python@3.12--3.12.2.tar.xz", `${h}/Library/Caches/Homebrew/downloads/python@3.12--3.12.2.tar.xz`, 320 * MB, false, CAT.library),
          createNode("rust--1.77.0.tar.xz", `${h}/Library/Caches/Homebrew/downloads/rust--1.77.0.tar.xz`, 250 * MB, false, CAT.library),
        ]),
      ]),
      createNode("com.apple.nsurlsessiond", `${h}/Library/Caches/com.apple.nsurlsessiond`, 680 * MB, true, CAT.library, [
        createNode("Downloads", `${h}/Library/Caches/com.apple.nsurlsessiond/Downloads`, 680 * MB, true, CAT.library, [
          createNode("fsCachedData", `${h}/Library/Caches/com.apple.nsurlsessiond/Downloads/fsCachedData`, 680 * MB, false, CAT.library),
        ]),
      ]),
      createNode("com.apple.DiskImages", `${h}/Library/Caches/com.apple.DiskImages`, 700 * MB, true, CAT.library, [
        createNode("images.plist", `${h}/Library/Caches/com.apple.DiskImages/images.plist`, 350 * MB, false, CAT.library),
        createNode("shadow_files", `${h}/Library/Caches/com.apple.DiskImages/shadow_files`, 350 * MB, false, CAT.library),
      ]),
    ]),
    // Developer – 14 GB
    createNode("Developer", `${h}/Library/Developer`, 14 * GB, true, CAT.library, [
      createNode("Xcode", `${h}/Library/Developer/Xcode`, 10 * GB, true, CAT.library, [
        createNode("DerivedData", `${h}/Library/Developer/Xcode/DerivedData`, 5.5 * GB, true, CAT.library, [
          createNode("MyApp-abc123def456", `${h}/Library/Developer/Xcode/DerivedData/MyApp-abc123def456`, 2.2 * GB, true, CAT.library, [
            createNode("Build", `${h}/Library/Developer/Xcode/DerivedData/MyApp-abc123def456/Build`, 1.8 * GB, true, CAT.library, [
              createNode("Intermediates.noindex", `${h}/Library/Developer/Xcode/DerivedData/MyApp-abc123def456/Build/Intermediates.noindex`, 1.2 * GB, false, CAT.library),
              createNode("Products", `${h}/Library/Developer/Xcode/DerivedData/MyApp-abc123def456/Build/Products`, 600 * MB, false, CAT.library),
            ]),
            createNode("SourcePackages", `${h}/Library/Developer/Xcode/DerivedData/MyApp-abc123def456/SourcePackages`, 400 * MB, true, CAT.library, [
              createNode("checkouts", `${h}/Library/Developer/Xcode/DerivedData/MyApp-abc123def456/SourcePackages/checkouts`, 250 * MB, false, CAT.library),
              createNode("artifacts", `${h}/Library/Developer/Xcode/DerivedData/MyApp-abc123def456/SourcePackages/artifacts`, 150 * MB, false, CAT.library),
            ]),
          ]),
          createNode("SideProject-789ghi012jkl", `${h}/Library/Developer/Xcode/DerivedData/SideProject-789ghi012jkl`, 1.8 * GB, true, CAT.library, [
            createNode("Build", `${h}/Library/Developer/Xcode/DerivedData/SideProject-789ghi012jkl/Build`, 1.5 * GB, true, CAT.library, [
              createNode("Intermediates.noindex", `${h}/Library/Developer/Xcode/DerivedData/SideProject-789ghi012jkl/Build/Intermediates.noindex`, 1 * GB, false, CAT.library),
              createNode("Products", `${h}/Library/Developer/Xcode/DerivedData/SideProject-789ghi012jkl/Build/Products`, 500 * MB, false, CAT.library),
            ]),
            createNode("Index.noindex", `${h}/Library/Developer/Xcode/DerivedData/SideProject-789ghi012jkl/Index.noindex`, 300 * MB, false, CAT.library),
          ]),
          createNode("TestApp-mno345pqr678", `${h}/Library/Developer/Xcode/DerivedData/TestApp-mno345pqr678`, 1.5 * GB, true, CAT.library, [
            createNode("Build", `${h}/Library/Developer/Xcode/DerivedData/TestApp-mno345pqr678/Build`, 1.2 * GB, true, CAT.library, [
              createNode("Intermediates.noindex", `${h}/Library/Developer/Xcode/DerivedData/TestApp-mno345pqr678/Build/Intermediates.noindex`, 800 * MB, false, CAT.library),
              createNode("Products", `${h}/Library/Developer/Xcode/DerivedData/TestApp-mno345pqr678/Build/Products`, 400 * MB, false, CAT.library),
            ]),
            createNode("Index.noindex", `${h}/Library/Developer/Xcode/DerivedData/TestApp-mno345pqr678/Index.noindex`, 300 * MB, false, CAT.library),
          ]),
        ]),
        createNode("iOS DeviceSupport", `${h}/Library/Developer/Xcode/iOS DeviceSupport`, 3.5 * GB, true, CAT.library, [
          createNode("17.4 (21E219)", `${h}/Library/Developer/Xcode/iOS DeviceSupport/17.4 (21E219)`, 2 * GB, true, CAT.library, [
            createNode("Symbols", `${h}/Library/Developer/Xcode/iOS DeviceSupport/17.4 (21E219)/Symbols`, 2 * GB, true, CAT.library, [
              createNode("System", `${h}/Library/Developer/Xcode/iOS DeviceSupport/17.4 (21E219)/Symbols/System`, 1.2 * GB, false, CAT.library),
              createNode("usr", `${h}/Library/Developer/Xcode/iOS DeviceSupport/17.4 (21E219)/Symbols/usr`, 800 * MB, false, CAT.library),
            ]),
          ]),
          createNode("16.6 (20G75)", `${h}/Library/Developer/Xcode/iOS DeviceSupport/16.6 (20G75)`, 1.5 * GB, true, CAT.library, [
            createNode("Symbols", `${h}/Library/Developer/Xcode/iOS DeviceSupport/16.6 (20G75)/Symbols`, 1.5 * GB, true, CAT.library, [
              createNode("System", `${h}/Library/Developer/Xcode/iOS DeviceSupport/16.6 (20G75)/Symbols/System`, 900 * MB, false, CAT.library),
              createNode("usr", `${h}/Library/Developer/Xcode/iOS DeviceSupport/16.6 (20G75)/Symbols/usr`, 600 * MB, false, CAT.library),
            ]),
          ]),
        ]),
        createNode("Archives", `${h}/Library/Developer/Xcode/Archives`, 1 * GB, true, CAT.library, [
          createNode("2024-02-15", `${h}/Library/Developer/Xcode/Archives/2024-02-15`, 600 * MB, true, CAT.library, [
            createNode("MyApp 2024-02-15.xcarchive", `${h}/Library/Developer/Xcode/Archives/2024-02-15/MyApp 2024-02-15.xcarchive`, 600 * MB, false, CAT.library),
          ]),
          createNode("2024-01-20", `${h}/Library/Developer/Xcode/Archives/2024-01-20`, 400 * MB, true, CAT.library, [
            createNode("MyApp 2024-01-20.xcarchive", `${h}/Library/Developer/Xcode/Archives/2024-01-20/MyApp 2024-01-20.xcarchive`, 400 * MB, false, CAT.library),
          ]),
        ]),
      ]),
      createNode("CoreSimulator", `${h}/Library/Developer/CoreSimulator`, 4 * GB, true, CAT.library, [
        createNode("Devices", `${h}/Library/Developer/CoreSimulator/Devices`, 3.2 * GB, true, CAT.library, [
          createNode("A1B2C3D4-E5F6-7890-ABCD-EF1234567890", `${h}/Library/Developer/CoreSimulator/Devices/A1B2C3D4-E5F6-7890-ABCD-EF1234567890`, 1.8 * GB, true, CAT.library, [
            createNode("data", `${h}/Library/Developer/CoreSimulator/Devices/A1B2C3D4-E5F6-7890-ABCD-EF1234567890/data`, 1.8 * GB, true, CAT.library, [
              createNode("Containers", `${h}/Library/Developer/CoreSimulator/Devices/A1B2C3D4-E5F6-7890-ABCD-EF1234567890/data/Containers`, 1.2 * GB, false, CAT.library),
              createNode("Library", `${h}/Library/Developer/CoreSimulator/Devices/A1B2C3D4-E5F6-7890-ABCD-EF1234567890/data/Library`, 600 * MB, false, CAT.library),
            ]),
          ]),
          createNode("F1E2D3C4-B5A6-9870-FEDC-BA0987654321", `${h}/Library/Developer/CoreSimulator/Devices/F1E2D3C4-B5A6-9870-FEDC-BA0987654321`, 1.4 * GB, true, CAT.library, [
            createNode("data", `${h}/Library/Developer/CoreSimulator/Devices/F1E2D3C4-B5A6-9870-FEDC-BA0987654321/data`, 1.4 * GB, true, CAT.library, [
              createNode("Containers", `${h}/Library/Developer/CoreSimulator/Devices/F1E2D3C4-B5A6-9870-FEDC-BA0987654321/data/Containers`, 900 * MB, false, CAT.library),
              createNode("Library", `${h}/Library/Developer/CoreSimulator/Devices/F1E2D3C4-B5A6-9870-FEDC-BA0987654321/data/Library`, 500 * MB, false, CAT.library),
            ]),
          ]),
        ]),
        createNode("Caches", `${h}/Library/Developer/CoreSimulator/Caches`, 800 * MB, true, CAT.library, [
          createNode("dyld", `${h}/Library/Developer/CoreSimulator/Caches/dyld`, 800 * MB, true, CAT.library, [
            createNode("dyld_sim_shared_cache_arm64", `${h}/Library/Developer/CoreSimulator/Caches/dyld/dyld_sim_shared_cache_arm64`, 800 * MB, false, CAT.library),
          ]),
        ]),
      ]),
    ]),
    // Containers – 8 GB (Docker)
    createNode("Containers", `${h}/Library/Containers`, 8 * GB, true, CAT.library, [
      createNode("com.docker.docker", `${h}/Library/Containers/com.docker.docker`, 7.2 * GB, true, CAT.library, [
        createNode("Data", `${h}/Library/Containers/com.docker.docker/Data`, 7.2 * GB, true, CAT.library, [
          createNode("vms", `${h}/Library/Containers/com.docker.docker/Data/vms`, 5.8 * GB, true, CAT.library, [
            createNode("0", `${h}/Library/Containers/com.docker.docker/Data/vms/0`, 5.8 * GB, true, CAT.library, [
              createNode("data", `${h}/Library/Containers/com.docker.docker/Data/vms/0/data`, 5.8 * GB, true, CAT.library, [
                createNode("Docker.raw", `${h}/Library/Containers/com.docker.docker/Data/vms/0/data/Docker.raw`, 5.8 * GB, false, CAT.library),
              ]),
            ]),
          ]),
          createNode("docker.sock", `${h}/Library/Containers/com.docker.docker/Data/docker.sock`, 200 * MB, false, CAT.library),
          createNode("log", `${h}/Library/Containers/com.docker.docker/Data/log`, 1.2 * GB, true, CAT.library, [
            createNode("vm", `${h}/Library/Containers/com.docker.docker/Data/log/vm`, 800 * MB, true, CAT.library, [
              createNode("dockerd.log", `${h}/Library/Containers/com.docker.docker/Data/log/vm/dockerd.log`, 500 * MB, false, CAT.library),
              createNode("containerd.log", `${h}/Library/Containers/com.docker.docker/Data/log/vm/containerd.log`, 300 * MB, false, CAT.library),
            ]),
            createNode("host", `${h}/Library/Containers/com.docker.docker/Data/log/host`, 400 * MB, true, CAT.library, [
              createNode("Docker Desktop.log", `${h}/Library/Containers/com.docker.docker/Data/log/host/Docker Desktop.log`, 400 * MB, false, CAT.library),
            ]),
          ]),
        ]),
      ]),
      createNode("com.apple.mail", `${h}/Library/Containers/com.apple.mail`, 800 * MB, true, CAT.library, [
        createNode("Data", `${h}/Library/Containers/com.apple.mail/Data`, 800 * MB, true, CAT.library, [
          createNode("Library", `${h}/Library/Containers/com.apple.mail/Data/Library`, 800 * MB, true, CAT.library, [
            createNode("Mail Downloads", `${h}/Library/Containers/com.apple.mail/Data/Library/Mail Downloads`, 500 * MB, false, CAT.library),
            createNode("Caches", `${h}/Library/Containers/com.apple.mail/Data/Library/Caches`, 300 * MB, false, CAT.library),
          ]),
        ]),
      ]),
    ]),
    // Mail – 4 GB
    createNode("Mail", `${h}/Library/Mail`, 4 * GB, true, CAT.library, [
      createNode("V10", `${h}/Library/Mail/V10`, 4 * GB, true, CAT.library, [
        createNode("MailData", `${h}/Library/Mail/V10/MailData`, 1.5 * GB, true, CAT.library, [
          createNode("Envelope Index", `${h}/Library/Mail/V10/MailData/Envelope Index`, 800 * MB, false, CAT.library),
          createNode("Envelope Index-shm", `${h}/Library/Mail/V10/MailData/Envelope Index-shm`, 400 * MB, false, CAT.library),
          createNode("Envelope Index-wal", `${h}/Library/Mail/V10/MailData/Envelope Index-wal`, 300 * MB, false, CAT.library),
        ]),
        createNode("IMAP-account@work.com", `${h}/Library/Mail/V10/IMAP-account@work.com`, 2.5 * GB, true, CAT.library, [
          createNode("INBOX.mbox", `${h}/Library/Mail/V10/IMAP-account@work.com/INBOX.mbox`, 1.5 * GB, true, CAT.library, [
            createNode("Messages", `${h}/Library/Mail/V10/IMAP-account@work.com/INBOX.mbox/Messages`, 1.5 * GB, true, CAT.library, [
              createNode("messages-data.emlx", `${h}/Library/Mail/V10/IMAP-account@work.com/INBOX.mbox/Messages/messages-data.emlx`, 1.5 * GB, false, CAT.library),
            ]),
          ]),
          createNode("Sent Messages.mbox", `${h}/Library/Mail/V10/IMAP-account@work.com/Sent Messages.mbox`, 1 * GB, true, CAT.library, [
            createNode("Messages", `${h}/Library/Mail/V10/IMAP-account@work.com/Sent Messages.mbox/Messages`, 1 * GB, true, CAT.library, [
              createNode("sent-data.emlx", `${h}/Library/Mail/V10/IMAP-account@work.com/Sent Messages.mbox/Messages/sent-data.emlx`, 1 * GB, false, CAT.library),
            ]),
          ]),
        ]),
      ]),
    ]),
  ]);
  // ── Projects (~55 GB) ────────────────────────────────────────────
  const projects = createNode("Projects", `${h}/Projects`, 55 * GB, true, CAT.other, [
    // Chromium source – 25 GB
    createNode("chromium", `${h}/Projects/chromium`, 25 * GB, true, CAT.other, [
      createNode("src", `${h}/Projects/chromium/src`, 24 * GB, true, CAT.other, [
        createNode("third_party", `${h}/Projects/chromium/src/third_party`, 8.5 * GB, true, CAT.other, [
          createNode("blink", `${h}/Projects/chromium/src/third_party/blink`, 2.8 * GB, true, CAT.other, [
            createNode("renderer", `${h}/Projects/chromium/src/third_party/blink/renderer`, 2 * GB, true, CAT.other, [
              createNode("core", `${h}/Projects/chromium/src/third_party/blink/renderer/core`, 1.2 * GB, true, CAT.other, [
                createNode("layout", `${h}/Projects/chromium/src/third_party/blink/renderer/core/layout`, 150 * MB, true, CAT.other, [
                  createNode("layout_box.cc", `${h}/Projects/chromium/src/third_party/blink/renderer/core/layout/layout_box.cc`, 32 * MB, false, CAT.other),
                  createNode("layout_box.h", `${h}/Projects/chromium/src/third_party/blink/renderer/core/layout/layout_box.h`, 18 * MB, false, CAT.other),
                  createNode("layout_block_flow.cc", `${h}/Projects/chromium/src/third_party/blink/renderer/core/layout/layout_block_flow.cc`, 28 * MB, false, CAT.other),
                  createNode("layout_block_flow.h", `${h}/Projects/chromium/src/third_party/blink/renderer/core/layout/layout_block_flow.h`, 14 * MB, false, CAT.other),
                  createNode("layout_inline.cc", `${h}/Projects/chromium/src/third_party/blink/renderer/core/layout/layout_inline.cc`, 22 * MB, false, CAT.other),
                  createNode("layout_object.cc", `${h}/Projects/chromium/src/third_party/blink/renderer/core/layout/layout_object.cc`, 20 * MB, false, CAT.other),
                  createNode("layout_object.h", `${h}/Projects/chromium/src/third_party/blink/renderer/core/layout/layout_object.h`, 16 * MB, false, CAT.other),
                ]),
                createNode("paint", `${h}/Projects/chromium/src/third_party/blink/renderer/core/paint`, 130 * MB, true, CAT.other, [
                  createNode("paint_layer.cc", `${h}/Projects/chromium/src/third_party/blink/renderer/core/paint/paint_layer.cc`, 35 * MB, false, CAT.other),
                  createNode("paint_layer.h", `${h}/Projects/chromium/src/third_party/blink/renderer/core/paint/paint_layer.h`, 15 * MB, false, CAT.other),
                  createNode("box_painter.cc", `${h}/Projects/chromium/src/third_party/blink/renderer/core/paint/box_painter.cc`, 28 * MB, false, CAT.other),
                  createNode("object_painter.cc", `${h}/Projects/chromium/src/third_party/blink/renderer/core/paint/object_painter.cc`, 22 * MB, false, CAT.other),
                  createNode("compositing_state.cc", `${h}/Projects/chromium/src/third_party/blink/renderer/core/paint/compositing_state.cc`, 18 * MB, false, CAT.other),
                  createNode("BUILD.gn", `${h}/Projects/chromium/src/third_party/blink/renderer/core/paint/BUILD.gn`, 12 * MB, false, CAT.other),
                ]),
                createNode("css", `${h}/Projects/chromium/src/third_party/blink/renderer/core/css`, 180 * MB, true, CAT.other, [
                  createNode("css_selector.cc", `${h}/Projects/chromium/src/third_party/blink/renderer/core/css/css_selector.cc`, 25 * MB, false, CAT.other),
                  createNode("css_property_parser.cc", `${h}/Projects/chromium/src/third_party/blink/renderer/core/css/css_property_parser.cc`, 30 * MB, false, CAT.other),
                  createNode("style_resolver.cc", `${h}/Projects/chromium/src/third_party/blink/renderer/core/css/style_resolver.cc`, 28 * MB, false, CAT.other),
                  createNode("css_value.cc", `${h}/Projects/chromium/src/third_party/blink/renderer/core/css/css_value.cc`, 22 * MB, false, CAT.other),
                  createNode("computed_style.cc", `${h}/Projects/chromium/src/third_party/blink/renderer/core/css/computed_style.cc`, 35 * MB, false, CAT.other),
                  createNode("css_parser_impl.cc", `${h}/Projects/chromium/src/third_party/blink/renderer/core/css/css_parser_impl.cc`, 25 * MB, false, CAT.other),
                  createNode("BUILD.gn", `${h}/Projects/chromium/src/third_party/blink/renderer/core/css/BUILD.gn`, 15 * MB, false, CAT.other),
                ]),
                createNode("dom", `${h}/Projects/chromium/src/third_party/blink/renderer/core/dom`, 160 * MB, true, CAT.other, [
                  createNode("document.cc", `${h}/Projects/chromium/src/third_party/blink/renderer/core/dom/document.cc`, 38 * MB, false, CAT.other),
                  createNode("document.h", `${h}/Projects/chromium/src/third_party/blink/renderer/core/dom/document.h`, 20 * MB, false, CAT.other),
                  createNode("element.cc", `${h}/Projects/chromium/src/third_party/blink/renderer/core/dom/element.cc`, 32 * MB, false, CAT.other),
                  createNode("node.cc", `${h}/Projects/chromium/src/third_party/blink/renderer/core/dom/node.cc`, 28 * MB, false, CAT.other),
                  createNode("tree_scope.cc", `${h}/Projects/chromium/src/third_party/blink/renderer/core/dom/tree_scope.cc`, 22 * MB, false, CAT.other),
                  createNode("shadow_root.cc", `${h}/Projects/chromium/src/third_party/blink/renderer/core/dom/shadow_root.cc`, 20 * MB, false, CAT.other),
                ]),
                createNode("html", `${h}/Projects/chromium/src/third_party/blink/renderer/core/html`, 140 * MB, true, CAT.other, [
                  createNode("html_element.cc", `${h}/Projects/chromium/src/third_party/blink/renderer/core/html/html_element.cc`, 30 * MB, false, CAT.other),
                  createNode("html_input_element.cc", `${h}/Projects/chromium/src/third_party/blink/renderer/core/html/html_input_element.cc`, 28 * MB, false, CAT.other),
                  createNode("html_media_element.cc", `${h}/Projects/chromium/src/third_party/blink/renderer/core/html/html_media_element.cc`, 25 * MB, false, CAT.other),
                  createNode("html_document.cc", `${h}/Projects/chromium/src/third_party/blink/renderer/core/html/html_document.cc`, 22 * MB, false, CAT.other),
                  createNode("canvas_rendering_context_2d.cc", `${h}/Projects/chromium/src/third_party/blink/renderer/core/html/canvas_rendering_context_2d.cc`, 20 * MB, false, CAT.other),
                  createNode("BUILD.gn", `${h}/Projects/chromium/src/third_party/blink/renderer/core/html/BUILD.gn`, 15 * MB, false, CAT.other),
                ]),
                createNode("svg", `${h}/Projects/chromium/src/third_party/blink/renderer/core/svg`, 100 * MB, true, CAT.other, [
                  createNode("svg_element.cc", `${h}/Projects/chromium/src/third_party/blink/renderer/core/svg/svg_element.cc`, 28 * MB, false, CAT.other),
                  createNode("svg_path_parser.cc", `${h}/Projects/chromium/src/third_party/blink/renderer/core/svg/svg_path_parser.cc`, 22 * MB, false, CAT.other),
                  createNode("svg_animated_type.cc", `${h}/Projects/chromium/src/third_party/blink/renderer/core/svg/svg_animated_type.cc`, 18 * MB, false, CAT.other),
                  createNode("svg_graphics_element.cc", `${h}/Projects/chromium/src/third_party/blink/renderer/core/svg/svg_graphics_element.cc`, 16 * MB, false, CAT.other),
                  createNode("BUILD.gn", `${h}/Projects/chromium/src/third_party/blink/renderer/core/svg/BUILD.gn`, 16 * MB, false, CAT.other),
                ]),
                createNode("editing", `${h}/Projects/chromium/src/third_party/blink/renderer/core/editing`, 90 * MB, true, CAT.other, [
                  createNode("editing_utilities.cc", `${h}/Projects/chromium/src/third_party/blink/renderer/core/editing/editing_utilities.cc`, 25 * MB, false, CAT.other),
                  createNode("selection_controller.cc", `${h}/Projects/chromium/src/third_party/blink/renderer/core/editing/selection_controller.cc`, 22 * MB, false, CAT.other),
                  createNode("visible_position.cc", `${h}/Projects/chromium/src/third_party/blink/renderer/core/editing/visible_position.cc`, 18 * MB, false, CAT.other),
                  createNode("commands.cc", `${h}/Projects/chromium/src/third_party/blink/renderer/core/editing/commands.cc`, 25 * MB, false, CAT.other),
                ]),
                createNode("frame", `${h}/Projects/chromium/src/third_party/blink/renderer/core/frame`, 130 * MB, true, CAT.other, [
                  createNode("local_frame.cc", `${h}/Projects/chromium/src/third_party/blink/renderer/core/frame/local_frame.cc`, 35 * MB, false, CAT.other),
                  createNode("local_frame_view.cc", `${h}/Projects/chromium/src/third_party/blink/renderer/core/frame/local_frame_view.cc`, 30 * MB, false, CAT.other),
                  createNode("remote_frame.cc", `${h}/Projects/chromium/src/third_party/blink/renderer/core/frame/remote_frame.cc`, 22 * MB, false, CAT.other),
                  createNode("settings.cc", `${h}/Projects/chromium/src/third_party/blink/renderer/core/frame/settings.cc`, 18 * MB, false, CAT.other),
                  createNode("web_frame_widget_impl.cc", `${h}/Projects/chromium/src/third_party/blink/renderer/core/frame/web_frame_widget_impl.cc`, 25 * MB, false, CAT.other),
                ]),
                createNode("loader", `${h}/Projects/chromium/src/third_party/blink/renderer/core/loader`, 70 * MB, true, CAT.other, [
                  createNode("document_loader.cc", `${h}/Projects/chromium/src/third_party/blink/renderer/core/loader/document_loader.cc`, 25 * MB, false, CAT.other),
                  createNode("frame_loader.cc", `${h}/Projects/chromium/src/third_party/blink/renderer/core/loader/frame_loader.cc`, 22 * MB, false, CAT.other),
                  createNode("resource_fetcher.cc", `${h}/Projects/chromium/src/third_party/blink/renderer/core/loader/resource_fetcher.cc`, 23 * MB, false, CAT.other),
                ]),
                createNode("page", `${h}/Projects/chromium/src/third_party/blink/renderer/core/page`, 50 * MB, true, CAT.other, [
                  createNode("page.cc", `${h}/Projects/chromium/src/third_party/blink/renderer/core/page/page.cc`, 18 * MB, false, CAT.other),
                  createNode("chrome_client.cc", `${h}/Projects/chromium/src/third_party/blink/renderer/core/page/chrome_client.cc`, 15 * MB, false, CAT.other),
                  createNode("focus_controller.cc", `${h}/Projects/chromium/src/third_party/blink/renderer/core/page/focus_controller.cc`, 17 * MB, false, CAT.other),
                ]),
              ]),
              createNode("modules", `${h}/Projects/chromium/src/third_party/blink/renderer/modules`, 800 * MB, true, CAT.other, [
                createNode("webgl", `${h}/Projects/chromium/src/third_party/blink/renderer/modules/webgl`, 200 * MB, true, CAT.other, [
                  createNode("webgl_rendering_context_base.cc", `${h}/Projects/chromium/src/third_party/blink/renderer/modules/webgl/webgl_rendering_context_base.cc`, 55 * MB, false, CAT.other),
                  createNode("webgl2_rendering_context.cc", `${h}/Projects/chromium/src/third_party/blink/renderer/modules/webgl/webgl2_rendering_context.cc`, 45 * MB, false, CAT.other),
                  createNode("webgl_buffer.cc", `${h}/Projects/chromium/src/third_party/blink/renderer/modules/webgl/webgl_buffer.cc`, 30 * MB, false, CAT.other),
                  createNode("webgl_shader.cc", `${h}/Projects/chromium/src/third_party/blink/renderer/modules/webgl/webgl_shader.cc`, 35 * MB, false, CAT.other),
                  createNode("BUILD.gn", `${h}/Projects/chromium/src/third_party/blink/renderer/modules/webgl/BUILD.gn`, 35 * MB, false, CAT.other),
                ]),
                createNode("webaudio", `${h}/Projects/chromium/src/third_party/blink/renderer/modules/webaudio`, 180 * MB, true, CAT.other, [
                  createNode("audio_context.cc", `${h}/Projects/chromium/src/third_party/blink/renderer/modules/webaudio/audio_context.cc`, 45 * MB, false, CAT.other),
                  createNode("audio_node.cc", `${h}/Projects/chromium/src/third_party/blink/renderer/modules/webaudio/audio_node.cc`, 40 * MB, false, CAT.other),
                  createNode("audio_worklet.cc", `${h}/Projects/chromium/src/third_party/blink/renderer/modules/webaudio/audio_worklet.cc`, 35 * MB, false, CAT.other),
                  createNode("oscillator_node.cc", `${h}/Projects/chromium/src/third_party/blink/renderer/modules/webaudio/oscillator_node.cc`, 30 * MB, false, CAT.other),
                  createNode("BUILD.gn", `${h}/Projects/chromium/src/third_party/blink/renderer/modules/webaudio/BUILD.gn`, 30 * MB, false, CAT.other),
                ]),
                createNode("indexeddb", `${h}/Projects/chromium/src/third_party/blink/renderer/modules/indexeddb`, 170 * MB, true, CAT.other, [
                  createNode("idb_database.cc", `${h}/Projects/chromium/src/third_party/blink/renderer/modules/indexeddb/idb_database.cc`, 45 * MB, false, CAT.other),
                  createNode("idb_transaction.cc", `${h}/Projects/chromium/src/third_party/blink/renderer/modules/indexeddb/idb_transaction.cc`, 40 * MB, false, CAT.other),
                  createNode("idb_object_store.cc", `${h}/Projects/chromium/src/third_party/blink/renderer/modules/indexeddb/idb_object_store.cc`, 35 * MB, false, CAT.other),
                  createNode("idb_cursor.cc", `${h}/Projects/chromium/src/third_party/blink/renderer/modules/indexeddb/idb_cursor.cc`, 25 * MB, false, CAT.other),
                  createNode("idb_factory.cc", `${h}/Projects/chromium/src/third_party/blink/renderer/modules/indexeddb/idb_factory.cc`, 25 * MB, false, CAT.other),
                ]),
                createNode("serviceworkers", `${h}/Projects/chromium/src/third_party/blink/renderer/modules/serviceworkers`, 130 * MB, true, CAT.other, [
                  createNode("service_worker_container.cc", `${h}/Projects/chromium/src/third_party/blink/renderer/modules/serviceworkers/service_worker_container.cc`, 40 * MB, false, CAT.other),
                  createNode("service_worker_global_scope.cc", `${h}/Projects/chromium/src/third_party/blink/renderer/modules/serviceworkers/service_worker_global_scope.cc`, 35 * MB, false, CAT.other),
                  createNode("service_worker_registration.cc", `${h}/Projects/chromium/src/third_party/blink/renderer/modules/serviceworkers/service_worker_registration.cc`, 30 * MB, false, CAT.other),
                  createNode("fetch_event.cc", `${h}/Projects/chromium/src/third_party/blink/renderer/modules/serviceworkers/fetch_event.cc`, 25 * MB, false, CAT.other),
                ]),
                createNode("fetch", `${h}/Projects/chromium/src/third_party/blink/renderer/modules/fetch`, 120 * MB, true, CAT.other, [
                  createNode("fetch_manager.cc", `${h}/Projects/chromium/src/third_party/blink/renderer/modules/fetch/fetch_manager.cc`, 35 * MB, false, CAT.other),
                  createNode("request.cc", `${h}/Projects/chromium/src/third_party/blink/renderer/modules/fetch/request.cc`, 30 * MB, false, CAT.other),
                  createNode("response.cc", `${h}/Projects/chromium/src/third_party/blink/renderer/modules/fetch/response.cc`, 28 * MB, false, CAT.other),
                  createNode("body.cc", `${h}/Projects/chromium/src/third_party/blink/renderer/modules/fetch/body.cc`, 27 * MB, false, CAT.other),
                ]),
              ]),
            ]),
            createNode("web_tests", `${h}/Projects/chromium/src/third_party/blink/web_tests`, 800 * MB, true, CAT.other, [
              createNode("platform", `${h}/Projects/chromium/src/third_party/blink/web_tests/platform`, 500 * MB, true, CAT.other, [
                createNode("mac", `${h}/Projects/chromium/src/third_party/blink/web_tests/platform/mac`, 250 * MB, false, CAT.other),
                createNode("linux", `${h}/Projects/chromium/src/third_party/blink/web_tests/platform/linux`, 250 * MB, false, CAT.other),
              ]),
              createNode("external", `${h}/Projects/chromium/src/third_party/blink/web_tests/external`, 300 * MB, true, CAT.other, [
                createNode("wpt", `${h}/Projects/chromium/src/third_party/blink/web_tests/external/wpt`, 300 * MB, false, CAT.other),
              ]),
            ]),
          ]),
          createNode("llvm-build", `${h}/Projects/chromium/src/third_party/llvm-build`, 1.8 * GB, true, CAT.other, [
            createNode("Release+Asserts", `${h}/Projects/chromium/src/third_party/llvm-build/Release+Asserts`, 1.8 * GB, true, CAT.other, [
              createNode("bin", `${h}/Projects/chromium/src/third_party/llvm-build/Release+Asserts/bin`, 980 * MB, true, CAT.other, [
                createNode("clang", `${h}/Projects/chromium/src/third_party/llvm-build/Release+Asserts/bin/clang`, 320 * MB, false, CAT.other),
                createNode("clang++", `${h}/Projects/chromium/src/third_party/llvm-build/Release+Asserts/bin/clang++`, 280 * MB, false, CAT.other),
                createNode("lld", `${h}/Projects/chromium/src/third_party/llvm-build/Release+Asserts/bin/lld`, 220 * MB, false, CAT.other),
                createNode("llvm-ar", `${h}/Projects/chromium/src/third_party/llvm-build/Release+Asserts/bin/llvm-ar`, 160 * MB, false, CAT.other),
              ]),
              createNode("lib", `${h}/Projects/chromium/src/third_party/llvm-build/Release+Asserts/lib`, 820 * MB, true, CAT.other, [
                createNode("libclang.dylib", `${h}/Projects/chromium/src/third_party/llvm-build/Release+Asserts/lib/libclang.dylib`, 420 * MB, false, CAT.other),
                createNode("libLLVM.dylib", `${h}/Projects/chromium/src/third_party/llvm-build/Release+Asserts/lib/libLLVM.dylib`, 400 * MB, false, CAT.other),
              ]),
            ]),
          ]),
          createNode("dawn", `${h}/Projects/chromium/src/third_party/dawn`, 520 * MB, true, CAT.other, [
            createNode("src", `${h}/Projects/chromium/src/third_party/dawn/src`, 320 * MB, true, CAT.other, [
              createNode("dawn", `${h}/Projects/chromium/src/third_party/dawn/src/dawn`, 200 * MB, true, CAT.other, [
                createNode("native", `${h}/Projects/chromium/src/third_party/dawn/src/dawn/native`, 200 * MB, true, CAT.other, [
                  createNode("metal", `${h}/Projects/chromium/src/third_party/dawn/src/dawn/native/metal`, 80 * MB, false, CAT.other),
                  createNode("vulkan", `${h}/Projects/chromium/src/third_party/dawn/src/dawn/native/vulkan`, 70 * MB, false, CAT.other),
                  createNode("d3d12", `${h}/Projects/chromium/src/third_party/dawn/src/dawn/native/d3d12`, 50 * MB, false, CAT.other),
                ]),
              ]),
              createNode("tint", `${h}/Projects/chromium/src/third_party/dawn/src/tint`, 120 * MB, true, CAT.other, [
                createNode("reader", `${h}/Projects/chromium/src/third_party/dawn/src/tint/reader`, 60 * MB, false, CAT.other),
                createNode("writer", `${h}/Projects/chromium/src/third_party/dawn/src/tint/writer`, 60 * MB, false, CAT.other),
              ]),
            ]),
            createNode("third_party", `${h}/Projects/chromium/src/third_party/dawn/third_party`, 200 * MB, false, CAT.other),
          ]),
          createNode("pdfium", `${h}/Projects/chromium/src/third_party/pdfium`, 450 * MB, true, CAT.other, [
            createNode("core", `${h}/Projects/chromium/src/third_party/pdfium/core`, 250 * MB, true, CAT.other, [
              createNode("fpdfapi", `${h}/Projects/chromium/src/third_party/pdfium/core/fpdfapi`, 120 * MB, false, CAT.other),
              createNode("fxge", `${h}/Projects/chromium/src/third_party/pdfium/core/fxge`, 80 * MB, false, CAT.other),
              createNode("fxcrt", `${h}/Projects/chromium/src/third_party/pdfium/core/fxcrt`, 50 * MB, false, CAT.other),
            ]),
            createNode("fxjs", `${h}/Projects/chromium/src/third_party/pdfium/fxjs`, 200 * MB, false, CAT.other),
          ]),
          createNode("abseil-cpp", `${h}/Projects/chromium/src/third_party/abseil-cpp`, 380 * MB, true, CAT.other, [
            createNode("absl", `${h}/Projects/chromium/src/third_party/abseil-cpp/absl`, 380 * MB, true, CAT.other, [
              createNode("strings", `${h}/Projects/chromium/src/third_party/abseil-cpp/absl/strings`, 120 * MB, false, CAT.other),
              createNode("container", `${h}/Projects/chromium/src/third_party/abseil-cpp/absl/container`, 100 * MB, false, CAT.other),
              createNode("hash", `${h}/Projects/chromium/src/third_party/abseil-cpp/absl/hash`, 80 * MB, false, CAT.other),
              createNode("synchronization", `${h}/Projects/chromium/src/third_party/abseil-cpp/absl/synchronization`, 80 * MB, false, CAT.other),
            ]),
          ]),
          createNode("boringssl", `${h}/Projects/chromium/src/third_party/boringssl`, 350 * MB, true, CAT.other, [
            createNode("src", `${h}/Projects/chromium/src/third_party/boringssl/src`, 350 * MB, true, CAT.other, [
              createNode("crypto", `${h}/Projects/chromium/src/third_party/boringssl/src/crypto`, 200 * MB, false, CAT.other),
              createNode("ssl", `${h}/Projects/chromium/src/third_party/boringssl/src/ssl`, 150 * MB, false, CAT.other),
            ]),
          ]),
          createNode("skia", `${h}/Projects/chromium/src/third_party/skia`, 1.2 * GB, true, CAT.other, [
            createNode("src", `${h}/Projects/chromium/src/third_party/skia/src`, 750 * MB, true, CAT.other, [
              createNode("gpu", `${h}/Projects/chromium/src/third_party/skia/src/gpu`, 380 * MB, true, CAT.other, [
                createNode("ganesh", `${h}/Projects/chromium/src/third_party/skia/src/gpu/ganesh`, 180 * MB, false, CAT.other),
                createNode("graphite", `${h}/Projects/chromium/src/third_party/skia/src/gpu/graphite`, 200 * MB, false, CAT.other),
              ]),
              createNode("core", `${h}/Projects/chromium/src/third_party/skia/src/core`, 370 * MB, true, CAT.other, [
                createNode("SkCanvas.cpp", `${h}/Projects/chromium/src/third_party/skia/src/core/SkCanvas.cpp`, 120 * MB, false, CAT.other),
                createNode("SkPaint.cpp", `${h}/Projects/chromium/src/third_party/skia/src/core/SkPaint.cpp`, 80 * MB, false, CAT.other),
                createNode("SkPath.cpp", `${h}/Projects/chromium/src/third_party/skia/src/core/SkPath.cpp`, 90 * MB, false, CAT.other),
                createNode("SkBitmap.cpp", `${h}/Projects/chromium/src/third_party/skia/src/core/SkBitmap.cpp`, 80 * MB, false, CAT.other),
              ]),
            ]),
            createNode("third_party", `${h}/Projects/chromium/src/third_party/skia/third_party`, 450 * MB, true, CAT.other, [
              createNode("externals", `${h}/Projects/chromium/src/third_party/skia/third_party/externals`, 450 * MB, false, CAT.other),
            ]),
          ]),
          createNode("angle", `${h}/Projects/chromium/src/third_party/angle`, 500 * MB, true, CAT.other, [
            createNode("src", `${h}/Projects/chromium/src/third_party/angle/src`, 350 * MB, true, CAT.other, [
              createNode("libANGLE", `${h}/Projects/chromium/src/third_party/angle/src/libANGLE`, 200 * MB, false, CAT.other),
              createNode("libGLESv2", `${h}/Projects/chromium/src/third_party/angle/src/libGLESv2`, 150 * MB, false, CAT.other),
            ]),
            createNode("third_party", `${h}/Projects/chromium/src/third_party/angle/third_party`, 150 * MB, false, CAT.other),
          ]),
        ]),
        createNode("v8", `${h}/Projects/chromium/src/v8`, 3.2 * GB, true, CAT.other, [
          createNode("src", `${h}/Projects/chromium/src/v8/src`, 1.8 * GB, true, CAT.other, [
            createNode("compiler", `${h}/Projects/chromium/src/v8/src/compiler`, 350 * MB, true, CAT.other, [
              createNode("turbofan", `${h}/Projects/chromium/src/v8/src/compiler/turbofan`, 180 * MB, true, CAT.other, [
                createNode("graph-builder.cc", `${h}/Projects/chromium/src/v8/src/compiler/turbofan/graph-builder.cc`, 45 * MB, false, CAT.other),
                createNode("simplified-lowering.cc", `${h}/Projects/chromium/src/v8/src/compiler/turbofan/simplified-lowering.cc`, 40 * MB, false, CAT.other),
                createNode("instruction-selector.cc", `${h}/Projects/chromium/src/v8/src/compiler/turbofan/instruction-selector.cc`, 35 * MB, false, CAT.other),
                createNode("effect-control-linearizer.cc", `${h}/Projects/chromium/src/v8/src/compiler/turbofan/effect-control-linearizer.cc`, 30 * MB, false, CAT.other),
                createNode("pipeline.cc", `${h}/Projects/chromium/src/v8/src/compiler/turbofan/pipeline.cc`, 30 * MB, false, CAT.other),
              ]),
              createNode("bytecode-graph-builder.cc", `${h}/Projects/chromium/src/v8/src/compiler/bytecode-graph-builder.cc`, 55 * MB, false, CAT.other),
              createNode("js-call-reducer.cc", `${h}/Projects/chromium/src/v8/src/compiler/js-call-reducer.cc`, 50 * MB, false, CAT.other),
              createNode("wasm-compiler.cc", `${h}/Projects/chromium/src/v8/src/compiler/wasm-compiler.cc`, 65 * MB, false, CAT.other),
            ]),
            createNode("interpreter", `${h}/Projects/chromium/src/v8/src/interpreter`, 220 * MB, true, CAT.other, [
              createNode("bytecode-generator.cc", `${h}/Projects/chromium/src/v8/src/interpreter/bytecode-generator.cc`, 80 * MB, false, CAT.other),
              createNode("interpreter-assembler.cc", `${h}/Projects/chromium/src/v8/src/interpreter/interpreter-assembler.cc`, 50 * MB, false, CAT.other),
              createNode("bytecodes.cc", `${h}/Projects/chromium/src/v8/src/interpreter/bytecodes.cc`, 45 * MB, false, CAT.other),
              createNode("bytecode-array-builder.cc", `${h}/Projects/chromium/src/v8/src/interpreter/bytecode-array-builder.cc`, 45 * MB, false, CAT.other),
            ]),
            createNode("builtins", `${h}/Projects/chromium/src/v8/src/builtins`, 280 * MB, true, CAT.other, [
              createNode("builtins-array.cc", `${h}/Projects/chromium/src/v8/src/builtins/builtins-array.cc`, 55 * MB, false, CAT.other),
              createNode("builtins-string.cc", `${h}/Projects/chromium/src/v8/src/builtins/builtins-string.cc`, 45 * MB, false, CAT.other),
              createNode("builtins-object.cc", `${h}/Projects/chromium/src/v8/src/builtins/builtins-object.cc`, 40 * MB, false, CAT.other),
              createNode("builtins-promise.cc", `${h}/Projects/chromium/src/v8/src/builtins/builtins-promise.cc`, 38 * MB, false, CAT.other),
              createNode("builtins-regexp.cc", `${h}/Projects/chromium/src/v8/src/builtins/builtins-regexp.cc`, 35 * MB, false, CAT.other),
              createNode("builtins-typed-array.cc", `${h}/Projects/chromium/src/v8/src/builtins/builtins-typed-array.cc`, 32 * MB, false, CAT.other),
              createNode("builtins-collections.cc", `${h}/Projects/chromium/src/v8/src/builtins/builtins-collections.cc`, 35 * MB, false, CAT.other),
            ]),
            createNode("objects", `${h}/Projects/chromium/src/v8/src/objects`, 350 * MB, true, CAT.other, [
              createNode("js-objects.cc", `${h}/Projects/chromium/src/v8/src/objects/js-objects.cc`, 60 * MB, false, CAT.other),
              createNode("map.cc", `${h}/Projects/chromium/src/v8/src/objects/map.cc`, 55 * MB, false, CAT.other),
              createNode("string.cc", `${h}/Projects/chromium/src/v8/src/objects/string.cc`, 50 * MB, false, CAT.other),
              createNode("heap-object.cc", `${h}/Projects/chromium/src/v8/src/objects/heap-object.cc`, 45 * MB, false, CAT.other),
              createNode("fixed-array.cc", `${h}/Projects/chromium/src/v8/src/objects/fixed-array.cc`, 40 * MB, false, CAT.other),
              createNode("code.cc", `${h}/Projects/chromium/src/v8/src/objects/code.cc`, 40 * MB, false, CAT.other),
              createNode("feedback-vector.cc", `${h}/Projects/chromium/src/v8/src/objects/feedback-vector.cc`, 30 * MB, false, CAT.other),
              createNode("shared-function-info.cc", `${h}/Projects/chromium/src/v8/src/objects/shared-function-info.cc`, 30 * MB, false, CAT.other),
            ]),
            createNode("parsing", `${h}/Projects/chromium/src/v8/src/parsing`, 200 * MB, true, CAT.other, [
              createNode("parser.cc", `${h}/Projects/chromium/src/v8/src/parsing/parser.cc`, 65 * MB, false, CAT.other),
              createNode("scanner.cc", `${h}/Projects/chromium/src/v8/src/parsing/scanner.cc`, 45 * MB, false, CAT.other),
              createNode("preparser.cc", `${h}/Projects/chromium/src/v8/src/parsing/preparser.cc`, 50 * MB, false, CAT.other),
              createNode("expression-scope.cc", `${h}/Projects/chromium/src/v8/src/parsing/expression-scope.cc`, 40 * MB, false, CAT.other),
            ]),
            createNode("heap", `${h}/Projects/chromium/src/v8/src/heap`, 200 * MB, true, CAT.other, [
              createNode("heap.cc", `${h}/Projects/chromium/src/v8/src/heap/heap.cc`, 60 * MB, false, CAT.other),
              createNode("mark-compact.cc", `${h}/Projects/chromium/src/v8/src/heap/mark-compact.cc`, 50 * MB, false, CAT.other),
              createNode("scavenger.cc", `${h}/Projects/chromium/src/v8/src/heap/scavenger.cc`, 40 * MB, false, CAT.other),
              createNode("gc-tracer.cc", `${h}/Projects/chromium/src/v8/src/heap/gc-tracer.cc`, 30 * MB, false, CAT.other),
              createNode("memory-allocator.cc", `${h}/Projects/chromium/src/v8/src/heap/memory-allocator.cc`, 20 * MB, false, CAT.other),
            ]),
            createNode("wasm", `${h}/Projects/chromium/src/v8/src/wasm`, 200 * MB, true, CAT.other, [
              createNode("wasm-engine.cc", `${h}/Projects/chromium/src/v8/src/wasm/wasm-engine.cc`, 50 * MB, false, CAT.other),
              createNode("module-decoder.cc", `${h}/Projects/chromium/src/v8/src/wasm/module-decoder.cc`, 45 * MB, false, CAT.other),
              createNode("baseline-compiler.cc", `${h}/Projects/chromium/src/v8/src/wasm/baseline-compiler.cc`, 55 * MB, false, CAT.other),
              createNode("graph-builder-interface.cc", `${h}/Projects/chromium/src/v8/src/wasm/graph-builder-interface.cc`, 50 * MB, false, CAT.other),
            ]),
          ]),
          createNode("test", `${h}/Projects/chromium/src/v8/test`, 1.4 * GB, true, CAT.other, [
            createNode("mjsunit", `${h}/Projects/chromium/src/v8/test/mjsunit`, 520 * MB, false, CAT.other),
            createNode("cctest", `${h}/Projects/chromium/src/v8/test/cctest`, 480 * MB, false, CAT.other),
            createNode("unittests", `${h}/Projects/chromium/src/v8/test/unittests`, 400 * MB, false, CAT.other),
          ]),
        ]),
        createNode("out", `${h}/Projects/chromium/src/out`, 4.5 * GB, true, CAT.other, [
          createNode("Default", `${h}/Projects/chromium/src/out/Default`, 4.5 * GB, true, CAT.other, [
            createNode("obj", `${h}/Projects/chromium/src/out/Default/obj`, 2.2 * GB, true, CAT.other, [
              createNode("chrome", `${h}/Projects/chromium/src/out/Default/obj/chrome`, 500 * MB, true, CAT.other, [
                createNode("browser.stamp", `${h}/Projects/chromium/src/out/Default/obj/chrome/browser.stamp`, 200 * MB, false, CAT.other),
                createNode("renderer.o", `${h}/Projects/chromium/src/out/Default/obj/chrome/renderer.o`, 180 * MB, false, CAT.other),
                createNode("chrome_dll.o", `${h}/Projects/chromium/src/out/Default/obj/chrome/chrome_dll.o`, 120 * MB, false, CAT.other),
              ]),
              createNode("content", `${h}/Projects/chromium/src/out/Default/obj/content`, 450 * MB, true, CAT.other, [
                createNode("browser.o", `${h}/Projects/chromium/src/out/Default/obj/content/browser.o`, 180 * MB, false, CAT.other),
                createNode("renderer.o", `${h}/Projects/chromium/src/out/Default/obj/content/renderer.o`, 150 * MB, false, CAT.other),
                createNode("common.o", `${h}/Projects/chromium/src/out/Default/obj/content/common.o`, 120 * MB, false, CAT.other),
              ]),
              createNode("third_party", `${h}/Projects/chromium/src/out/Default/obj/third_party`, 450 * MB, true, CAT.other, [
                createNode("blink.o", `${h}/Projects/chromium/src/out/Default/obj/third_party/blink.o`, 200 * MB, false, CAT.other),
                createNode("v8.o", `${h}/Projects/chromium/src/out/Default/obj/third_party/v8.o`, 150 * MB, false, CAT.other),
                createNode("skia.o", `${h}/Projects/chromium/src/out/Default/obj/third_party/skia.o`, 100 * MB, false, CAT.other),
              ]),
              createNode("net", `${h}/Projects/chromium/src/out/Default/obj/net`, 400 * MB, true, CAT.other, [
                createNode("net.ninja", `${h}/Projects/chromium/src/out/Default/obj/net/net.ninja`, 200 * MB, false, CAT.other),
                createNode("net.o", `${h}/Projects/chromium/src/out/Default/obj/net/net.o`, 200 * MB, false, CAT.other),
              ]),
              createNode("mojo", `${h}/Projects/chromium/src/out/Default/obj/mojo`, 400 * MB, true, CAT.other, [
                createNode("public.o", `${h}/Projects/chromium/src/out/Default/obj/mojo/public.o`, 200 * MB, false, CAT.other),
                createNode("core.o", `${h}/Projects/chromium/src/out/Default/obj/mojo/core.o`, 200 * MB, false, CAT.other),
              ]),
            ]),
            createNode("gen", `${h}/Projects/chromium/src/out/Default/gen`, 1.5 * GB, true, CAT.other, [
              createNode("chrome", `${h}/Projects/chromium/src/out/Default/gen/chrome`, 580 * MB, false, CAT.other),
              createNode("components", `${h}/Projects/chromium/src/out/Default/gen/components`, 480 * MB, false, CAT.other),
              createNode("mojo", `${h}/Projects/chromium/src/out/Default/gen/mojo`, 440 * MB, false, CAT.other),
            ]),
            createNode("Chromium.app", `${h}/Projects/chromium/src/out/Default/Chromium.app`, 800 * MB, false, CAT.other),
          ]),
        ]),
        createNode("base", `${h}/Projects/chromium/src/base`, 2 * GB, true, CAT.other, [
          createNode("task", `${h}/Projects/chromium/src/base/task`, 400 * MB, true, CAT.other, [
            createNode("thread_pool.cc", `${h}/Projects/chromium/src/base/task/thread_pool.cc`, 80 * MB, false, CAT.other),
            createNode("sequence_manager.cc", `${h}/Projects/chromium/src/base/task/sequence_manager.cc`, 70 * MB, false, CAT.other),
            createNode("task_runner.cc", `${h}/Projects/chromium/src/base/task/task_runner.cc`, 60 * MB, false, CAT.other),
            createNode("single_thread_task_runner.cc", `${h}/Projects/chromium/src/base/task/single_thread_task_runner.cc`, 50 * MB, false, CAT.other),
            createNode("post_task.cc", `${h}/Projects/chromium/src/base/task/post_task.cc`, 45 * MB, false, CAT.other),
            createNode("task_traits.cc", `${h}/Projects/chromium/src/base/task/task_traits.cc`, 40 * MB, false, CAT.other),
            createNode("delayed_task_manager.cc", `${h}/Projects/chromium/src/base/task/delayed_task_manager.cc`, 35 * MB, false, CAT.other),
            createNode("BUILD.gn", `${h}/Projects/chromium/src/base/task/BUILD.gn`, 20 * MB, false, CAT.other),
          ]),
          createNode("memory", `${h}/Projects/chromium/src/base/memory`, 380 * MB, true, CAT.other, [
            createNode("scoped_refptr.h", `${h}/Projects/chromium/src/base/memory/scoped_refptr.h`, 60 * MB, false, CAT.other),
            createNode("weak_ptr.cc", `${h}/Projects/chromium/src/base/memory/weak_ptr.cc`, 55 * MB, false, CAT.other),
            createNode("shared_memory.cc", `${h}/Projects/chromium/src/base/memory/shared_memory.cc`, 65 * MB, false, CAT.other),
            createNode("ref_counted.cc", `${h}/Projects/chromium/src/base/memory/ref_counted.cc`, 50 * MB, false, CAT.other),
            createNode("raw_ptr.cc", `${h}/Projects/chromium/src/base/memory/raw_ptr.cc`, 75 * MB, false, CAT.other),
            createNode("partition_alloc.cc", `${h}/Projects/chromium/src/base/memory/partition_alloc.cc`, 75 * MB, false, CAT.other),
          ]),
          createNode("threading", `${h}/Projects/chromium/src/base/threading`, 320 * MB, true, CAT.other, [
            createNode("thread.cc", `${h}/Projects/chromium/src/base/threading/thread.cc`, 65 * MB, false, CAT.other),
            createNode("thread_local_storage.cc", `${h}/Projects/chromium/src/base/threading/thread_local_storage.cc`, 55 * MB, false, CAT.other),
            createNode("platform_thread_posix.cc", `${h}/Projects/chromium/src/base/threading/platform_thread_posix.cc`, 50 * MB, false, CAT.other),
            createNode("sequenced_worker_pool.cc", `${h}/Projects/chromium/src/base/threading/sequenced_worker_pool.cc`, 70 * MB, false, CAT.other),
            createNode("watchdog.cc", `${h}/Projects/chromium/src/base/threading/watchdog.cc`, 40 * MB, false, CAT.other),
            createNode("BUILD.gn", `${h}/Projects/chromium/src/base/threading/BUILD.gn`, 40 * MB, false, CAT.other),
          ]),
          createNode("strings", `${h}/Projects/chromium/src/base/strings`, 250 * MB, true, CAT.other, [
            createNode("string_util.cc", `${h}/Projects/chromium/src/base/strings/string_util.cc`, 65 * MB, false, CAT.other),
            createNode("utf_string_conversions.cc", `${h}/Projects/chromium/src/base/strings/utf_string_conversions.cc`, 55 * MB, false, CAT.other),
            createNode("string_piece.cc", `${h}/Projects/chromium/src/base/strings/string_piece.cc`, 45 * MB, false, CAT.other),
            createNode("string_number_conversions.cc", `${h}/Projects/chromium/src/base/strings/string_number_conversions.cc`, 40 * MB, false, CAT.other),
            createNode("pattern.cc", `${h}/Projects/chromium/src/base/strings/pattern.cc`, 45 * MB, false, CAT.other),
          ]),
          createNode("files", `${h}/Projects/chromium/src/base/files`, 320 * MB, true, CAT.other, [
            createNode("file_util.cc", `${h}/Projects/chromium/src/base/files/file_util.cc`, 80 * MB, false, CAT.other),
            createNode("file_path.cc", `${h}/Projects/chromium/src/base/files/file_path.cc`, 60 * MB, false, CAT.other),
            createNode("file.cc", `${h}/Projects/chromium/src/base/files/file.cc`, 55 * MB, false, CAT.other),
            createNode("memory_mapped_file.cc", `${h}/Projects/chromium/src/base/files/memory_mapped_file.cc`, 50 * MB, false, CAT.other),
            createNode("scoped_temp_dir.cc", `${h}/Projects/chromium/src/base/files/scoped_temp_dir.cc`, 35 * MB, false, CAT.other),
            createNode("BUILD.gn", `${h}/Projects/chromium/src/base/files/BUILD.gn`, 40 * MB, false, CAT.other),
          ]),
          createNode("json", `${h}/Projects/chromium/src/base/json`, 180 * MB, true, CAT.other, [
            createNode("json_reader.cc", `${h}/Projects/chromium/src/base/json/json_reader.cc`, 60 * MB, false, CAT.other),
            createNode("json_writer.cc", `${h}/Projects/chromium/src/base/json/json_writer.cc`, 50 * MB, false, CAT.other),
            createNode("json_parser.cc", `${h}/Projects/chromium/src/base/json/json_parser.cc`, 70 * MB, false, CAT.other),
          ]),
          createNode("metrics", `${h}/Projects/chromium/src/base/metrics`, 150 * MB, true, CAT.other, [
            createNode("histogram.cc", `${h}/Projects/chromium/src/base/metrics/histogram.cc`, 50 * MB, false, CAT.other),
            createNode("field_trial.cc", `${h}/Projects/chromium/src/base/metrics/field_trial.cc`, 55 * MB, false, CAT.other),
            createNode("statistics_recorder.cc", `${h}/Projects/chromium/src/base/metrics/statistics_recorder.cc`, 45 * MB, false, CAT.other),
          ]),
        ]),
        createNode("net", `${h}/Projects/chromium/src/net`, 1.5 * GB, true, CAT.other, [
          createNode("http", `${h}/Projects/chromium/src/net/http`, 350 * MB, true, CAT.other, [
            createNode("http_stream_factory.cc", `${h}/Projects/chromium/src/net/http/http_stream_factory.cc`, 55 * MB, false, CAT.other),
            createNode("http_network_transaction.cc", `${h}/Projects/chromium/src/net/http/http_network_transaction.cc`, 65 * MB, false, CAT.other),
            createNode("http_cache.cc", `${h}/Projects/chromium/src/net/http/http_cache.cc`, 50 * MB, false, CAT.other),
            createNode("http_response_headers.cc", `${h}/Projects/chromium/src/net/http/http_response_headers.cc`, 45 * MB, false, CAT.other),
            createNode("http_auth_handler.cc", `${h}/Projects/chromium/src/net/http/http_auth_handler.cc`, 40 * MB, false, CAT.other),
            createNode("http_server_properties.cc", `${h}/Projects/chromium/src/net/http/http_server_properties.cc`, 45 * MB, false, CAT.other),
            createNode("BUILD.gn", `${h}/Projects/chromium/src/net/http/BUILD.gn`, 50 * MB, false, CAT.other),
          ]),
          createNode("socket", `${h}/Projects/chromium/src/net/socket`, 280 * MB, true, CAT.other, [
            createNode("tcp_socket_posix.cc", `${h}/Projects/chromium/src/net/socket/tcp_socket_posix.cc`, 60 * MB, false, CAT.other),
            createNode("ssl_client_socket_impl.cc", `${h}/Projects/chromium/src/net/socket/ssl_client_socket_impl.cc`, 70 * MB, false, CAT.other),
            createNode("transport_client_socket_pool.cc", `${h}/Projects/chromium/src/net/socket/transport_client_socket_pool.cc`, 55 * MB, false, CAT.other),
            createNode("client_socket_pool_manager.cc", `${h}/Projects/chromium/src/net/socket/client_socket_pool_manager.cc`, 50 * MB, false, CAT.other),
            createNode("websocket_transport_client_socket_pool.cc", `${h}/Projects/chromium/src/net/socket/websocket_transport_client_socket_pool.cc`, 45 * MB, false, CAT.other),
          ]),
          createNode("ssl", `${h}/Projects/chromium/src/net/ssl`, 220 * MB, true, CAT.other, [
            createNode("ssl_config_service.cc", `${h}/Projects/chromium/src/net/ssl/ssl_config_service.cc`, 55 * MB, false, CAT.other),
            createNode("ssl_info.cc", `${h}/Projects/chromium/src/net/ssl/ssl_info.cc`, 45 * MB, false, CAT.other),
            createNode("ssl_platform_key_mac.cc", `${h}/Projects/chromium/src/net/ssl/ssl_platform_key_mac.cc`, 40 * MB, false, CAT.other),
            createNode("channel_id_service.cc", `${h}/Projects/chromium/src/net/ssl/channel_id_service.cc`, 40 * MB, false, CAT.other),
            createNode("BUILD.gn", `${h}/Projects/chromium/src/net/ssl/BUILD.gn`, 40 * MB, false, CAT.other),
          ]),
          createNode("dns", `${h}/Projects/chromium/src/net/dns`, 200 * MB, true, CAT.other, [
            createNode("host_resolver_manager.cc", `${h}/Projects/chromium/src/net/dns/host_resolver_manager.cc`, 65 * MB, false, CAT.other),
            createNode("dns_transaction.cc", `${h}/Projects/chromium/src/net/dns/dns_transaction.cc`, 50 * MB, false, CAT.other),
            createNode("dns_config_service.cc", `${h}/Projects/chromium/src/net/dns/dns_config_service.cc`, 45 * MB, false, CAT.other),
            createNode("mapped_host_resolver.cc", `${h}/Projects/chromium/src/net/dns/mapped_host_resolver.cc`, 40 * MB, false, CAT.other),
          ]),
          createNode("cookies", `${h}/Projects/chromium/src/net/cookies`, 200 * MB, true, CAT.other, [
            createNode("cookie_monster.cc", `${h}/Projects/chromium/src/net/cookies/cookie_monster.cc`, 65 * MB, false, CAT.other),
            createNode("canonical_cookie.cc", `${h}/Projects/chromium/src/net/cookies/canonical_cookie.cc`, 50 * MB, false, CAT.other),
            createNode("cookie_store.cc", `${h}/Projects/chromium/src/net/cookies/cookie_store.cc`, 45 * MB, false, CAT.other),
            createNode("cookie_util.cc", `${h}/Projects/chromium/src/net/cookies/cookie_util.cc`, 40 * MB, false, CAT.other),
          ]),
          createNode("quic", `${h}/Projects/chromium/src/net/quic`, 250 * MB, true, CAT.other, [
            createNode("quic_chromium_client_session.cc", `${h}/Projects/chromium/src/net/quic/quic_chromium_client_session.cc`, 70 * MB, false, CAT.other),
            createNode("quic_stream_factory.cc", `${h}/Projects/chromium/src/net/quic/quic_stream_factory.cc`, 65 * MB, false, CAT.other),
            createNode("quic_connection.cc", `${h}/Projects/chromium/src/net/quic/quic_connection.cc`, 60 * MB, false, CAT.other),
            createNode("quic_session.cc", `${h}/Projects/chromium/src/net/quic/quic_session.cc`, 55 * MB, false, CAT.other),
          ]),
        ]),
        createNode("chrome", `${h}/Projects/chromium/src/chrome`, 2.8 * GB, true, CAT.other, [
          createNode("browser", `${h}/Projects/chromium/src/chrome/browser`, 1.8 * GB, true, CAT.other, [
            createNode("ui", `${h}/Projects/chromium/src/chrome/browser/ui`, 680 * MB, true, CAT.other, [
              createNode("views", `${h}/Projects/chromium/src/chrome/browser/ui/views`, 350 * MB, true, CAT.other, [
                createNode("toolbar", `${h}/Projects/chromium/src/chrome/browser/ui/views/toolbar`, 120 * MB, false, CAT.other),
                createNode("tabs", `${h}/Projects/chromium/src/chrome/browser/ui/views/tabs`, 110 * MB, false, CAT.other),
                createNode("frame", `${h}/Projects/chromium/src/chrome/browser/ui/views/frame`, 120 * MB, false, CAT.other),
              ]),
              createNode("webui", `${h}/Projects/chromium/src/chrome/browser/ui/webui`, 330 * MB, true, CAT.other, [
                createNode("settings", `${h}/Projects/chromium/src/chrome/browser/ui/webui/settings`, 120 * MB, false, CAT.other),
                createNode("new_tab_page", `${h}/Projects/chromium/src/chrome/browser/ui/webui/new_tab_page`, 110 * MB, false, CAT.other),
                createNode("extensions", `${h}/Projects/chromium/src/chrome/browser/ui/webui/extensions`, 100 * MB, false, CAT.other),
              ]),
            ]),
            createNode("extensions", `${h}/Projects/chromium/src/chrome/browser/extensions`, 520 * MB, true, CAT.other, [
              createNode("api", `${h}/Projects/chromium/src/chrome/browser/extensions/api`, 520 * MB, true, CAT.other, [
                createNode("tabs.cc", `${h}/Projects/chromium/src/chrome/browser/extensions/api/tabs.cc`, 120 * MB, false, CAT.other),
                createNode("runtime.cc", `${h}/Projects/chromium/src/chrome/browser/extensions/api/runtime.cc`, 100 * MB, false, CAT.other),
                createNode("storage.cc", `${h}/Projects/chromium/src/chrome/browser/extensions/api/storage.cc`, 80 * MB, false, CAT.other),
                createNode("web_request.cc", `${h}/Projects/chromium/src/chrome/browser/extensions/api/web_request.cc`, 110 * MB, false, CAT.other),
                createNode("bookmarks.cc", `${h}/Projects/chromium/src/chrome/browser/extensions/api/bookmarks.cc`, 110 * MB, false, CAT.other),
              ]),
            ]),
            createNode("profiles", `${h}/Projects/chromium/src/chrome/browser/profiles`, 320 * MB, true, CAT.other, [
              createNode("profile_manager.cc", `${h}/Projects/chromium/src/chrome/browser/profiles/profile_manager.cc`, 80 * MB, false, CAT.other),
              createNode("profile_impl.cc", `${h}/Projects/chromium/src/chrome/browser/profiles/profile_impl.cc`, 70 * MB, false, CAT.other),
              createNode("profile_attributes_storage.cc", `${h}/Projects/chromium/src/chrome/browser/profiles/profile_attributes_storage.cc`, 60 * MB, false, CAT.other),
              createNode("profile_io_data.cc", `${h}/Projects/chromium/src/chrome/browser/profiles/profile_io_data.cc`, 55 * MB, false, CAT.other),
              createNode("BUILD.gn", `${h}/Projects/chromium/src/chrome/browser/profiles/BUILD.gn`, 55 * MB, false, CAT.other),
            ]),
            createNode("permissions", `${h}/Projects/chromium/src/chrome/browser/permissions`, 280 * MB, true, CAT.other, [
              createNode("permission_manager.cc", `${h}/Projects/chromium/src/chrome/browser/permissions/permission_manager.cc`, 75 * MB, false, CAT.other),
              createNode("permission_request_impl.cc", `${h}/Projects/chromium/src/chrome/browser/permissions/permission_request_impl.cc`, 65 * MB, false, CAT.other),
              createNode("notification_permission_context.cc", `${h}/Projects/chromium/src/chrome/browser/permissions/notification_permission_context.cc`, 70 * MB, false, CAT.other),
              createNode("permission_decision_auto_blocker.cc", `${h}/Projects/chromium/src/chrome/browser/permissions/permission_decision_auto_blocker.cc`, 70 * MB, false, CAT.other),
            ]),
          ]),
          createNode("renderer", `${h}/Projects/chromium/src/chrome/renderer`, 520 * MB, false, CAT.other),
          createNode("test", `${h}/Projects/chromium/src/chrome/test`, 480 * MB, false, CAT.other),
        ]),
        createNode("media", `${h}/Projects/chromium/src/media`, 1 * GB, true, CAT.other, [
          createNode("audio", `${h}/Projects/chromium/src/media/audio`, 350 * MB, true, CAT.other, [
            createNode("audio_output_stream.cc", `${h}/Projects/chromium/src/media/audio/audio_output_stream.cc`, 80 * MB, false, CAT.other),
            createNode("audio_manager.cc", `${h}/Projects/chromium/src/media/audio/audio_manager.cc`, 70 * MB, false, CAT.other),
            createNode("audio_input_device.cc", `${h}/Projects/chromium/src/media/audio/audio_input_device.cc`, 60 * MB, false, CAT.other),
            createNode("audio_device_thread.cc", `${h}/Projects/chromium/src/media/audio/audio_device_thread.cc`, 50 * MB, false, CAT.other),
            createNode("mac", `${h}/Projects/chromium/src/media/audio/mac`, 90 * MB, false, CAT.other),
          ]),
          createNode("video", `${h}/Projects/chromium/src/media/video`, 350 * MB, true, CAT.other, [
            createNode("video_decode_accelerator.cc", `${h}/Projects/chromium/src/media/video/video_decode_accelerator.cc`, 80 * MB, false, CAT.other),
            createNode("video_encode_accelerator.cc", `${h}/Projects/chromium/src/media/video/video_encode_accelerator.cc`, 70 * MB, false, CAT.other),
            createNode("gpu_memory_buffer_video_frame_pool.cc", `${h}/Projects/chromium/src/media/video/gpu_memory_buffer_video_frame_pool.cc`, 60 * MB, false, CAT.other),
            createNode("video_frame.cc", `${h}/Projects/chromium/src/media/video/video_frame.cc`, 70 * MB, false, CAT.other),
            createNode("BUILD.gn", `${h}/Projects/chromium/src/media/video/BUILD.gn`, 70 * MB, false, CAT.other),
          ]),
          createNode("gpu", `${h}/Projects/chromium/src/media/gpu`, 300 * MB, true, CAT.other, [
            createNode("mac", `${h}/Projects/chromium/src/media/gpu/mac`, 120 * MB, false, CAT.other),
            createNode("vaapi", `${h}/Projects/chromium/src/media/gpu/vaapi`, 100 * MB, false, CAT.other),
            createNode("v4l2", `${h}/Projects/chromium/src/media/gpu/v4l2`, 80 * MB, false, CAT.other),
          ]),
        ]),
        createNode("content", `${h}/Projects/chromium/src/content`, 2 * GB, true, CAT.other, [
          createNode("browser", `${h}/Projects/chromium/src/content/browser`, 980 * MB, true, CAT.other, [
            createNode("renderer_host", `${h}/Projects/chromium/src/content/browser/renderer_host`, 380 * MB, false, CAT.other),
            createNode("service_worker", `${h}/Projects/chromium/src/content/browser/service_worker`, 320 * MB, false, CAT.other),
            createNode("web_contents", `${h}/Projects/chromium/src/content/browser/web_contents`, 280 * MB, false, CAT.other),
          ]),
          createNode("renderer", `${h}/Projects/chromium/src/content/renderer`, 580 * MB, false, CAT.other),
          createNode("public", `${h}/Projects/chromium/src/content/public`, 440 * MB, false, CAT.other),
        ]),
        createNode("components", `${h}/Projects/chromium/src/components`, 1.3 * GB, true, CAT.other, [
          createNode("autofill", `${h}/Projects/chromium/src/components/autofill`, 320 * MB, false, CAT.other),
          createNode("sync", `${h}/Projects/chromium/src/components/sync`, 280 * MB, false, CAT.other),
          createNode("password_manager", `${h}/Projects/chromium/src/components/password_manager`, 250 * MB, false, CAT.other),
          createNode("omnibox", `${h}/Projects/chromium/src/components/omnibox`, 220 * MB, false, CAT.other),
          createNode("history", `${h}/Projects/chromium/src/components/history`, 230 * MB, false, CAT.other),
        ]),
        createNode(".git", `${h}/Projects/chromium/src/.git`, 1.2 * GB, true, CAT.other, [
          createNode("objects", `${h}/Projects/chromium/src/.git/objects`, 950 * MB, true, CAT.other, [
            createNode("pack", `${h}/Projects/chromium/src/.git/objects/pack`, 950 * MB, true, CAT.other, [
              createNode("pack-abc123.pack", `${h}/Projects/chromium/src/.git/objects/pack/pack-abc123.pack`, 800 * MB, false, CAT.other),
              createNode("pack-abc123.idx", `${h}/Projects/chromium/src/.git/objects/pack/pack-abc123.idx`, 150 * MB, false, CAT.other),
            ]),
          ]),
          createNode("modules", `${h}/Projects/chromium/src/.git/modules`, 250 * MB, false, CAT.other),
        ]),
      ]),
      createNode(".gclient", `${h}/Projects/chromium/.gclient`, 50 * MB, false, CAT.other),
      createNode("depot_tools", `${h}/Projects/chromium/depot_tools`, 950 * MB, true, CAT.other, [
        createNode(".git", `${h}/Projects/chromium/depot_tools/.git`, 420 * MB, true, CAT.other, [
          createNode("objects", `${h}/Projects/chromium/depot_tools/.git/objects`, 420 * MB, true, CAT.other, [
            createNode("pack", `${h}/Projects/chromium/depot_tools/.git/objects/pack`, 420 * MB, false, CAT.other),
          ]),
        ]),
        createNode("python3", `${h}/Projects/chromium/depot_tools/python3`, 380 * MB, false, CAT.other),
        createNode("cipd_bin_packages", `${h}/Projects/chromium/depot_tools/cipd_bin_packages`, 150 * MB, false, CAT.other),
      ]),
    ]),
    // Tauri app project – 12 GB
    createNode("tidyfox", `${h}/Projects/tidyfox`, 12 * GB, true, CAT.other, [
      createNode("node_modules", `${h}/Projects/tidyfox/node_modules`, 1.8 * GB, true, CAT.other, [
        createNode(".vite", `${h}/Projects/tidyfox/node_modules/.vite`, 320 * MB, true, CAT.other, [
          createNode("deps", `${h}/Projects/tidyfox/node_modules/.vite/deps`, 320 * MB, true, CAT.other, [
            createNode("chunk-HASHAB12.js", `${h}/Projects/tidyfox/node_modules/.vite/deps/chunk-HASHAB12.js`, 170 * MB, false, CAT.other),
            createNode("chunk-HASHCD34.js", `${h}/Projects/tidyfox/node_modules/.vite/deps/chunk-HASHCD34.js`, 150 * MB, false, CAT.other),
          ]),
        ]),
        ...npmPackages(`${h}/Projects/tidyfox/node_modules`, [
          ["react", 85 * MB],
          ["react-dom", 120 * MB],
          ["@tauri-apps/api", 65 * MB],
          ["@tauri-apps/cli", 95 * MB],
          ["typescript", 130 * MB],
          ["vite", 110 * MB],
          ["esbuild", 92 * MB],
          ["@vitejs/plugin-react", 38 * MB],
          ["vitest", 78 * MB],
          ["playwright", 85 * MB],
          ["@nivo/treemap", 42 * MB],
          ["plotly.js", 68 * MB],
          ["recharts", 52 * MB],
          ["zustand", 18 * MB],
          ["@radix-ui/react-dialog", 22 * MB],
          ["@radix-ui/react-dropdown-menu", 20 * MB],
          ["tailwindcss", 48 * MB],
          ["postcss", 28 * MB],
          ["autoprefixer", 15 * MB],
          ["lucide-react", 35 * MB],
          ["date-fns", 42 * MB],
          ["clsx", 5 * MB],
          ["react-router-dom", 32 * MB],
          ["@testing-library/react", 25 * MB],
          ["@testing-library/jest-dom", 18 * MB],
        ], CAT.other),
      ]),
      createNode("src-tauri", `${h}/Projects/tidyfox/src-tauri`, 8.5 * GB, true, CAT.other, [
        createNode("target", `${h}/Projects/tidyfox/src-tauri/target`, 8.2 * GB, true, CAT.other, [
          createNode("debug", `${h}/Projects/tidyfox/src-tauri/target/debug`, 5.5 * GB, true, CAT.other, [
            createNode("build", `${h}/Projects/tidyfox/src-tauri/target/debug/build`, 2.2 * GB, true, CAT.other, [
              createNode("tauri-build-abc123", `${h}/Projects/tidyfox/src-tauri/target/debug/build/tauri-build-abc123`, 680 * MB, false, CAT.other),
              createNode("webkit2gtk-sys-def456", `${h}/Projects/tidyfox/src-tauri/target/debug/build/webkit2gtk-sys-def456`, 520 * MB, false, CAT.other),
              createNode("ring-ghi789", `${h}/Projects/tidyfox/src-tauri/target/debug/build/ring-ghi789`, 480 * MB, false, CAT.other),
              createNode("openssl-sys-jkl012", `${h}/Projects/tidyfox/src-tauri/target/debug/build/openssl-sys-jkl012`, 280 * MB, false, CAT.other),
              createNode("proc-macro2-mno345", `${h}/Projects/tidyfox/src-tauri/target/debug/build/proc-macro2-mno345`, 240 * MB, false, CAT.other),
            ]),
            createNode("deps", `${h}/Projects/tidyfox/src-tauri/target/debug/deps`, 2.8 * GB, true, CAT.other, [
              createNode("libtauri.rlib", `${h}/Projects/tidyfox/src-tauri/target/debug/deps/libtauri.rlib`, 380 * MB, false, CAT.other),
              createNode("libtokio.rlib", `${h}/Projects/tidyfox/src-tauri/target/debug/deps/libtokio.rlib`, 280 * MB, false, CAT.other),
              createNode("libserde.rlib", `${h}/Projects/tidyfox/src-tauri/target/debug/deps/libserde.rlib`, 180 * MB, false, CAT.other),
              createNode("libserde_json.rlib", `${h}/Projects/tidyfox/src-tauri/target/debug/deps/libserde_json.rlib`, 160 * MB, false, CAT.other),
              createNode("libreqwest.rlib", `${h}/Projects/tidyfox/src-tauri/target/debug/deps/libreqwest.rlib`, 220 * MB, false, CAT.other),
              createNode("libhyper.rlib", `${h}/Projects/tidyfox/src-tauri/target/debug/deps/libhyper.rlib`, 180 * MB, false, CAT.other),
              createNode("libring.rlib", `${h}/Projects/tidyfox/src-tauri/target/debug/deps/libring.rlib`, 150 * MB, false, CAT.other),
              createNode("libsha2.rlib", `${h}/Projects/tidyfox/src-tauri/target/debug/deps/libsha2.rlib`, 80 * MB, false, CAT.other),
              createNode("libwalkdir.rlib", `${h}/Projects/tidyfox/src-tauri/target/debug/deps/libwalkdir.rlib`, 65 * MB, false, CAT.other),
              createNode("libsysinfo.rlib", `${h}/Projects/tidyfox/src-tauri/target/debug/deps/libsysinfo.rlib`, 95 * MB, false, CAT.other),
              createNode("librayon.rlib", `${h}/Projects/tidyfox/src-tauri/target/debug/deps/librayon.rlib`, 120 * MB, false, CAT.other),
              createNode("liburl.rlib", `${h}/Projects/tidyfox/src-tauri/target/debug/deps/liburl.rlib`, 75 * MB, false, CAT.other),
              createNode("libhttp.rlib", `${h}/Projects/tidyfox/src-tauri/target/debug/deps/libhttp.rlib`, 85 * MB, false, CAT.other),
              createNode("libtauri_runtime_wry.rlib", `${h}/Projects/tidyfox/src-tauri/target/debug/deps/libtauri_runtime_wry.rlib`, 180 * MB, false, CAT.other),
              createNode("libwry.rlib", `${h}/Projects/tidyfox/src-tauri/target/debug/deps/libwry.rlib`, 160 * MB, false, CAT.other),
              createNode("liblog.rlib", `${h}/Projects/tidyfox/src-tauri/target/debug/deps/liblog.rlib`, 35 * MB, false, CAT.other),
              createNode("libanyhow.rlib", `${h}/Projects/tidyfox/src-tauri/target/debug/deps/libanyhow.rlib`, 45 * MB, false, CAT.other),
              createNode("libthiserror.rlib", `${h}/Projects/tidyfox/src-tauri/target/debug/deps/libthiserror.rlib`, 30 * MB, false, CAT.other),
              createNode("libonce_cell.rlib", `${h}/Projects/tidyfox/src-tauri/target/debug/deps/libonce_cell.rlib`, 20 * MB, false, CAT.other),
              createNode("librand.rlib", `${h}/Projects/tidyfox/src-tauri/target/debug/deps/librand.rlib`, 60 * MB, false, CAT.other),
              createNode("libregex.rlib", `${h}/Projects/tidyfox/src-tauri/target/debug/deps/libregex.rlib`, 100 * MB, false, CAT.other),
            ]),
            createNode("tidyfox", `${h}/Projects/tidyfox/src-tauri/target/debug/tidyfox`, 500 * MB, false, CAT.other),
          ]),
          createNode("release", `${h}/Projects/tidyfox/src-tauri/target/release`, 2.7 * GB, true, CAT.other, [
            createNode("build", `${h}/Projects/tidyfox/src-tauri/target/release/build`, 1.2 * GB, false, CAT.other),
            createNode("deps", `${h}/Projects/tidyfox/src-tauri/target/release/deps`, 1.1 * GB, false, CAT.other),
            createNode("bundle", `${h}/Projects/tidyfox/src-tauri/target/release/bundle`, 400 * MB, true, CAT.other, [
              createNode("macos", `${h}/Projects/tidyfox/src-tauri/target/release/bundle/macos`, 250 * MB, true, CAT.other, [
                createNode("TidyFox.app", `${h}/Projects/tidyfox/src-tauri/target/release/bundle/macos/TidyFox.app`, 250 * MB, false, CAT.other),
              ]),
              createNode("dmg", `${h}/Projects/tidyfox/src-tauri/target/release/bundle/dmg`, 150 * MB, true, CAT.other, [
                createNode("TidyFox_1.0.0_aarch64.dmg", `${h}/Projects/tidyfox/src-tauri/target/release/bundle/dmg/TidyFox_1.0.0_aarch64.dmg`, 150 * MB, false, CAT.other),
              ]),
            ]),
          ]),
        ]),
        createNode("src", `${h}/Projects/tidyfox/src-tauri/src`, 180 * MB, true, CAT.other, [
          createNode("lib.rs", `${h}/Projects/tidyfox/src-tauri/src/lib.rs`, 35 * MB, false, CAT.other),
          createNode("disk_explorer.rs", `${h}/Projects/tidyfox/src-tauri/src/disk_explorer.rs`, 30 * MB, false, CAT.other),
          createNode("junk.rs", `${h}/Projects/tidyfox/src-tauri/src/junk.rs`, 32 * MB, false, CAT.other),
          createNode("duplicates.rs", `${h}/Projects/tidyfox/src-tauri/src/duplicates.rs`, 25 * MB, false, CAT.other),
          createNode("large_files.rs", `${h}/Projects/tidyfox/src-tauri/src/large_files.rs`, 22 * MB, false, CAT.other),
          createNode("main.rs", `${h}/Projects/tidyfox/src-tauri/src/main.rs`, 18 * MB, false, CAT.other),
          createNode("logging.rs", `${h}/Projects/tidyfox/src-tauri/src/logging.rs`, 10 * MB, false, CAT.other),
          createNode("permissions.rs", `${h}/Projects/tidyfox/src-tauri/src/permissions.rs`, 8 * MB, false, CAT.other),
        ]),
        createNode("Cargo.lock", `${h}/Projects/tidyfox/src-tauri/Cargo.lock`, 120 * MB, false, CAT.other),
      ]),
      createNode("src", `${h}/Projects/tidyfox/src`, 350 * MB, true, CAT.other, [
        createNode("components", `${h}/Projects/tidyfox/src/components`, 180 * MB, true, CAT.other, [
          createNode("DiskExplorerPage.tsx", `${h}/Projects/tidyfox/src/components/DiskExplorerPage.tsx`, 28 * MB, false, CAT.other),
          createNode("HomePage.tsx", `${h}/Projects/tidyfox/src/components/HomePage.tsx`, 22 * MB, false, CAT.other),
          createNode("JunkScannerPage.tsx", `${h}/Projects/tidyfox/src/components/JunkScannerPage.tsx`, 25 * MB, false, CAT.other),
          createNode("DuplicatesPage.tsx", `${h}/Projects/tidyfox/src/components/DuplicatesPage.tsx`, 20 * MB, false, CAT.other),
          createNode("LargeFilesPage.tsx", `${h}/Projects/tidyfox/src/components/LargeFilesPage.tsx`, 18 * MB, false, CAT.other),
          createNode("SettingsPage.tsx", `${h}/Projects/tidyfox/src/components/SettingsPage.tsx`, 15 * MB, false, CAT.other),
          createNode("ScanEverythingPage.tsx", `${h}/Projects/tidyfox/src/components/ScanEverythingPage.tsx`, 16 * MB, false, CAT.other),
          createNode("PermissionScreen.tsx", `${h}/Projects/tidyfox/src/components/PermissionScreen.tsx`, 12 * MB, false, CAT.other),
          createNode("Treemap.tsx", `${h}/Projects/tidyfox/src/components/Treemap.tsx`, 10 * MB, false, CAT.other),
          createNode("LoadingScreen.tsx", `${h}/Projects/tidyfox/src/components/LoadingScreen.tsx`, 14 * MB, false, CAT.other),
        ]),
        createNode("styles", `${h}/Projects/tidyfox/src/styles`, 60 * MB, true, CAT.other, [
          createNode("App.css", `${h}/Projects/tidyfox/src/styles/App.css`, 15 * MB, false, CAT.other),
          createNode("DiskExplorer.css", `${h}/Projects/tidyfox/src/styles/DiskExplorer.css`, 12 * MB, false, CAT.other),
          createNode("Duplicates.css", `${h}/Projects/tidyfox/src/styles/Duplicates.css`, 10 * MB, false, CAT.other),
          createNode("JunkScanner.css", `${h}/Projects/tidyfox/src/styles/JunkScanner.css`, 8 * MB, false, CAT.other),
          createNode("Settings.css", `${h}/Projects/tidyfox/src/styles/Settings.css`, 8 * MB, false, CAT.other),
          createNode("global.css", `${h}/Projects/tidyfox/src/styles/global.css`, 7 * MB, false, CAT.other),
        ]),
        createNode("App.tsx", `${h}/Projects/tidyfox/src/App.tsx`, 40 * MB, false, CAT.other),
        createNode("types.ts", `${h}/Projects/tidyfox/src/types.ts`, 30 * MB, false, CAT.other),
        createNode("demoData.ts", `${h}/Projects/tidyfox/src/demoData.ts`, 20 * MB, false, CAT.other),
        createNode("utils.ts", `${h}/Projects/tidyfox/src/utils.ts`, 10 * MB, false, CAT.other),
        createNode("logger.ts", `${h}/Projects/tidyfox/src/logger.ts`, 10 * MB, false, CAT.other),
      ]),
      createNode("dist", `${h}/Projects/tidyfox/dist`, 850 * MB, true, CAT.other, [
        createNode("assets", `${h}/Projects/tidyfox/dist/assets`, 850 * MB, true, CAT.other, [
          createNode("index-a1b2c3d4.js", `${h}/Projects/tidyfox/dist/assets/index-a1b2c3d4.js`, 520 * MB, false, CAT.other),
          createNode("index-e5f6g7h8.css", `${h}/Projects/tidyfox/dist/assets/index-e5f6g7h8.css`, 180 * MB, false, CAT.other),
          createNode("vendor-i9j0k1l2.js", `${h}/Projects/tidyfox/dist/assets/vendor-i9j0k1l2.js`, 150 * MB, false, CAT.other),
        ]),
      ]),
      createNode(".git", `${h}/Projects/tidyfox/.git`, 520 * MB, true, CAT.other, [
        createNode("objects", `${h}/Projects/tidyfox/.git/objects`, 420 * MB, true, CAT.other, [
          createNode("pack", `${h}/Projects/tidyfox/.git/objects/pack`, 420 * MB, true, CAT.other, [
            createNode("pack-tidyfox.pack", `${h}/Projects/tidyfox/.git/objects/pack/pack-tidyfox.pack`, 350 * MB, false, CAT.other),
            createNode("pack-tidyfox.idx", `${h}/Projects/tidyfox/.git/objects/pack/pack-tidyfox.idx`, 70 * MB, false, CAT.other),
          ]),
        ]),
        createNode("refs", `${h}/Projects/tidyfox/.git/refs`, 100 * MB, false, CAT.other),
      ]),
    ]),
    // web-dashboard – 4.5 GB
    createNode("web-dashboard", `${h}/Projects/web-dashboard`, 4.5 * GB, true, CAT.other, [
      createNode("node_modules", `${h}/Projects/web-dashboard/node_modules`, 3.2 * GB, true, CAT.other, [
        ...npmPackages(`${h}/Projects/web-dashboard/node_modules`, [
          ["next", 450 * MB],
          ["react", 85 * MB],
          ["react-dom", 120 * MB],
          ["typescript", 130 * MB],
          ["prisma", 350 * MB],
          ["@prisma/client", 180 * MB],
          ["tailwindcss", 48 * MB],
          ["postcss", 28 * MB],
          ["@trpc/server", 35 * MB],
          ["@trpc/client", 28 * MB],
          ["@trpc/react-query", 32 * MB],
          ["@tanstack/react-query", 55 * MB],
          ["zod", 25 * MB],
          ["@auth/core", 42 * MB],
          ["@auth/prisma-adapter", 18 * MB],
          ["recharts", 52 * MB],
          ["@radix-ui/react-popover", 20 * MB],
          ["@radix-ui/react-select", 22 * MB],
          ["@radix-ui/react-toast", 15 * MB],
          ["cmdk", 12 * MB],
          ["class-variance-authority", 8 * MB],
          ["lucide-react", 35 * MB],
          ["date-fns", 42 * MB],
          ["superjson", 10 * MB],
          ["sharp", 85 * MB],
        ], CAT.other),
        createNode(".pnpm", `${h}/Projects/web-dashboard/node_modules/.pnpm`, 680 * MB, true, CAT.other, [
          createNode("lock.yaml", `${h}/Projects/web-dashboard/node_modules/.pnpm/lock.yaml`, 180 * MB, false, CAT.other),
          createNode("node_modules", `${h}/Projects/web-dashboard/node_modules/.pnpm/node_modules`, 500 * MB, true, CAT.other, [
            createNode("webpack", `${h}/Projects/web-dashboard/node_modules/.pnpm/node_modules/webpack`, 250 * MB, false, CAT.other),
            createNode("terser", `${h}/Projects/web-dashboard/node_modules/.pnpm/node_modules/terser`, 130 * MB, false, CAT.other),
            createNode("css-loader", `${h}/Projects/web-dashboard/node_modules/.pnpm/node_modules/css-loader`, 120 * MB, false, CAT.other),
          ]),
        ]),
      ]),
      createNode("src", `${h}/Projects/web-dashboard/src`, 420 * MB, true, CAT.other, [
        createNode("app", `${h}/Projects/web-dashboard/src/app`, 180 * MB, true, CAT.other, [
          createNode("dashboard", `${h}/Projects/web-dashboard/src/app/dashboard`, 60 * MB, true, CAT.other, [
            createNode("page.tsx", `${h}/Projects/web-dashboard/src/app/dashboard/page.tsx`, 20 * MB, false, CAT.other),
            createNode("layout.tsx", `${h}/Projects/web-dashboard/src/app/dashboard/layout.tsx`, 15 * MB, false, CAT.other),
            createNode("loading.tsx", `${h}/Projects/web-dashboard/src/app/dashboard/loading.tsx`, 10 * MB, false, CAT.other),
            createNode("error.tsx", `${h}/Projects/web-dashboard/src/app/dashboard/error.tsx`, 15 * MB, false, CAT.other),
          ]),
          createNode("api", `${h}/Projects/web-dashboard/src/app/api`, 60 * MB, true, CAT.other, [
            createNode("trpc", `${h}/Projects/web-dashboard/src/app/api/trpc`, 30 * MB, true, CAT.other, [
              createNode("[trpc]", `${h}/Projects/web-dashboard/src/app/api/trpc/[trpc]`, 30 * MB, true, CAT.other, [
                createNode("route.ts", `${h}/Projects/web-dashboard/src/app/api/trpc/[trpc]/route.ts`, 30 * MB, false, CAT.other),
              ]),
            ]),
            createNode("auth", `${h}/Projects/web-dashboard/src/app/api/auth`, 30 * MB, true, CAT.other, [
              createNode("[...nextauth]", `${h}/Projects/web-dashboard/src/app/api/auth/[...nextauth]`, 30 * MB, true, CAT.other, [
                createNode("route.ts", `${h}/Projects/web-dashboard/src/app/api/auth/[...nextauth]/route.ts`, 30 * MB, false, CAT.other),
              ]),
            ]),
          ]),
          createNode("layout.tsx", `${h}/Projects/web-dashboard/src/app/layout.tsx`, 20 * MB, false, CAT.other),
          createNode("page.tsx", `${h}/Projects/web-dashboard/src/app/page.tsx`, 15 * MB, false, CAT.other),
          createNode("globals.css", `${h}/Projects/web-dashboard/src/app/globals.css`, 10 * MB, false, CAT.other),
          createNode("providers.tsx", `${h}/Projects/web-dashboard/src/app/providers.tsx`, 15 * MB, false, CAT.other),
        ]),
        createNode("components", `${h}/Projects/web-dashboard/src/components`, 140 * MB, true, CAT.other, [
          createNode("ui", `${h}/Projects/web-dashboard/src/components/ui`, 60 * MB, true, CAT.other, [
            createNode("button.tsx", `${h}/Projects/web-dashboard/src/components/ui/button.tsx`, 12 * MB, false, CAT.other),
            createNode("card.tsx", `${h}/Projects/web-dashboard/src/components/ui/card.tsx`, 10 * MB, false, CAT.other),
            createNode("dialog.tsx", `${h}/Projects/web-dashboard/src/components/ui/dialog.tsx`, 12 * MB, false, CAT.other),
            createNode("input.tsx", `${h}/Projects/web-dashboard/src/components/ui/input.tsx`, 8 * MB, false, CAT.other),
            createNode("table.tsx", `${h}/Projects/web-dashboard/src/components/ui/table.tsx`, 10 * MB, false, CAT.other),
            createNode("command.tsx", `${h}/Projects/web-dashboard/src/components/ui/command.tsx`, 8 * MB, false, CAT.other),
          ]),
          createNode("charts", `${h}/Projects/web-dashboard/src/components/charts`, 40 * MB, true, CAT.other, [
            createNode("revenue-chart.tsx", `${h}/Projects/web-dashboard/src/components/charts/revenue-chart.tsx`, 15 * MB, false, CAT.other),
            createNode("user-growth.tsx", `${h}/Projects/web-dashboard/src/components/charts/user-growth.tsx`, 13 * MB, false, CAT.other),
            createNode("metrics-card.tsx", `${h}/Projects/web-dashboard/src/components/charts/metrics-card.tsx`, 12 * MB, false, CAT.other),
          ]),
          createNode("data-table.tsx", `${h}/Projects/web-dashboard/src/components/data-table.tsx`, 20 * MB, false, CAT.other),
          createNode("nav-sidebar.tsx", `${h}/Projects/web-dashboard/src/components/nav-sidebar.tsx`, 20 * MB, false, CAT.other),
        ]),
        createNode("server", `${h}/Projects/web-dashboard/src/server`, 60 * MB, true, CAT.other, [
          createNode("routers", `${h}/Projects/web-dashboard/src/server/routers`, 35 * MB, true, CAT.other, [
            createNode("user.ts", `${h}/Projects/web-dashboard/src/server/routers/user.ts`, 12 * MB, false, CAT.other),
            createNode("analytics.ts", `${h}/Projects/web-dashboard/src/server/routers/analytics.ts`, 13 * MB, false, CAT.other),
            createNode("billing.ts", `${h}/Projects/web-dashboard/src/server/routers/billing.ts`, 10 * MB, false, CAT.other),
          ]),
          createNode("db.ts", `${h}/Projects/web-dashboard/src/server/db.ts`, 10 * MB, false, CAT.other),
          createNode("trpc.ts", `${h}/Projects/web-dashboard/src/server/trpc.ts`, 15 * MB, false, CAT.other),
        ]),
        createNode("lib", `${h}/Projects/web-dashboard/src/lib`, 40 * MB, true, CAT.other, [
          createNode("utils.ts", `${h}/Projects/web-dashboard/src/lib/utils.ts`, 15 * MB, false, CAT.other),
          createNode("auth.ts", `${h}/Projects/web-dashboard/src/lib/auth.ts`, 15 * MB, false, CAT.other),
          createNode("validators.ts", `${h}/Projects/web-dashboard/src/lib/validators.ts`, 10 * MB, false, CAT.other),
        ]),
      ]),
      createNode(".next", `${h}/Projects/web-dashboard/.next`, 680 * MB, true, CAT.other, [
        createNode("cache", `${h}/Projects/web-dashboard/.next/cache`, 420 * MB, true, CAT.other, [
          createNode("webpack", `${h}/Projects/web-dashboard/.next/cache/webpack`, 250 * MB, false, CAT.other),
          createNode("fetch-cache", `${h}/Projects/web-dashboard/.next/cache/fetch-cache`, 170 * MB, false, CAT.other),
        ]),
        createNode("static", `${h}/Projects/web-dashboard/.next/static`, 260 * MB, true, CAT.other, [
          createNode("chunks", `${h}/Projects/web-dashboard/.next/static/chunks`, 180 * MB, false, CAT.other),
          createNode("css", `${h}/Projects/web-dashboard/.next/static/css`, 80 * MB, false, CAT.other),
        ]),
      ]),
      createNode(".git", `${h}/Projects/web-dashboard/.git`, 200 * MB, true, CAT.other, [
        createNode("objects", `${h}/Projects/web-dashboard/.git/objects`, 200 * MB, true, CAT.other, [
          createNode("pack", `${h}/Projects/web-dashboard/.git/objects/pack`, 200 * MB, false, CAT.other),
        ]),
      ]),
    ]),
    createNode("api-server", `${h}/Projects/api-server`, 3.5 * GB, true, CAT.other, [
      createNode("node_modules", `${h}/Projects/api-server/node_modules`, 1.8 * GB, true, CAT.other, [
        ...npmPackages(`${h}/Projects/api-server/node_modules`, [
          ["@prisma/client", 280 * MB],
          ["prisma", 240 * MB],
          ["typescript", 130 * MB],
          ["express", 45 * MB],
          ["@types/express", 18 * MB],
          ["helmet", 12 * MB],
          ["cors", 8 * MB],
          ["jsonwebtoken", 15 * MB],
          ["bcryptjs", 10 * MB],
          ["zod", 25 * MB],
          ["winston", 35 * MB],
          ["ioredis", 42 * MB],
          ["bull", 38 * MB],
          ["nodemailer", 22 * MB],
          ["stripe", 65 * MB],
          ["aws-sdk", 280 * MB],
          ["vitest", 78 * MB],
          ["supertest", 18 * MB],
          ["tsx", 45 * MB],
          ["dotenv", 8 * MB],
        ], CAT.other),
        createNode(".prisma", `${h}/Projects/api-server/node_modules/.prisma`, 415 * MB, true, CAT.other, [
          createNode("client", `${h}/Projects/api-server/node_modules/.prisma/client`, 415 * MB, true, CAT.other, [
            createNode("libquery_engine-darwin-arm64.dylib.node", `${h}/Projects/api-server/node_modules/.prisma/client/libquery_engine-darwin-arm64.dylib.node`, 300 * MB, false, CAT.other),
            createNode("schema.prisma", `${h}/Projects/api-server/node_modules/.prisma/client/schema.prisma`, 15 * MB, false, CAT.other),
            createNode("index.js", `${h}/Projects/api-server/node_modules/.prisma/client/index.js`, 100 * MB, false, CAT.other),
          ]),
        ]),
      ]),
      createNode("dist", `${h}/Projects/api-server/dist`, 320 * MB, false, CAT.other),
      createNode("src", `${h}/Projects/api-server/src`, 280 * MB, true, CAT.other, [
        createNode("routes", `${h}/Projects/api-server/src/routes`, 120 * MB, true, CAT.other, [
          createNode("users.ts", `${h}/Projects/api-server/src/routes/users.ts`, 30 * MB, false, CAT.other),
          createNode("auth.ts", `${h}/Projects/api-server/src/routes/auth.ts`, 25 * MB, false, CAT.other),
          createNode("billing.ts", `${h}/Projects/api-server/src/routes/billing.ts`, 35 * MB, false, CAT.other),
          createNode("webhooks.ts", `${h}/Projects/api-server/src/routes/webhooks.ts`, 30 * MB, false, CAT.other),
        ]),
        createNode("services", `${h}/Projects/api-server/src/services`, 100 * MB, true, CAT.other, [
          createNode("email.service.ts", `${h}/Projects/api-server/src/services/email.service.ts`, 25 * MB, false, CAT.other),
          createNode("stripe.service.ts", `${h}/Projects/api-server/src/services/stripe.service.ts`, 30 * MB, false, CAT.other),
          createNode("user.service.ts", `${h}/Projects/api-server/src/services/user.service.ts`, 25 * MB, false, CAT.other),
          createNode("cache.service.ts", `${h}/Projects/api-server/src/services/cache.service.ts`, 20 * MB, false, CAT.other),
        ]),
        createNode("middleware", `${h}/Projects/api-server/src/middleware`, 60 * MB, true, CAT.other, [
          createNode("auth.ts", `${h}/Projects/api-server/src/middleware/auth.ts`, 20 * MB, false, CAT.other),
          createNode("rate-limiter.ts", `${h}/Projects/api-server/src/middleware/rate-limiter.ts`, 15 * MB, false, CAT.other),
          createNode("error-handler.ts", `${h}/Projects/api-server/src/middleware/error-handler.ts`, 15 * MB, false, CAT.other),
          createNode("logger.ts", `${h}/Projects/api-server/src/middleware/logger.ts`, 10 * MB, false, CAT.other),
        ]),
      ]),
      createNode(".git", `${h}/Projects/api-server/.git`, 180 * MB, true, CAT.other, [
        createNode("objects", `${h}/Projects/api-server/.git/objects`, 180 * MB, true, CAT.other, [
          createNode("pack", `${h}/Projects/api-server/.git/objects/pack`, 180 * MB, false, CAT.other),
        ]),
      ]),
      createNode("data", `${h}/Projects/api-server/data`, 920 * MB, true, CAT.other, [
        createNode("dev.sqlite", `${h}/Projects/api-server/data/dev.sqlite`, 580 * MB, false, CAT.other),
        createNode("seed-data.json", `${h}/Projects/api-server/data/seed-data.json`, 340 * MB, false, CAT.other),
      ]),
    ]),
    createNode("dotfiles", `${h}/Projects/dotfiles`, 120 * MB, true, CAT.other, [
      createNode(".config", `${h}/Projects/dotfiles/.config`, 80 * MB, true, CAT.other, [
        createNode("nvim", `${h}/Projects/dotfiles/.config/nvim`, 50 * MB, true, CAT.other, [
          createNode("init.lua", `${h}/Projects/dotfiles/.config/nvim/init.lua`, 15 * MB, false, CAT.other),
          createNode("lua", `${h}/Projects/dotfiles/.config/nvim/lua`, 35 * MB, true, CAT.other, [
            createNode("plugins.lua", `${h}/Projects/dotfiles/.config/nvim/lua/plugins.lua`, 20 * MB, false, CAT.other),
            createNode("keymaps.lua", `${h}/Projects/dotfiles/.config/nvim/lua/keymaps.lua`, 15 * MB, false, CAT.other),
          ]),
        ]),
        createNode("tmux", `${h}/Projects/dotfiles/.config/tmux`, 30 * MB, true, CAT.other, [
          createNode("tmux.conf", `${h}/Projects/dotfiles/.config/tmux/tmux.conf`, 18 * MB, false, CAT.other),
          createNode("plugins", `${h}/Projects/dotfiles/.config/tmux/plugins`, 12 * MB, false, CAT.other),
        ]),
      ]),
      createNode("scripts", `${h}/Projects/dotfiles/scripts`, 40 * MB, true, CAT.other, [
        createNode("setup.sh", `${h}/Projects/dotfiles/scripts/setup.sh`, 20 * MB, false, CAT.other),
        createNode("brew-packages.txt", `${h}/Projects/dotfiles/scripts/brew-packages.txt`, 20 * MB, false, CAT.other),
      ]),
    ]),
    createNode("rust-playground", `${h}/Projects/rust-playground`, 9.88 * GB, true, CAT.other, [
      createNode("target", `${h}/Projects/rust-playground/target`, 9.5 * GB, true, CAT.other, [
        createNode("debug", `${h}/Projects/rust-playground/target/debug`, 6.2 * GB, true, CAT.other, [
          createNode("deps", `${h}/Projects/rust-playground/target/debug/deps`, 4.2 * GB, true, CAT.other, [
            createNode("libserde_json.rlib", `${h}/Projects/rust-playground/target/debug/deps/libserde_json.rlib`, 420 * MB, false, CAT.other),
            createNode("libreqwest.rlib", `${h}/Projects/rust-playground/target/debug/deps/libreqwest.rlib`, 380 * MB, false, CAT.other),
            createNode("libtokio.rlib", `${h}/Projects/rust-playground/target/debug/deps/libtokio.rlib`, 350 * MB, false, CAT.other),
            createNode("libhyper.rlib", `${h}/Projects/rust-playground/target/debug/deps/libhyper.rlib`, 280 * MB, false, CAT.other),
            createNode("libserde.rlib", `${h}/Projects/rust-playground/target/debug/deps/libserde.rlib`, 220 * MB, false, CAT.other),
            createNode("libclap.rlib", `${h}/Projects/rust-playground/target/debug/deps/libclap.rlib`, 180 * MB, false, CAT.other),
            createNode("libregex.rlib", `${h}/Projects/rust-playground/target/debug/deps/libregex.rlib`, 150 * MB, false, CAT.other),
            createNode("libchrono.rlib", `${h}/Projects/rust-playground/target/debug/deps/libchrono.rlib`, 120 * MB, false, CAT.other),
            createNode("libtracing.rlib", `${h}/Projects/rust-playground/target/debug/deps/libtracing.rlib`, 110 * MB, false, CAT.other),
            createNode("libtower.rlib", `${h}/Projects/rust-playground/target/debug/deps/libtower.rlib`, 95 * MB, false, CAT.other),
            createNode("libaxum.rlib", `${h}/Projects/rust-playground/target/debug/deps/libaxum.rlib`, 180 * MB, false, CAT.other),
            createNode("libsqlx.rlib", `${h}/Projects/rust-playground/target/debug/deps/libsqlx.rlib`, 250 * MB, false, CAT.other),
            createNode("libring.rlib", `${h}/Projects/rust-playground/target/debug/deps/libring.rlib`, 145 * MB, false, CAT.other),
            createNode("librustls.rlib", `${h}/Projects/rust-playground/target/debug/deps/librustls.rlib`, 160 * MB, false, CAT.other),
            createNode("libmio.rlib", `${h}/Projects/rust-playground/target/debug/deps/libmio.rlib`, 80 * MB, false, CAT.other),
            createNode("libbytes.rlib", `${h}/Projects/rust-playground/target/debug/deps/libbytes.rlib`, 60 * MB, false, CAT.other),
            createNode("libfutures.rlib", `${h}/Projects/rust-playground/target/debug/deps/libfutures.rlib`, 120 * MB, false, CAT.other),
            createNode("librand.rlib", `${h}/Projects/rust-playground/target/debug/deps/librand.rlib`, 65 * MB, false, CAT.other),
            createNode("liburl.rlib", `${h}/Projects/rust-playground/target/debug/deps/liburl.rlib`, 55 * MB, false, CAT.other),
            createNode("libnum_traits.rlib", `${h}/Projects/rust-playground/target/debug/deps/libnum_traits.rlib`, 45 * MB, false, CAT.other),
            createNode("libbase64.rlib", `${h}/Projects/rust-playground/target/debug/deps/libbase64.rlib`, 35 * MB, false, CAT.other),
            createNode("libuuid.rlib", `${h}/Projects/rust-playground/target/debug/deps/libuuid.rlib`, 40 * MB, false, CAT.other),
            createNode("libitertools.rlib", `${h}/Projects/rust-playground/target/debug/deps/libitertools.rlib`, 60 * MB, false, CAT.other),
          ]),
          createNode("build", `${h}/Projects/rust-playground/target/debug/build`, 1.5 * GB, false, CAT.other),
          createNode("incremental", `${h}/Projects/rust-playground/target/debug/incremental`, 500 * MB, false, CAT.other),
        ]),
        createNode("release", `${h}/Projects/rust-playground/target/release`, 3.3 * GB, true, CAT.other, [
          createNode("deps", `${h}/Projects/rust-playground/target/release/deps`, 2.5 * GB, false, CAT.other),
          createNode("build", `${h}/Projects/rust-playground/target/release/build`, 800 * MB, false, CAT.other),
        ]),
      ]),
      createNode("src", `${h}/Projects/rust-playground/src`, 180 * MB, true, CAT.other, [
        createNode("main.rs", `${h}/Projects/rust-playground/src/main.rs`, 80 * MB, false, CAT.other),
        createNode("lib.rs", `${h}/Projects/rust-playground/src/lib.rs`, 100 * MB, false, CAT.other),
      ]),
      createNode(".git", `${h}/Projects/rust-playground/.git`, 200 * MB, true, CAT.other, [
        createNode("objects", `${h}/Projects/rust-playground/.git/objects`, 200 * MB, true, CAT.other, [
          createNode("pack", `${h}/Projects/rust-playground/.git/objects/pack`, 200 * MB, false, CAT.other),
        ]),
      ]),
    ]),
  ]);
  // ── Downloads (~45 GB) ───────────────────────────────────────────
  const downloads = createNode("Downloads", `${h}/Downloads`, 45 * GB, true, CAT.downloads, [
    // TV series folders – 18 GB
    createNode("TV.Show.S01.1080p.WEB-DL", `${h}/Downloads/TV.Show.S01.1080p.WEB-DL`, 12 * GB, true, CAT.downloads, [
      createNode("TV.Show.S01E01.Pilot.1080p.mkv", `${h}/Downloads/TV.Show.S01.1080p.WEB-DL/TV.Show.S01E01.Pilot.1080p.mkv`, 1.3 * GB, false, CAT.downloads),
      createNode("TV.Show.S01E02.The.Setup.1080p.mkv", `${h}/Downloads/TV.Show.S01.1080p.WEB-DL/TV.Show.S01E02.The.Setup.1080p.mkv`, 1.2 * GB, false, CAT.downloads),
      createNode("TV.Show.S01E03.Breakpoint.1080p.mkv", `${h}/Downloads/TV.Show.S01.1080p.WEB-DL/TV.Show.S01E03.Breakpoint.1080p.mkv`, 1.25 * GB, false, CAT.downloads),
      createNode("TV.Show.S01E04.Null.Pointer.1080p.mkv", `${h}/Downloads/TV.Show.S01.1080p.WEB-DL/TV.Show.S01E04.Null.Pointer.1080p.mkv`, 1.15 * GB, false, CAT.downloads),
      createNode("TV.Show.S01E05.Stack.Overflow.1080p.mkv", `${h}/Downloads/TV.Show.S01.1080p.WEB-DL/TV.Show.S01E05.Stack.Overflow.1080p.mkv`, 1.2 * GB, false, CAT.downloads),
      createNode("TV.Show.S01E06.Refactor.1080p.mkv", `${h}/Downloads/TV.Show.S01.1080p.WEB-DL/TV.Show.S01E06.Refactor.1080p.mkv`, 1.3 * GB, false, CAT.downloads),
      createNode("TV.Show.S01E07.Merge.Conflict.1080p.mkv", `${h}/Downloads/TV.Show.S01.1080p.WEB-DL/TV.Show.S01E07.Merge.Conflict.1080p.mkv`, 1.1 * GB, false, CAT.downloads),
      createNode("TV.Show.S01E08.Deadlock.1080p.mkv", `${h}/Downloads/TV.Show.S01.1080p.WEB-DL/TV.Show.S01E08.Deadlock.1080p.mkv`, 1.2 * GB, false, CAT.downloads),
      createNode("TV.Show.S01E09.Race.Condition.1080p.mkv", `${h}/Downloads/TV.Show.S01.1080p.WEB-DL/TV.Show.S01E09.Race.Condition.1080p.mkv`, 1.15 * GB, false, CAT.downloads),
      createNode("TV.Show.S01E10.Ship.It.1080p.mkv", `${h}/Downloads/TV.Show.S01.1080p.WEB-DL/TV.Show.S01E10.Ship.It.1080p.mkv`, 1.15 * GB, false, CAT.downloads),
    ]),
    createNode("Sci.Fi.Series.S02.720p", `${h}/Downloads/Sci.Fi.Series.S02.720p`, 6 * GB, true, CAT.downloads, [
      createNode("Sci.Fi.Series.S02E01.Anomaly.720p.mkv", `${h}/Downloads/Sci.Fi.Series.S02.720p/Sci.Fi.Series.S02E01.Anomaly.720p.mkv`, 620 * MB, false, CAT.downloads),
      createNode("Sci.Fi.Series.S02E02.Singularity.720p.mkv", `${h}/Downloads/Sci.Fi.Series.S02.720p/Sci.Fi.Series.S02E02.Singularity.720p.mkv`, 580 * MB, false, CAT.downloads),
      createNode("Sci.Fi.Series.S02E03.Wormhole.720p.mkv", `${h}/Downloads/Sci.Fi.Series.S02.720p/Sci.Fi.Series.S02E03.Wormhole.720p.mkv`, 610 * MB, false, CAT.downloads),
      createNode("Sci.Fi.Series.S02E04.Paradox.720p.mkv", `${h}/Downloads/Sci.Fi.Series.S02.720p/Sci.Fi.Series.S02E04.Paradox.720p.mkv`, 590 * MB, false, CAT.downloads),
      createNode("Sci.Fi.Series.S02E05.Dark.Matter.720p.mkv", `${h}/Downloads/Sci.Fi.Series.S02.720p/Sci.Fi.Series.S02E05.Dark.Matter.720p.mkv`, 640 * MB, false, CAT.downloads),
      createNode("Sci.Fi.Series.S02E06.Entropy.720p.mkv", `${h}/Downloads/Sci.Fi.Series.S02.720p/Sci.Fi.Series.S02E06.Entropy.720p.mkv`, 600 * MB, false, CAT.downloads),
      createNode("Sci.Fi.Series.S02E07.Quasar.720p.mkv", `${h}/Downloads/Sci.Fi.Series.S02.720p/Sci.Fi.Series.S02E07.Quasar.720p.mkv`, 570 * MB, false, CAT.downloads),
      createNode("Sci.Fi.Series.S02E08.Nebula.720p.mkv", `${h}/Downloads/Sci.Fi.Series.S02.720p/Sci.Fi.Series.S02E08.Nebula.720p.mkv`, 610 * MB, false, CAT.downloads),
      createNode("Sci.Fi.Series.S02E09.Event.Horizon.720p.mkv", `${h}/Downloads/Sci.Fi.Series.S02.720p/Sci.Fi.Series.S02E09.Event.Horizon.720p.mkv`, 630 * MB, false, CAT.downloads),
      createNode("Sci.Fi.Series.S02E10.Terminus.720p.mkv", `${h}/Downloads/Sci.Fi.Series.S02.720p/Sci.Fi.Series.S02E10.Terminus.720p.mkv`, 550 * MB, false, CAT.downloads),
    ]),
    // OS installers and ISOs
    createNode("InstallAssistant.pkg", `${h}/Downloads/InstallAssistant.pkg`, 13.2 * GB, false, CAT.downloads),
    createNode("very-important-cat-video.mp4", `${h}/Downloads/very-important-cat-video.mp4`, 6.2 * GB, false, CAT.downloads),
    createNode("ubuntu-24.04-desktop-amd64.iso", `${h}/Downloads/ubuntu-24.04-desktop-amd64.iso`, 4.7 * GB, false, CAT.downloads),
    createNode("ubuntu-24.04-live-server-amd64.iso", `${h}/Downloads/ubuntu-24.04-live-server-amd64.iso`, 2.2 * GB, false, CAT.downloads),
    createNode("archlinux-2024.03.01-x86_64.iso", `${h}/Downloads/archlinux-2024.03.01-x86_64.iso`, 2.1 * GB, false, CAT.downloads),
    // ML models – 8 GB
    createNode("ML-Models", `${h}/Downloads/ML-Models`, 8 * GB, true, CAT.downloads, [
      createNode("stable-diffusion-xl-base-1.0.safetensors", `${h}/Downloads/ML-Models/stable-diffusion-xl-base-1.0.safetensors`, 3.4 * GB, false, CAT.downloads),
      createNode("llama-2-7b-chat.Q4_K_M.gguf", `${h}/Downloads/ML-Models/llama-2-7b-chat.Q4_K_M.gguf`, 2.1 * GB, false, CAT.downloads),
      createNode("whisper-large-v3.bin", `${h}/Downloads/ML-Models/whisper-large-v3.bin`, 1 * GB, false, CAT.downloads),
      createNode("mistral-7b-instruct-v0.2.Q5_K_M.gguf", `${h}/Downloads/ML-Models/mistral-7b-instruct-v0.2.Q5_K_M.gguf`, 820 * MB, false, CAT.downloads),
      createNode("all-MiniLM-L6-v2.onnx", `${h}/Downloads/ML-Models/all-MiniLM-L6-v2.onnx`, 380 * MB, false, CAT.downloads),
      createNode("sam_vit_h_4b8939.pth", `${h}/Downloads/ML-Models/sam_vit_h_4b8939.pth`, 300 * MB, false, CAT.downloads),
    ]),
    // App installers – 4 GB
    createNode("Xcode_15.4.xip", `${h}/Downloads/Xcode_15.4.xip`, 2.1 * GB, false, CAT.downloads),
    createNode("Firefox-124.0.2.dmg", `${h}/Downloads/Firefox-124.0.2.dmg`, 380 * MB, false, CAT.downloads),
    createNode("Slack-4.38.125-macOS.dmg", `${h}/Downloads/Slack-4.38.125-macOS.dmg`, 195 * MB, false, CAT.downloads),
    createNode("Docker.dmg", `${h}/Downloads/Docker.dmg`, 620 * MB, false, CAT.downloads),
    createNode("Cursor-0.43.6-arm64.dmg", `${h}/Downloads/Cursor-0.43.6-arm64.dmg`, 350 * MB, false, CAT.downloads),
    createNode("OBS-Studio-30.1.2-macOS-Apple.pkg", `${h}/Downloads/OBS-Studio-30.1.2-macOS-Apple.pkg`, 355 * MB, false, CAT.downloads),
    createNode("1Password-8.10.28.dmg", `${h}/Downloads/1Password-8.10.28.dmg`, 165 * MB, false, CAT.downloads),
    createNode("Figma-124.5.0.dmg", `${h}/Downloads/Figma-124.5.0.dmg`, 280 * MB, false, CAT.downloads),
    createNode("Notion-3.5.1.dmg", `${h}/Downloads/Notion-3.5.1.dmg`, 210 * MB, false, CAT.downloads),
    createNode("Spotify-1.2.31.dmg", `${h}/Downloads/Spotify-1.2.31.dmg`, 185 * MB, false, CAT.downloads),
    createNode("zoom-6.0.10.pkg", `${h}/Downloads/zoom-6.0.10.pkg`, 120 * MB, false, CAT.downloads),
    createNode("Postman-macOS-arm64-11.12.0.zip", `${h}/Downloads/Postman-macOS-arm64-11.12.0.zip`, 250 * MB, false, CAT.downloads),
    createNode("TablePlus-5.9.6.dmg", `${h}/Downloads/TablePlus-5.9.6.dmg`, 95 * MB, false, CAT.downloads),
    createNode("iTerm2-3_5_2.zip", `${h}/Downloads/iTerm2-3_5_2.zip`, 42 * MB, false, CAT.downloads),
    // Misc media and files
    createNode("conference-talk-recording.mp4", `${h}/Downloads/conference-talk-recording.mp4`, 1.8 * GB, false, CAT.downloads),
    createNode("design-assets-v2.zip", `${h}/Downloads/design-assets-v2.zip`, 920 * MB, false, CAT.downloads),
    createNode("project-backup-2024-01.tar.gz", `${h}/Downloads/project-backup-2024-01.tar.gz`, 1.2 * GB, false, CAT.downloads),
    createNode("inter-font-family.zip", `${h}/Downloads/inter-font-family.zip`, 180 * MB, false, CAT.downloads),
    createNode("database-dump-prod-2024-02.sql.gz", `${h}/Downloads/database-dump-prod-2024-02.sql.gz`, 450 * MB, false, CAT.downloads),
    createNode("photos-export-2023-december.zip", `${h}/Downloads/photos-export-2023-december.zip`, 250 * MB, false, CAT.downloads),
    createNode("resume-2024-final-v3.pdf", `${h}/Downloads/resume-2024-final-v3.pdf`, 8 * MB, false, CAT.downloads),
    createNode("W2-2023.pdf", `${h}/Downloads/W2-2023.pdf`, 4 * MB, false, CAT.downloads),
    createNode("Homebrew-installer.pkg", `${h}/Downloads/Homebrew-installer.pkg`, 52 * MB, false, CAT.downloads),
    createNode("raycast-1.68.0.dmg", `${h}/Downloads/raycast-1.68.0.dmg`, 36 * MB, false, CAT.downloads),
    createNode("not-a-virus.exe.txt", `${h}/Downloads/not-a-virus.exe.txt`, 0.5 * MB, false, CAT.downloads),
    // Coursera course materials
    createNode("Coursera", `${h}/Downloads/Coursera`, 1.5 * GB, true, CAT.downloads, [
      createNode("Machine Learning Specialization", `${h}/Downloads/Coursera/Machine Learning Specialization`, 900 * MB, true, CAT.downloads, [
        createNode("Course 1 - Supervised Learning", `${h}/Downloads/Coursera/Machine Learning Specialization/Course 1 - Supervised Learning`, 350 * MB, true, CAT.downloads, [
          createNode("Week 1", `${h}/Downloads/Coursera/Machine Learning Specialization/Course 1 - Supervised Learning/Week 1`, 120 * MB, true, CAT.downloads, [
            createNode("lecture-1-introduction.mp4", `${h}/Downloads/Coursera/Machine Learning Specialization/Course 1 - Supervised Learning/Week 1/lecture-1-introduction.mp4`, 45 * MB, false, CAT.downloads),
            createNode("lecture-2-linear-regression.mp4", `${h}/Downloads/Coursera/Machine Learning Specialization/Course 1 - Supervised Learning/Week 1/lecture-2-linear-regression.mp4`, 52 * MB, false, CAT.downloads),
            createNode("lab-1-numpy-intro.ipynb", `${h}/Downloads/Coursera/Machine Learning Specialization/Course 1 - Supervised Learning/Week 1/lab-1-numpy-intro.ipynb`, 8 * MB, false, CAT.downloads),
            createNode("slides-week1.pdf", `${h}/Downloads/Coursera/Machine Learning Specialization/Course 1 - Supervised Learning/Week 1/slides-week1.pdf`, 15 * MB, false, CAT.downloads),
          ]),
          createNode("Week 2", `${h}/Downloads/Coursera/Machine Learning Specialization/Course 1 - Supervised Learning/Week 2`, 130 * MB, true, CAT.downloads, [
            createNode("lecture-3-gradient-descent.mp4", `${h}/Downloads/Coursera/Machine Learning Specialization/Course 1 - Supervised Learning/Week 2/lecture-3-gradient-descent.mp4`, 48 * MB, false, CAT.downloads),
            createNode("lecture-4-multiple-features.mp4", `${h}/Downloads/Coursera/Machine Learning Specialization/Course 1 - Supervised Learning/Week 2/lecture-4-multiple-features.mp4`, 55 * MB, false, CAT.downloads),
            createNode("lab-2-gradient-descent.ipynb", `${h}/Downloads/Coursera/Machine Learning Specialization/Course 1 - Supervised Learning/Week 2/lab-2-gradient-descent.ipynb`, 12 * MB, false, CAT.downloads),
            createNode("slides-week2.pdf", `${h}/Downloads/Coursera/Machine Learning Specialization/Course 1 - Supervised Learning/Week 2/slides-week2.pdf`, 15 * MB, false, CAT.downloads),
          ]),
          createNode("Week 3", `${h}/Downloads/Coursera/Machine Learning Specialization/Course 1 - Supervised Learning/Week 3`, 100 * MB, true, CAT.downloads, [
            createNode("lecture-5-logistic-regression.mp4", `${h}/Downloads/Coursera/Machine Learning Specialization/Course 1 - Supervised Learning/Week 3/lecture-5-logistic-regression.mp4`, 50 * MB, false, CAT.downloads),
            createNode("lab-3-classification.ipynb", `${h}/Downloads/Coursera/Machine Learning Specialization/Course 1 - Supervised Learning/Week 3/lab-3-classification.ipynb`, 18 * MB, false, CAT.downloads),
            createNode("slides-week3.pdf", `${h}/Downloads/Coursera/Machine Learning Specialization/Course 1 - Supervised Learning/Week 3/slides-week3.pdf`, 12 * MB, false, CAT.downloads),
            createNode("quiz-answers.txt", `${h}/Downloads/Coursera/Machine Learning Specialization/Course 1 - Supervised Learning/Week 3/quiz-answers.txt`, 0.5 * MB, false, CAT.downloads),
          ]),
        ]),
        createNode("Course 2 - Advanced Algorithms", `${h}/Downloads/Coursera/Machine Learning Specialization/Course 2 - Advanced Algorithms`, 320 * MB, true, CAT.downloads, [
          createNode("Week 1", `${h}/Downloads/Coursera/Machine Learning Specialization/Course 2 - Advanced Algorithms/Week 1`, 160 * MB, true, CAT.downloads, [
            createNode("lecture-neural-networks.mp4", `${h}/Downloads/Coursera/Machine Learning Specialization/Course 2 - Advanced Algorithms/Week 1/lecture-neural-networks.mp4`, 65 * MB, false, CAT.downloads),
            createNode("lecture-tensorflow-intro.mp4", `${h}/Downloads/Coursera/Machine Learning Specialization/Course 2 - Advanced Algorithms/Week 1/lecture-tensorflow-intro.mp4`, 58 * MB, false, CAT.downloads),
            createNode("lab-neural-network.ipynb", `${h}/Downloads/Coursera/Machine Learning Specialization/Course 2 - Advanced Algorithms/Week 1/lab-neural-network.ipynb`, 22 * MB, false, CAT.downloads),
            createNode("slides-nn.pdf", `${h}/Downloads/Coursera/Machine Learning Specialization/Course 2 - Advanced Algorithms/Week 1/slides-nn.pdf`, 15 * MB, false, CAT.downloads),
          ]),
          createNode("Week 2", `${h}/Downloads/Coursera/Machine Learning Specialization/Course 2 - Advanced Algorithms/Week 2`, 160 * MB, true, CAT.downloads, [
            createNode("lecture-decision-trees.mp4", `${h}/Downloads/Coursera/Machine Learning Specialization/Course 2 - Advanced Algorithms/Week 2/lecture-decision-trees.mp4`, 70 * MB, false, CAT.downloads),
            createNode("lab-decision-trees.ipynb", `${h}/Downloads/Coursera/Machine Learning Specialization/Course 2 - Advanced Algorithms/Week 2/lab-decision-trees.ipynb`, 25 * MB, false, CAT.downloads),
            createNode("slides-trees.pdf", `${h}/Downloads/Coursera/Machine Learning Specialization/Course 2 - Advanced Algorithms/Week 2/slides-trees.pdf`, 15 * MB, false, CAT.downloads),
            createNode("assignment-2.ipynb", `${h}/Downloads/Coursera/Machine Learning Specialization/Course 2 - Advanced Algorithms/Week 2/assignment-2.ipynb`, 30 * MB, false, CAT.downloads),
            createNode("data", `${h}/Downloads/Coursera/Machine Learning Specialization/Course 2 - Advanced Algorithms/Week 2/data`, 20 * MB, true, CAT.downloads, [
              createNode("training_set.csv", `${h}/Downloads/Coursera/Machine Learning Specialization/Course 2 - Advanced Algorithms/Week 2/data/training_set.csv`, 12 * MB, false, CAT.downloads),
              createNode("test_set.csv", `${h}/Downloads/Coursera/Machine Learning Specialization/Course 2 - Advanced Algorithms/Week 2/data/test_set.csv`, 8 * MB, false, CAT.downloads),
            ]),
          ]),
        ]),
        createNode("Course 3 - Unsupervised Learning", `${h}/Downloads/Coursera/Machine Learning Specialization/Course 3 - Unsupervised Learning`, 230 * MB, true, CAT.downloads, [
          createNode("lecture-clustering.mp4", `${h}/Downloads/Coursera/Machine Learning Specialization/Course 3 - Unsupervised Learning/lecture-clustering.mp4`, 60 * MB, false, CAT.downloads),
          createNode("lecture-anomaly-detection.mp4", `${h}/Downloads/Coursera/Machine Learning Specialization/Course 3 - Unsupervised Learning/lecture-anomaly-detection.mp4`, 55 * MB, false, CAT.downloads),
          createNode("lecture-recommender-systems.mp4", `${h}/Downloads/Coursera/Machine Learning Specialization/Course 3 - Unsupervised Learning/lecture-recommender-systems.mp4`, 65 * MB, false, CAT.downloads),
          createNode("lab-kmeans.ipynb", `${h}/Downloads/Coursera/Machine Learning Specialization/Course 3 - Unsupervised Learning/lab-kmeans.ipynb`, 18 * MB, false, CAT.downloads),
          createNode("lab-collaborative-filtering.ipynb", `${h}/Downloads/Coursera/Machine Learning Specialization/Course 3 - Unsupervised Learning/lab-collaborative-filtering.ipynb`, 22 * MB, false, CAT.downloads),
          createNode("slides-unsupervised.pdf", `${h}/Downloads/Coursera/Machine Learning Specialization/Course 3 - Unsupervised Learning/slides-unsupervised.pdf`, 10 * MB, false, CAT.downloads),
        ]),
      ]),
      createNode("Google UX Design Certificate", `${h}/Downloads/Coursera/Google UX Design Certificate`, 600 * MB, true, CAT.downloads, [
        createNode("Module 1 - Foundations", `${h}/Downloads/Coursera/Google UX Design Certificate/Module 1 - Foundations`, 200 * MB, true, CAT.downloads, [
          createNode("intro-to-ux-design.mp4", `${h}/Downloads/Coursera/Google UX Design Certificate/Module 1 - Foundations/intro-to-ux-design.mp4`, 85 * MB, false, CAT.downloads),
          createNode("user-research-methods.mp4", `${h}/Downloads/Coursera/Google UX Design Certificate/Module 1 - Foundations/user-research-methods.mp4`, 72 * MB, false, CAT.downloads),
          createNode("design-thinking-process.pdf", `${h}/Downloads/Coursera/Google UX Design Certificate/Module 1 - Foundations/design-thinking-process.pdf`, 28 * MB, false, CAT.downloads),
          createNode("reading-materials.pdf", `${h}/Downloads/Coursera/Google UX Design Certificate/Module 1 - Foundations/reading-materials.pdf`, 15 * MB, false, CAT.downloads),
        ]),
        createNode("Module 2 - Wireframing", `${h}/Downloads/Coursera/Google UX Design Certificate/Module 2 - Wireframing`, 220 * MB, true, CAT.downloads, [
          createNode("wireframing-basics.mp4", `${h}/Downloads/Coursera/Google UX Design Certificate/Module 2 - Wireframing/wireframing-basics.mp4`, 90 * MB, false, CAT.downloads),
          createNode("figma-tutorial.mp4", `${h}/Downloads/Coursera/Google UX Design Certificate/Module 2 - Wireframing/figma-tutorial.mp4`, 78 * MB, false, CAT.downloads),
          createNode("wireframe-templates.fig", `${h}/Downloads/Coursera/Google UX Design Certificate/Module 2 - Wireframing/wireframe-templates.fig`, 35 * MB, false, CAT.downloads),
          createNode("assignment-wireframes.pdf", `${h}/Downloads/Coursera/Google UX Design Certificate/Module 2 - Wireframing/assignment-wireframes.pdf`, 17 * MB, false, CAT.downloads),
        ]),
        createNode("Module 3 - Prototyping", `${h}/Downloads/Coursera/Google UX Design Certificate/Module 3 - Prototyping`, 180 * MB, true, CAT.downloads, [
          createNode("high-fidelity-prototypes.mp4", `${h}/Downloads/Coursera/Google UX Design Certificate/Module 3 - Prototyping/high-fidelity-prototypes.mp4`, 95 * MB, false, CAT.downloads),
          createNode("usability-testing.mp4", `${h}/Downloads/Coursera/Google UX Design Certificate/Module 3 - Prototyping/usability-testing.mp4`, 65 * MB, false, CAT.downloads),
          createNode("portfolio-project.fig", `${h}/Downloads/Coursera/Google UX Design Certificate/Module 3 - Prototyping/portfolio-project.fig`, 20 * MB, false, CAT.downloads),
        ]),
      ]),
    ]),
    // Software packages and tools
    createNode("Software", `${h}/Downloads/Software`, 800 * MB, true, CAT.downloads, [
      createNode("node-v20.11.1.pkg", `${h}/Downloads/Software/node-v20.11.1.pkg`, 68 * MB, false, CAT.downloads),
      createNode("go1.22.1.darwin-arm64.pkg", `${h}/Downloads/Software/go1.22.1.darwin-arm64.pkg`, 72 * MB, false, CAT.downloads),
      createNode("rustup-init", `${h}/Downloads/Software/rustup-init`, 12 * MB, false, CAT.downloads),
      createNode("Wireshark 4.2.3 Arm 64.dmg", `${h}/Downloads/Software/Wireshark 4.2.3 Arm 64.dmg`, 95 * MB, false, CAT.downloads),
      createNode("Audacity-macOS-3.5.1-arm64.dmg", `${h}/Downloads/Software/Audacity-macOS-3.5.1-arm64.dmg`, 48 * MB, false, CAT.downloads),
      createNode("VLC-3.0.20-arm64.dmg", `${h}/Downloads/Software/VLC-3.0.20-arm64.dmg`, 55 * MB, false, CAT.downloads),
      createNode("HandBrake-1.7.3.dmg", `${h}/Downloads/Software/HandBrake-1.7.3.dmg`, 42 * MB, false, CAT.downloads),
      createNode("Blender-4.0.2-macOS-arm64.dmg", `${h}/Downloads/Software/Blender-4.0.2-macOS-arm64.dmg`, 310 * MB, false, CAT.downloads),
      createNode("GIMP-2.10.36-arm64.dmg", `${h}/Downloads/Software/GIMP-2.10.36-arm64.dmg`, 98 * MB, false, CAT.downloads),
    ]),
    // Old project exports and backups
    createNode("project-exports", `${h}/Downloads/project-exports`, 650 * MB, true, CAT.downloads, [
      createNode("website-redesign-v2-final-FINAL.zip", `${h}/Downloads/project-exports/website-redesign-v2-final-FINAL.zip`, 180 * MB, false, CAT.downloads),
      createNode("mobile-app-build-127.ipa", `${h}/Downloads/project-exports/mobile-app-build-127.ipa`, 95 * MB, false, CAT.downloads),
      createNode("api-docs-export.zip", `${h}/Downloads/project-exports/api-docs-export.zip`, 45 * MB, false, CAT.downloads),
      createNode("figma-exports-2024-01", `${h}/Downloads/project-exports/figma-exports-2024-01`, 220 * MB, true, CAT.downloads, [
        createNode("homepage-desktop.png", `${h}/Downloads/project-exports/figma-exports-2024-01/homepage-desktop.png`, 18 * MB, false, CAT.downloads),
        createNode("homepage-mobile.png", `${h}/Downloads/project-exports/figma-exports-2024-01/homepage-mobile.png`, 12 * MB, false, CAT.downloads),
        createNode("dashboard-v3.png", `${h}/Downloads/project-exports/figma-exports-2024-01/dashboard-v3.png`, 22 * MB, false, CAT.downloads),
        createNode("components-library.fig", `${h}/Downloads/project-exports/figma-exports-2024-01/components-library.fig`, 85 * MB, false, CAT.downloads),
        createNode("icons-svg", `${h}/Downloads/project-exports/figma-exports-2024-01/icons-svg`, 83 * MB, true, CAT.downloads, [
          ...filesBatch(`${h}/Downloads/project-exports/figma-exports-2024-01/icons-svg`, "icon-", "svg", 40, 83 * MB, CAT.downloads),
        ]),
      ]),
      createNode("client-deliverables-q4.zip", `${h}/Downloads/project-exports/client-deliverables-q4.zip`, 110 * MB, false, CAT.downloads),
    ]),
  ]);

  // ── Documents (~30 GB) ───────────────────────────────────────────
  const documents = createNode("Documents", `${h}/Documents`, 30 * GB, true, CAT.documents, [
    // ML project – 18 GB
    createNode("ComfyUI", `${h}/Documents/ComfyUI`, 18 * GB, true, CAT.documents, [
      createNode("models", `${h}/Documents/ComfyUI/models`, 14 * GB, true, CAT.documents, [
        createNode("checkpoints", `${h}/Documents/ComfyUI/models/checkpoints`, 8.5 * GB, true, CAT.documents, [
          createNode("sd_xl_base_1.0.safetensors", `${h}/Documents/ComfyUI/models/checkpoints/sd_xl_base_1.0.safetensors`, 6.5 * GB, false, CAT.documents),
          createNode("dreamshaper_8.safetensors", `${h}/Documents/ComfyUI/models/checkpoints/dreamshaper_8.safetensors`, 2 * GB, false, CAT.documents),
        ]),
        createNode("loras", `${h}/Documents/ComfyUI/models/loras`, 2.5 * GB, true, CAT.documents, [
          createNode("detail_enhancer_xl.safetensors", `${h}/Documents/ComfyUI/models/loras/detail_enhancer_xl.safetensors`, 680 * MB, false, CAT.documents),
          createNode("pixel_art_xl.safetensors", `${h}/Documents/ComfyUI/models/loras/pixel_art_xl.safetensors`, 520 * MB, false, CAT.documents),
          createNode("film_grain.safetensors", `${h}/Documents/ComfyUI/models/loras/film_grain.safetensors`, 480 * MB, false, CAT.documents),
          createNode("add_detail.safetensors", `${h}/Documents/ComfyUI/models/loras/add_detail.safetensors`, 360 * MB, false, CAT.documents),
          createNode("lcm_lora_sdxl.safetensors", `${h}/Documents/ComfyUI/models/loras/lcm_lora_sdxl.safetensors`, 280 * MB, false, CAT.documents),
          createNode("flat_color_anime.safetensors", `${h}/Documents/ComfyUI/models/loras/flat_color_anime.safetensors`, 180 * MB, false, CAT.documents),
        ]),
        createNode("controlnet", `${h}/Documents/ComfyUI/models/controlnet`, 2 * GB, true, CAT.documents, [
          createNode("control_v11p_sd15_canny.pth", `${h}/Documents/ComfyUI/models/controlnet/control_v11p_sd15_canny.pth`, 720 * MB, false, CAT.documents),
          createNode("control_v11p_sd15_openpose.pth", `${h}/Documents/ComfyUI/models/controlnet/control_v11p_sd15_openpose.pth`, 620 * MB, false, CAT.documents),
          createNode("control_v11f1e_sd15_tile.pth", `${h}/Documents/ComfyUI/models/controlnet/control_v11f1e_sd15_tile.pth`, 380 * MB, false, CAT.documents),
          createNode("control_v11p_sd15_lineart.pth", `${h}/Documents/ComfyUI/models/controlnet/control_v11p_sd15_lineart.pth`, 280 * MB, false, CAT.documents),
        ]),
        createNode("vae", `${h}/Documents/ComfyUI/models/vae`, 1 * GB, true, CAT.documents, [
          createNode("sdxl_vae.safetensors", `${h}/Documents/ComfyUI/models/vae/sdxl_vae.safetensors`, 650 * MB, false, CAT.documents),
          createNode("sd15_vae.safetensors", `${h}/Documents/ComfyUI/models/vae/sd15_vae.safetensors`, 350 * MB, false, CAT.documents),
        ]),
      ]),
      createNode("output", `${h}/Documents/ComfyUI/output`, 2.5 * GB, true, CAT.documents, [
        createNode("2024-02", `${h}/Documents/ComfyUI/output/2024-02`, 1.5 * GB, true, CAT.documents, [
          ...filesBatch(`${h}/Documents/ComfyUI/output/2024-02`, "ComfyUI_", "png", 35, 1.5 * GB, CAT.documents),
        ]),
        createNode("2024-01", `${h}/Documents/ComfyUI/output/2024-01`, 1 * GB, true, CAT.documents, [
          ...filesBatch(`${h}/Documents/ComfyUI/output/2024-01`, "ComfyUI_", "png", 24, 1 * GB, CAT.documents),
        ]),
      ]),
      createNode("custom_nodes", `${h}/Documents/ComfyUI/custom_nodes`, 1 * GB, true, CAT.documents, [
        createNode("ComfyUI-Manager", `${h}/Documents/ComfyUI/custom_nodes/ComfyUI-Manager`, 250 * MB, true, CAT.documents, [
          createNode(".git", `${h}/Documents/ComfyUI/custom_nodes/ComfyUI-Manager/.git`, 120 * MB, false, CAT.documents),
          createNode("js", `${h}/Documents/ComfyUI/custom_nodes/ComfyUI-Manager/js`, 80 * MB, false, CAT.documents),
          createNode("__init__.py", `${h}/Documents/ComfyUI/custom_nodes/ComfyUI-Manager/__init__.py`, 50 * MB, false, CAT.documents),
        ]),
        createNode("ComfyUI-Impact-Pack", `${h}/Documents/ComfyUI/custom_nodes/ComfyUI-Impact-Pack`, 350 * MB, true, CAT.documents, [
          createNode("models", `${h}/Documents/ComfyUI/custom_nodes/ComfyUI-Impact-Pack/models`, 200 * MB, false, CAT.documents),
          createNode(".git", `${h}/Documents/ComfyUI/custom_nodes/ComfyUI-Impact-Pack/.git`, 100 * MB, false, CAT.documents),
          createNode("__init__.py", `${h}/Documents/ComfyUI/custom_nodes/ComfyUI-Impact-Pack/__init__.py`, 50 * MB, false, CAT.documents),
        ]),
        createNode("ComfyUI-AnimateDiff-Evolved", `${h}/Documents/ComfyUI/custom_nodes/ComfyUI-AnimateDiff-Evolved`, 220 * MB, true, CAT.documents, [
          createNode("models", `${h}/Documents/ComfyUI/custom_nodes/ComfyUI-AnimateDiff-Evolved/models`, 140 * MB, false, CAT.documents),
          createNode(".git", `${h}/Documents/ComfyUI/custom_nodes/ComfyUI-AnimateDiff-Evolved/.git`, 50 * MB, false, CAT.documents),
          createNode("__init__.py", `${h}/Documents/ComfyUI/custom_nodes/ComfyUI-AnimateDiff-Evolved/__init__.py`, 30 * MB, false, CAT.documents),
        ]),
        createNode("ComfyUI-KJNodes", `${h}/Documents/ComfyUI/custom_nodes/ComfyUI-KJNodes`, 180 * MB, true, CAT.documents, [
          createNode(".git", `${h}/Documents/ComfyUI/custom_nodes/ComfyUI-KJNodes/.git`, 80 * MB, false, CAT.documents),
          createNode("nodes.py", `${h}/Documents/ComfyUI/custom_nodes/ComfyUI-KJNodes/nodes.py`, 60 * MB, false, CAT.documents),
          createNode("__init__.py", `${h}/Documents/ComfyUI/custom_nodes/ComfyUI-KJNodes/__init__.py`, 40 * MB, false, CAT.documents),
        ]),
      ]),
      createNode("venv", `${h}/Documents/ComfyUI/venv`, 500 * MB, true, CAT.documents, [
        createNode("lib", `${h}/Documents/ComfyUI/venv/lib`, 500 * MB, true, CAT.documents, [
          createNode("python3.11", `${h}/Documents/ComfyUI/venv/lib/python3.11`, 500 * MB, true, CAT.documents, [
            createNode("site-packages", `${h}/Documents/ComfyUI/venv/lib/python3.11/site-packages`, 500 * MB, true, CAT.documents, [
              createNode("torch", `${h}/Documents/ComfyUI/venv/lib/python3.11/site-packages/torch`, 220 * MB, false, CAT.documents),
              createNode("numpy", `${h}/Documents/ComfyUI/venv/lib/python3.11/site-packages/numpy`, 100 * MB, false, CAT.documents),
              createNode("PIL", `${h}/Documents/ComfyUI/venv/lib/python3.11/site-packages/PIL`, 80 * MB, false, CAT.documents),
              createNode("safetensors", `${h}/Documents/ComfyUI/venv/lib/python3.11/site-packages/safetensors`, 50 * MB, false, CAT.documents),
              createNode("transformers", `${h}/Documents/ComfyUI/venv/lib/python3.11/site-packages/transformers`, 50 * MB, false, CAT.documents),
            ]),
          ]),
        ]),
      ]),
    ]),
    // Work docs – 6 GB
    createNode("Work", `${h}/Documents/Work`, 6 * GB, true, CAT.documents, [
      createNode("Reports", `${h}/Documents/Work/Reports`, 2.5 * GB, true, CAT.documents, [
        createNode("Q4-2024-financial-report.xlsx", `${h}/Documents/Work/Reports/Q4-2024-financial-report.xlsx`, 180 * MB, false, CAT.documents),
        createNode("annual-review-2024.pptx", `${h}/Documents/Work/Reports/annual-review-2024.pptx`, 320 * MB, false, CAT.documents),
        createNode("project-status-updates", `${h}/Documents/Work/Reports/project-status-updates`, 2 * GB, true, CAT.documents, [
          createNode("sprint-42-retro.pdf", `${h}/Documents/Work/Reports/project-status-updates/sprint-42-retro.pdf`, 280 * MB, false, CAT.documents),
          createNode("sprint-41-retro.pdf", `${h}/Documents/Work/Reports/project-status-updates/sprint-41-retro.pdf`, 250 * MB, false, CAT.documents),
          createNode("roadmap-v3.pdf", `${h}/Documents/Work/Reports/project-status-updates/roadmap-v3.pdf`, 350 * MB, false, CAT.documents),
          createNode("quarterly-metrics-q4.xlsx", `${h}/Documents/Work/Reports/project-status-updates/quarterly-metrics-q4.xlsx`, 280 * MB, false, CAT.documents),
          createNode("quarterly-metrics-q3.xlsx", `${h}/Documents/Work/Reports/project-status-updates/quarterly-metrics-q3.xlsx`, 260 * MB, false, CAT.documents),
          createNode("team-velocity-report.pdf", `${h}/Documents/Work/Reports/project-status-updates/team-velocity-report.pdf`, 180 * MB, false, CAT.documents),
          createNode("architecture-decision-records.pdf", `${h}/Documents/Work/Reports/project-status-updates/architecture-decision-records.pdf`, 200 * MB, false, CAT.documents),
          createNode("incident-postmortem-2024-01.pdf", `${h}/Documents/Work/Reports/project-status-updates/incident-postmortem-2024-01.pdf`, 200 * MB, false, CAT.documents),
        ]),
      ]),
      createNode("Contracts", `${h}/Documents/Work/Contracts`, 1.5 * GB, true, CAT.documents, [
        createNode("vendor-agreement-2024.pdf", `${h}/Documents/Work/Contracts/vendor-agreement-2024.pdf`, 320 * MB, false, CAT.documents),
        createNode("nda-template.docx", `${h}/Documents/Work/Contracts/nda-template.docx`, 180 * MB, false, CAT.documents),
        createNode("employment-offer-letter.pdf", `${h}/Documents/Work/Contracts/employment-offer-letter.pdf`, 250 * MB, false, CAT.documents),
        createNode("insurance-policy-2024.pdf", `${h}/Documents/Work/Contracts/insurance-policy-2024.pdf`, 220 * MB, false, CAT.documents),
        createNode("consulting-agreement-acme.pdf", `${h}/Documents/Work/Contracts/consulting-agreement-acme.pdf`, 180 * MB, false, CAT.documents),
        createNode("software-license-agreement.pdf", `${h}/Documents/Work/Contracts/software-license-agreement.pdf`, 150 * MB, false, CAT.documents),
        createNode("data-processing-agreement.pdf", `${h}/Documents/Work/Contracts/data-processing-agreement.pdf`, 200 * MB, false, CAT.documents),
      ]),
      createNode("Meeting Notes", `${h}/Documents/Work/Meeting Notes`, 2 * GB, true, CAT.documents, [
        createNode("2024-02-15-standup.md", `${h}/Documents/Work/Meeting Notes/2024-02-15-standup.md`, 180 * MB, false, CAT.documents),
        createNode("2024-02-08-standup.md", `${h}/Documents/Work/Meeting Notes/2024-02-08-standup.md`, 160 * MB, false, CAT.documents),
        createNode("2024-02-01-standup.md", `${h}/Documents/Work/Meeting Notes/2024-02-01-standup.md`, 150 * MB, false, CAT.documents),
        createNode("2024-01-25-planning.md", `${h}/Documents/Work/Meeting Notes/2024-01-25-planning.md`, 220 * MB, false, CAT.documents),
        createNode("2024-01-18-planning.md", `${h}/Documents/Work/Meeting Notes/2024-01-18-planning.md`, 200 * MB, false, CAT.documents),
        createNode("architecture-review-2024-02.md", `${h}/Documents/Work/Meeting Notes/architecture-review-2024-02.md`, 280 * MB, false, CAT.documents),
        createNode("product-sync-2024-01.md", `${h}/Documents/Work/Meeting Notes/product-sync-2024-01.md`, 210 * MB, false, CAT.documents),
        createNode("hiring-debrief-2024-01.md", `${h}/Documents/Work/Meeting Notes/hiring-debrief-2024-01.md`, 180 * MB, false, CAT.documents),
        createNode("quarterly-business-review.md", `${h}/Documents/Work/Meeting Notes/quarterly-business-review.md`, 220 * MB, false, CAT.documents),
        createNode("security-audit-review.md", `${h}/Documents/Work/Meeting Notes/security-audit-review.md`, 200 * MB, false, CAT.documents),
      ]),
    ]),
    // Personal files – 6 GB
    createNode("Personal", `${h}/Documents/Personal`, 6 * GB, true, CAT.documents, [
      createNode("Finance", `${h}/Documents/Personal/Finance`, 2.5 * GB, true, CAT.documents, [
        createNode("tax-return-2023.pdf", `${h}/Documents/Personal/Finance/tax-return-2023.pdf`, 250 * MB, false, CAT.documents),
        createNode("tax-return-2022.pdf", `${h}/Documents/Personal/Finance/tax-return-2022.pdf`, 220 * MB, false, CAT.documents),
        createNode("investment-portfolio-2024.xlsx", `${h}/Documents/Personal/Finance/investment-portfolio-2024.xlsx`, 180 * MB, false, CAT.documents),
        createNode("bank-statements-2024", `${h}/Documents/Personal/Finance/bank-statements-2024`, 1.2 * GB, true, CAT.documents, [
          createNode("january-chase.pdf", `${h}/Documents/Personal/Finance/bank-statements-2024/january-chase.pdf`, 160 * MB, false, CAT.documents),
          createNode("february-chase.pdf", `${h}/Documents/Personal/Finance/bank-statements-2024/february-chase.pdf`, 150 * MB, false, CAT.documents),
          createNode("march-chase.pdf", `${h}/Documents/Personal/Finance/bank-statements-2024/march-chase.pdf`, 155 * MB, false, CAT.documents),
          createNode("january-amex.pdf", `${h}/Documents/Personal/Finance/bank-statements-2024/january-amex.pdf`, 145 * MB, false, CAT.documents),
          createNode("february-amex.pdf", `${h}/Documents/Personal/Finance/bank-statements-2024/february-amex.pdf`, 140 * MB, false, CAT.documents),
          createNode("march-amex.pdf", `${h}/Documents/Personal/Finance/bank-statements-2024/march-amex.pdf`, 150 * MB, false, CAT.documents),
          createNode("january-schwab.pdf", `${h}/Documents/Personal/Finance/bank-statements-2024/january-schwab.pdf`, 110 * MB, false, CAT.documents),
          createNode("february-schwab.pdf", `${h}/Documents/Personal/Finance/bank-statements-2024/february-schwab.pdf`, 95 * MB, false, CAT.documents),
          createNode("march-schwab.pdf", `${h}/Documents/Personal/Finance/bank-statements-2024/march-schwab.pdf`, 95 * MB, false, CAT.documents),
        ]),
        createNode("budget-2024.xlsx", `${h}/Documents/Personal/Finance/budget-2024.xlsx`, 230 * MB, false, CAT.documents),
        createNode("home-insurance-policy.pdf", `${h}/Documents/Personal/Finance/home-insurance-policy.pdf`, 180 * MB, false, CAT.documents),
        createNode("car-loan-agreement.pdf", `${h}/Documents/Personal/Finance/car-loan-agreement.pdf`, 240 * MB, false, CAT.documents),
      ]),
      createNode("Recipes", `${h}/Documents/Personal/Recipes`, 800 * MB, true, CAT.documents, [
        createNode("favorites-cookbook.pdf", `${h}/Documents/Personal/Recipes/favorites-cookbook.pdf`, 280 * MB, false, CAT.documents),
        createNode("meal-plans-jan.docx", `${h}/Documents/Personal/Recipes/meal-plans-jan.docx`, 180 * MB, false, CAT.documents),
        createNode("sourdough-notes.md", `${h}/Documents/Personal/Recipes/sourdough-notes.md`, 120 * MB, false, CAT.documents),
        createNode("thanksgiving-2023-menu.pdf", `${h}/Documents/Personal/Recipes/thanksgiving-2023-menu.pdf`, 110 * MB, false, CAT.documents),
        createNode("cocktail-recipes.pdf", `${h}/Documents/Personal/Recipes/cocktail-recipes.pdf`, 110 * MB, false, CAT.documents),
      ]),
      createNode("Books", `${h}/Documents/Personal/Books`, 1.5 * GB, true, CAT.documents, [
        createNode("programming-rust-2nd-edition.epub", `${h}/Documents/Personal/Books/programming-rust-2nd-edition.epub`, 180 * MB, false, CAT.documents),
        createNode("designing-data-intensive-applications.pdf", `${h}/Documents/Personal/Books/designing-data-intensive-applications.pdf`, 220 * MB, false, CAT.documents),
        createNode("system-design-interview-vol2.pdf", `${h}/Documents/Personal/Books/system-design-interview-vol2.pdf`, 150 * MB, false, CAT.documents),
        createNode("the-pragmatic-programmer.epub", `${h}/Documents/Personal/Books/the-pragmatic-programmer.epub`, 120 * MB, false, CAT.documents),
        createNode("clean-code.pdf", `${h}/Documents/Personal/Books/clean-code.pdf`, 130 * MB, false, CAT.documents),
        createNode("structure-and-interpretation-of-computer-programs.pdf", `${h}/Documents/Personal/Books/structure-and-interpretation-of-computer-programs.pdf`, 110 * MB, false, CAT.documents),
        createNode("staff-engineer.epub", `${h}/Documents/Personal/Books/staff-engineer.epub`, 95 * MB, false, CAT.documents),
        createNode("atomic-habits.epub", `${h}/Documents/Personal/Books/atomic-habits.epub`, 85 * MB, false, CAT.documents),
        createNode("project-hail-mary.epub", `${h}/Documents/Personal/Books/project-hail-mary.epub`, 90 * MB, false, CAT.documents),
        createNode("the-three-body-problem.epub", `${h}/Documents/Personal/Books/the-three-body-problem.epub`, 80 * MB, false, CAT.documents),
        createNode("dune.epub", `${h}/Documents/Personal/Books/dune.epub`, 70 * MB, false, CAT.documents),
        createNode("thinking-fast-and-slow.pdf", `${h}/Documents/Personal/Books/thinking-fast-and-slow.pdf`, 85 * MB, false, CAT.documents),
        createNode("sapiens.epub", `${h}/Documents/Personal/Books/sapiens.epub`, 85 * MB, false, CAT.documents),
      ]),
      createNode("Travel", `${h}/Documents/Personal/Travel`, 1.2 * GB, true, CAT.documents, [
        createNode("itinerary-japan-2024.pdf", `${h}/Documents/Personal/Travel/itinerary-japan-2024.pdf`, 220 * MB, false, CAT.documents),
        createNode("hotel-confirmations", `${h}/Documents/Personal/Travel/hotel-confirmations`, 400 * MB, true, CAT.documents, [
          createNode("booking-tokyo-shinjuku.pdf", `${h}/Documents/Personal/Travel/hotel-confirmations/booking-tokyo-shinjuku.pdf`, 110 * MB, false, CAT.documents),
          createNode("booking-kyoto-gion.pdf", `${h}/Documents/Personal/Travel/hotel-confirmations/booking-kyoto-gion.pdf`, 100 * MB, false, CAT.documents),
          createNode("booking-osaka-namba.pdf", `${h}/Documents/Personal/Travel/hotel-confirmations/booking-osaka-namba.pdf`, 95 * MB, false, CAT.documents),
          createNode("booking-hakone-ryokan.pdf", `${h}/Documents/Personal/Travel/hotel-confirmations/booking-hakone-ryokan.pdf`, 95 * MB, false, CAT.documents),
        ]),
        createNode("passport-scan.pdf", `${h}/Documents/Personal/Travel/passport-scan.pdf`, 180 * MB, false, CAT.documents),
        createNode("japan-rail-pass-confirmation.pdf", `${h}/Documents/Personal/Travel/japan-rail-pass-confirmation.pdf`, 150 * MB, false, CAT.documents),
        createNode("flight-tickets-sfo-nrt.pdf", `${h}/Documents/Personal/Travel/flight-tickets-sfo-nrt.pdf`, 130 * MB, false, CAT.documents),
        createNode("travel-insurance-policy.pdf", `${h}/Documents/Personal/Travel/travel-insurance-policy.pdf`, 120 * MB, false, CAT.documents),
      ]),
      createNode("george-p-burdell-diploma.pdf", `${h}/Documents/Personal/george-p-burdell-diploma.pdf`, 120 * MB, false, CAT.documents),
      createNode("Letters", `${h}/Documents/Personal/Letters`, 0, true, CAT.documents, [
        createNode("washington-irving-letter.pdf", `${h}/Documents/Personal/Letters/washington-irving-letter.pdf`, 95 * MB, false, CAT.documents),
        createNode("irving-washington-letter.pdf", `${h}/Documents/Personal/Letters/irving-washington-letter.pdf`, 95 * MB, false, CAT.documents),
      ]),
    ]),
  ]);

  // ── Pictures (~20 GB) ────────────────────────────────────────────
  const pictures = createNode("Pictures", `${h}/Pictures`, 0, true, CAT.pictures, [
    createNode("Photos Library.photoslibrary", `${h}/Pictures/Photos Library.photoslibrary`, 0, true, CAT.pictures, [
      createNode("originals", `${h}/Pictures/Photos Library.photoslibrary/originals`, 0, true, CAT.pictures, [
        createNode("2024", `${h}/Pictures/Photos Library.photoslibrary/originals/2024`, 0, true, CAT.pictures, [
          createNode("02", `${h}/Pictures/Photos Library.photoslibrary/originals/2024/02`, 0, true, CAT.pictures, [
            ...filesBatch(`${h}/Pictures/Photos Library.photoslibrary/originals/2024/02`, "IMG_45", "HEIC", 25, 1.5 * GB, CAT.pictures),
          ]),
          createNode("01", `${h}/Pictures/Photos Library.photoslibrary/originals/2024/01`, 0, true, CAT.pictures, [
            ...filesBatch(`${h}/Pictures/Photos Library.photoslibrary/originals/2024/01`, "IMG_42", "HEIC", 22, 1.5 * GB, CAT.pictures),
          ]),
        ]),
        createNode("2023", `${h}/Pictures/Photos Library.photoslibrary/originals/2023`, 0, true, CAT.pictures, [
          createNode("12", `${h}/Pictures/Photos Library.photoslibrary/originals/2023/12`, 0, true, CAT.pictures, [
            ...filesBatch(`${h}/Pictures/Photos Library.photoslibrary/originals/2023/12`, "IMG_38", "HEIC", 20, 1.2 * GB, CAT.pictures),
          ]),
          createNode("10", `${h}/Pictures/Photos Library.photoslibrary/originals/2023/10`, 0, true, CAT.pictures, [
            ...filesBatch(`${h}/Pictures/Photos Library.photoslibrary/originals/2023/10`, "IMG_36", "HEIC", 18, 1.1 * GB, CAT.pictures),
          ]),
          createNode("08", `${h}/Pictures/Photos Library.photoslibrary/originals/2023/08`, 0, true, CAT.pictures, [
            ...filesBatch(`${h}/Pictures/Photos Library.photoslibrary/originals/2023/08`, "IMG_34", "HEIC", 15, 900 * MB, CAT.pictures),
          ]),
          createNode("06", `${h}/Pictures/Photos Library.photoslibrary/originals/2023/06`, 0, true, CAT.pictures, [
            ...filesBatch(`${h}/Pictures/Photos Library.photoslibrary/originals/2023/06`, "IMG_30", "HEIC", 12, 700 * MB, CAT.pictures),
          ]),
          createNode("03", `${h}/Pictures/Photos Library.photoslibrary/originals/2023/03`, 0, true, CAT.pictures, [
            ...filesBatch(`${h}/Pictures/Photos Library.photoslibrary/originals/2023/03`, "IMG_26", "HEIC", 16, 950 * MB, CAT.pictures),
          ]),
          createNode("01", `${h}/Pictures/Photos Library.photoslibrary/originals/2023/01`, 0, true, CAT.pictures, [
            ...filesBatch(`${h}/Pictures/Photos Library.photoslibrary/originals/2023/01`, "IMG_22", "HEIC", 14, 850 * MB, CAT.pictures),
          ]),
        ]),
        createNode("2022", `${h}/Pictures/Photos Library.photoslibrary/originals/2022`, 0, true, CAT.pictures, [
          createNode("11", `${h}/Pictures/Photos Library.photoslibrary/originals/2022/11`, 0, true, CAT.pictures, [
            ...filesBatch(`${h}/Pictures/Photos Library.photoslibrary/originals/2022/11`, "IMG_18", "HEIC", 15, 900 * MB, CAT.pictures),
          ]),
          createNode("07", `${h}/Pictures/Photos Library.photoslibrary/originals/2022/07`, 0, true, CAT.pictures, [
            ...filesBatch(`${h}/Pictures/Photos Library.photoslibrary/originals/2022/07`, "IMG_14", "HEIC", 18, 1.1 * GB, CAT.pictures),
          ]),
          createNode("04", `${h}/Pictures/Photos Library.photoslibrary/originals/2022/04`, 0, true, CAT.pictures, [
            ...filesBatch(`${h}/Pictures/Photos Library.photoslibrary/originals/2022/04`, "IMG_10", "HEIC", 12, 750 * MB, CAT.pictures),
          ]),
        ]),
      ]),
      createNode("resources", `${h}/Pictures/Photos Library.photoslibrary/resources`, 0, true, CAT.pictures, [
        createNode("derivatives", `${h}/Pictures/Photos Library.photoslibrary/resources/derivatives`, 0, true, CAT.pictures, [
          createNode("masters", `${h}/Pictures/Photos Library.photoslibrary/resources/derivatives/masters`, 2.8 * GB, false, CAT.pictures),
        ]),
        createNode("cpl", `${h}/Pictures/Photos Library.photoslibrary/resources/cpl`, 0, true, CAT.pictures, [
          createNode("cloudsync.noindex", `${h}/Pictures/Photos Library.photoslibrary/resources/cpl/cloudsync.noindex`, 1.2 * GB, false, CAT.pictures),
        ]),
      ]),
    ]),
    // iPhone DCIM import — people often copy these off their phone
    createNode("iPhone DCIM Import", `${h}/Pictures/iPhone DCIM Import`, 0, true, CAT.pictures, [
      createNode("100APPLE", `${h}/Pictures/iPhone DCIM Import/100APPLE`, 0, true, CAT.pictures, [
        ...filesBatch(`${h}/Pictures/iPhone DCIM Import/100APPLE`, "IMG_0", "HEIC", 30, 1.8 * GB, CAT.pictures),
      ]),
      createNode("101APPLE", `${h}/Pictures/iPhone DCIM Import/101APPLE`, 0, true, CAT.pictures, [
        ...filesBatch(`${h}/Pictures/iPhone DCIM Import/101APPLE`, "IMG_1", "HEIC", 25, 1.5 * GB, CAT.pictures),
      ]),
    ]),
    // Lightroom exported edits
    createNode("Lightroom Exports", `${h}/Pictures/Lightroom Exports`, 0, true, CAT.pictures, [
      createNode("2024-02 Product Shoot", `${h}/Pictures/Lightroom Exports/2024-02 Product Shoot`, 0, true, CAT.pictures, [
        ...filesBatch(`${h}/Pictures/Lightroom Exports/2024-02 Product Shoot`, "product_", "jpg", 20, 620 * MB, CAT.pictures),
      ]),
      createNode("2024-01 Headshots", `${h}/Pictures/Lightroom Exports/2024-01 Headshots`, 0, true, CAT.pictures, [
        ...filesBatch(`${h}/Pictures/Lightroom Exports/2024-01 Headshots`, "headshot_", "tiff", 12, 480 * MB, CAT.pictures),
      ]),
      createNode("2023-12 Holiday Party", `${h}/Pictures/Lightroom Exports/2023-12 Holiday Party`, 0, true, CAT.pictures, [
        ...filesBatch(`${h}/Pictures/Lightroom Exports/2023-12 Holiday Party`, "holiday_", "jpg", 35, 850 * MB, CAT.pictures),
      ]),
    ]),
    createNode("Screenshots", `${h}/Pictures/Screenshots`, 1.2 * GB, true, CAT.pictures, [
      createNode("Screenshot 2024-02-15 at 14.32.18.png", `${h}/Pictures/Screenshots/Screenshot 2024-02-15 at 14.32.18.png`, 4.2 * MB, false, CAT.pictures),
      createNode("Screenshot 2024-02-14 at 10.15.42.png", `${h}/Pictures/Screenshots/Screenshot 2024-02-14 at 10.15.42.png`, 3.8 * MB, false, CAT.pictures),
      createNode("Screenshot 2024-02-12 at 16.45.03.png", `${h}/Pictures/Screenshots/Screenshot 2024-02-12 at 16.45.03.png`, 5.1 * MB, false, CAT.pictures),
      createNode("Screenshot 2024-02-10 at 09.22.55.png", `${h}/Pictures/Screenshots/Screenshot 2024-02-10 at 09.22.55.png`, 3.5 * MB, false, CAT.pictures),
      createNode("Screenshot 2024-02-08 at 11.38.12.png", `${h}/Pictures/Screenshots/Screenshot 2024-02-08 at 11.38.12.png`, 4.8 * MB, false, CAT.pictures),
      createNode("Screenshot 2024-02-05 at 15.20.33.png", `${h}/Pictures/Screenshots/Screenshot 2024-02-05 at 15.20.33.png`, 3.2 * MB, false, CAT.pictures),
      createNode("Screenshot 2024-02-01 at 08.44.19.png", `${h}/Pictures/Screenshots/Screenshot 2024-02-01 at 08.44.19.png`, 4.5 * MB, false, CAT.pictures),
      createNode("Screenshot 2024-01-30 at 13.55.27.png", `${h}/Pictures/Screenshots/Screenshot 2024-01-30 at 13.55.27.png`, 3.9 * MB, false, CAT.pictures),
      createNode("Screenshot 2024-01-28 at 17.10.45.png", `${h}/Pictures/Screenshots/Screenshot 2024-01-28 at 17.10.45.png`, 5.2 * MB, false, CAT.pictures),
      createNode("Screenshot 2024-01-25 at 10.33.08.png", `${h}/Pictures/Screenshots/Screenshot 2024-01-25 at 10.33.08.png`, 3.6 * MB, false, CAT.pictures),
      createNode("Screenshot 2024-01-22 at 14.18.52.png", `${h}/Pictures/Screenshots/Screenshot 2024-01-22 at 14.18.52.png`, 4.1 * MB, false, CAT.pictures),
      createNode("Screenshot 2024-01-20 at 09.45.33.png", `${h}/Pictures/Screenshots/Screenshot 2024-01-20 at 09.45.33.png`, 3.4 * MB, false, CAT.pictures),
      createNode("Screenshot 2024-01-18 at 16.22.15.png", `${h}/Pictures/Screenshots/Screenshot 2024-01-18 at 16.22.15.png`, 4.7 * MB, false, CAT.pictures),
      createNode("Screenshot 2024-01-15 at 11.08.41.png", `${h}/Pictures/Screenshots/Screenshot 2024-01-15 at 11.08.41.png`, 3.3 * MB, false, CAT.pictures),
      createNode("Screenshot 2024-01-12 at 15.52.07.png", `${h}/Pictures/Screenshots/Screenshot 2024-01-12 at 15.52.07.png`, 4.4 * MB, false, CAT.pictures),
      createNode("Screenshot 2024-01-10 at 08.35.29.png", `${h}/Pictures/Screenshots/Screenshot 2024-01-10 at 08.35.29.png`, 3.7 * MB, false, CAT.pictures),
      createNode("Screenshot 2024-01-08 at 13.20.44.png", `${h}/Pictures/Screenshots/Screenshot 2024-01-08 at 13.20.44.png`, 5.3 * MB, false, CAT.pictures),
      createNode("Screenshot 2024-01-05 at 10.15.18.png", `${h}/Pictures/Screenshots/Screenshot 2024-01-05 at 10.15.18.png`, 3.8 * MB, false, CAT.pictures),
      createNode("Screenshot 2024-01-03 at 17.42.55.png", `${h}/Pictures/Screenshots/Screenshot 2024-01-03 at 17.42.55.png`, 4.2 * MB, false, CAT.pictures),
      createNode("Screenshot 2024-01-01 at 12.05.33.png", `${h}/Pictures/Screenshots/Screenshot 2024-01-01 at 12.05.33.png`, 3.5 * MB, false, CAT.pictures),
      createNode("Screenshot 2023-12-28 at 09.30.12.png", `${h}/Pictures/Screenshots/Screenshot 2023-12-28 at 09.30.12.png`, 4.6 * MB, false, CAT.pictures),
      createNode("Screenshot 2023-12-25 at 14.48.07.png", `${h}/Pictures/Screenshots/Screenshot 2023-12-25 at 14.48.07.png`, 3.1 * MB, false, CAT.pictures),
      createNode("Screenshot 2023-12-22 at 11.15.39.png", `${h}/Pictures/Screenshots/Screenshot 2023-12-22 at 11.15.39.png`, 4.9 * MB, false, CAT.pictures),
      createNode("Screenshot 2023-12-20 at 16.33.24.png", `${h}/Pictures/Screenshots/Screenshot 2023-12-20 at 16.33.24.png`, 3.4 * MB, false, CAT.pictures),
      createNode("Screenshot 2023-12-18 at 08.55.42.png", `${h}/Pictures/Screenshots/Screenshot 2023-12-18 at 08.55.42.png`, 4.3 * MB, false, CAT.pictures),
      createNode("Screenshot 2023-12-15 at 13.22.18.png", `${h}/Pictures/Screenshots/Screenshot 2023-12-15 at 13.22.18.png`, 3.6 * MB, false, CAT.pictures),
      createNode("Screenshot 2023-12-12 at 10.40.55.png", `${h}/Pictures/Screenshots/Screenshot 2023-12-12 at 10.40.55.png`, 5.0 * MB, false, CAT.pictures),
      createNode("Screenshot 2023-12-10 at 15.18.33.png", `${h}/Pictures/Screenshots/Screenshot 2023-12-10 at 15.18.33.png`, 3.9 * MB, false, CAT.pictures),
      createNode("Screenshot 2023-12-08 at 09.05.12.png", `${h}/Pictures/Screenshots/Screenshot 2023-12-08 at 09.05.12.png`, 4.0 * MB, false, CAT.pictures),
      createNode("Screenshot 2023-12-05 at 14.32.44.png", `${h}/Pictures/Screenshots/Screenshot 2023-12-05 at 14.32.44.png`, 3.3 * MB, false, CAT.pictures),
      ...filesBatch(`${h}/Pictures/Screenshots`, "Screenshot 2023-", "png", 20, 1.2 * GB - 122.3 * MB, CAT.pictures),
    ]),
    createNode("Exports", `${h}/Pictures/Exports`, 500 * MB, true, CAT.pictures, [
      createNode("website-hero-banner.png", `${h}/Pictures/Exports/website-hero-banner.png`, 45 * MB, false, CAT.pictures),
      createNode("app-icon-1024.png", `${h}/Pictures/Exports/app-icon-1024.png`, 12 * MB, false, CAT.pictures),
      createNode("social-media-og-image.png", `${h}/Pictures/Exports/social-media-og-image.png`, 18 * MB, false, CAT.pictures),
      createNode("presentation-diagrams", `${h}/Pictures/Exports/presentation-diagrams`, 225 * MB, true, CAT.pictures, [
        createNode("architecture-overview.png", `${h}/Pictures/Exports/presentation-diagrams/architecture-overview.png`, 55 * MB, false, CAT.pictures),
        createNode("data-flow-diagram.png", `${h}/Pictures/Exports/presentation-diagrams/data-flow-diagram.png`, 45 * MB, false, CAT.pictures),
        createNode("deployment-pipeline.png", `${h}/Pictures/Exports/presentation-diagrams/deployment-pipeline.png`, 40 * MB, false, CAT.pictures),
        createNode("system-components.png", `${h}/Pictures/Exports/presentation-diagrams/system-components.png`, 42 * MB, false, CAT.pictures),
        createNode("er-diagram.png", `${h}/Pictures/Exports/presentation-diagrams/er-diagram.png`, 43 * MB, false, CAT.pictures),
      ]),
      createNode("product-screenshots", `${h}/Pictures/Exports/product-screenshots`, 200 * MB, true, CAT.pictures, [
        createNode("dashboard-light.png", `${h}/Pictures/Exports/product-screenshots/dashboard-light.png`, 42 * MB, false, CAT.pictures),
        createNode("dashboard-dark.png", `${h}/Pictures/Exports/product-screenshots/dashboard-dark.png`, 40 * MB, false, CAT.pictures),
        createNode("settings-page.png", `${h}/Pictures/Exports/product-screenshots/settings-page.png`, 35 * MB, false, CAT.pictures),
        createNode("onboarding-flow.png", `${h}/Pictures/Exports/product-screenshots/onboarding-flow.png`, 38 * MB, false, CAT.pictures),
        createNode("mobile-view.png", `${h}/Pictures/Exports/product-screenshots/mobile-view.png`, 45 * MB, false, CAT.pictures),
      ]),
    ]),
    createNode("Wallpapers", `${h}/Pictures/Wallpapers`, 500 * MB, true, CAT.pictures, [
      createNode("iceland-aurora-4k.jpg", `${h}/Pictures/Wallpapers/iceland-aurora-4k.jpg`, 22 * MB, false, CAT.pictures),
      createNode("yosemite-valley-4k.jpg", `${h}/Pictures/Wallpapers/yosemite-valley-4k.jpg`, 25 * MB, false, CAT.pictures),
      createNode("tokyo-night-4k.jpg", `${h}/Pictures/Wallpapers/tokyo-night-4k.jpg`, 18 * MB, false, CAT.pictures),
      createNode("abstract-gradient-01.jpg", `${h}/Pictures/Wallpapers/abstract-gradient-01.jpg`, 15 * MB, false, CAT.pictures),
      createNode("abstract-gradient-02.jpg", `${h}/Pictures/Wallpapers/abstract-gradient-02.jpg`, 14 * MB, false, CAT.pictures),
      createNode("mountain-lake-4k.jpg", `${h}/Pictures/Wallpapers/mountain-lake-4k.jpg`, 20 * MB, false, CAT.pictures),
      createNode("ocean-sunset-4k.jpg", `${h}/Pictures/Wallpapers/ocean-sunset-4k.jpg`, 19 * MB, false, CAT.pictures),
      createNode("forest-fog-4k.jpg", `${h}/Pictures/Wallpapers/forest-fog-4k.jpg`, 17 * MB, false, CAT.pictures),
      createNode("space-nebula-4k.jpg", `${h}/Pictures/Wallpapers/space-nebula-4k.jpg`, 21 * MB, false, CAT.pictures),
      ...filesBatch(`${h}/Pictures/Wallpapers`, "wallpaper-", "jpg", 20, 500 * MB - 171 * MB, CAT.pictures),
    ]),
  ]);

  // ── Movies (~30 GB) ──────────────────────────────────────────────
  const movies = createNode("Movies", `${h}/Movies`, 0, true, CAT.movies, [
    createNode("Screen Recordings", `${h}/Movies/Screen Recordings`, 0, true, CAT.movies, [
      createNode("2024-02", `${h}/Movies/Screen Recordings/2024-02`, 0, true, CAT.movies, [
        createNode("app-demo-2024-02-15.mov", `${h}/Movies/Screen Recordings/2024-02/app-demo-2024-02-15.mov`, 1.4 * GB, false, CAT.movies),
        createNode("bug-repro-issue-342.mov", `${h}/Movies/Screen Recordings/2024-02/bug-repro-issue-342.mov`, 450 * MB, false, CAT.movies),
        createNode("design-review-session-feb.mov", `${h}/Movies/Screen Recordings/2024-02/design-review-session-feb.mov`, 850 * MB, false, CAT.movies),
        createNode("zoom-all-hands-2024-02-19.mov", `${h}/Movies/Screen Recordings/2024-02/zoom-all-hands-2024-02-19.mov`, 1.2 * GB, false, CAT.movies),
        createNode("client-demo-acme-v2.mov", `${h}/Movies/Screen Recordings/2024-02/client-demo-acme-v2.mov`, 680 * MB, false, CAT.movies),
      ]),
      createNode("2024-01", `${h}/Movies/Screen Recordings/2024-01`, 0, true, CAT.movies, [
        createNode("standup-recording-2024-01-29.mov", `${h}/Movies/Screen Recordings/2024-01/standup-recording-2024-01-29.mov`, 380 * MB, false, CAT.movies),
        createNode("user-testing-session-01.mov", `${h}/Movies/Screen Recordings/2024-01/user-testing-session-01.mov`, 920 * MB, false, CAT.movies),
        createNode("code-walkthrough-pr-156.mov", `${h}/Movies/Screen Recordings/2024-01/code-walkthrough-pr-156.mov`, 550 * MB, false, CAT.movies),
        createNode("performance-profiling-jan.mov", `${h}/Movies/Screen Recordings/2024-01/performance-profiling-jan.mov`, 480 * MB, false, CAT.movies),
        createNode("onboarding-flow-recording.mov", `${h}/Movies/Screen Recordings/2024-01/onboarding-flow-recording.mov`, 420 * MB, false, CAT.movies),
        createNode("interview-panel-2024-01-15.mov", `${h}/Movies/Screen Recordings/2024-01/interview-panel-2024-01-15.mov`, 1.1 * GB, false, CAT.movies),
      ]),
      createNode("2023-12", `${h}/Movies/Screen Recordings/2023-12`, 0, true, CAT.movies, [
        createNode("year-end-demo.mov", `${h}/Movies/Screen Recordings/2023-12/year-end-demo.mov`, 780 * MB, false, CAT.movies),
        createNode("holiday-hackathon-presentation.mov", `${h}/Movies/Screen Recordings/2023-12/holiday-hackathon-presentation.mov`, 620 * MB, false, CAT.movies),
        createNode("sprint-retrospective-dec.mov", `${h}/Movies/Screen Recordings/2023-12/sprint-retrospective-dec.mov`, 450 * MB, false, CAT.movies),
        createNode("product-roadmap-review.mov", `${h}/Movies/Screen Recordings/2023-12/product-roadmap-review.mov`, 550 * MB, false, CAT.movies),
      ]),
      createNode("2023-11", `${h}/Movies/Screen Recordings/2023-11`, 0, true, CAT.movies, [
        createNode("architecture-deep-dive.mov", `${h}/Movies/Screen Recordings/2023-11/architecture-deep-dive.mov`, 1.2 * GB, false, CAT.movies),
        createNode("security-audit-walkthrough.mov", `${h}/Movies/Screen Recordings/2023-11/security-audit-walkthrough.mov`, 680 * MB, false, CAT.movies),
        createNode("design-system-workshop.mov", `${h}/Movies/Screen Recordings/2023-11/design-system-workshop.mov`, 850 * MB, false, CAT.movies),
      ]),
    ]),
    createNode("Home Videos", `${h}/Movies/Home Videos`, 0, true, CAT.movies, [
      createNode("Family Vacation 2024", `${h}/Movies/Home Videos/Family Vacation 2024`, 0, true, CAT.movies, [
        createNode("Day 1", `${h}/Movies/Home Videos/Family Vacation 2024/Day 1`, 0, true, CAT.movies, [
          createNode("beach-day.mov", `${h}/Movies/Home Videos/Family Vacation 2024/Day 1/beach-day.mov`, 580 * MB, false, CAT.movies),
          createNode("sunset-timelapse.mov", `${h}/Movies/Home Videos/Family Vacation 2024/Day 1/sunset-timelapse.mov`, 380 * MB, false, CAT.movies),
          createNode("IMG_4521.MOV", `${h}/Movies/Home Videos/Family Vacation 2024/Day 1/IMG_4521.MOV`, 290 * MB, false, CAT.movies),
          createNode("IMG_4522.MOV", `${h}/Movies/Home Videos/Family Vacation 2024/Day 1/IMG_4522.MOV`, 180 * MB, false, CAT.movies),
          createNode("IMG_4523.MOV", `${h}/Movies/Home Videos/Family Vacation 2024/Day 1/IMG_4523.MOV`, 220 * MB, false, CAT.movies),
        ]),
        createNode("Day 2", `${h}/Movies/Home Videos/Family Vacation 2024/Day 2`, 0, true, CAT.movies, [
          createNode("hiking-trip.mov", `${h}/Movies/Home Videos/Family Vacation 2024/Day 2/hiking-trip.mov`, 720 * MB, false, CAT.movies),
          createNode("IMG_4538.MOV", `${h}/Movies/Home Videos/Family Vacation 2024/Day 2/IMG_4538.MOV`, 195 * MB, false, CAT.movies),
          createNode("IMG_4542.MOV", `${h}/Movies/Home Videos/Family Vacation 2024/Day 2/IMG_4542.MOV`, 265 * MB, false, CAT.movies),
          createNode("waterfall-slow-mo.mov", `${h}/Movies/Home Videos/Family Vacation 2024/Day 2/waterfall-slow-mo.mov`, 340 * MB, false, CAT.movies),
        ]),
        createNode("Day 3", `${h}/Movies/Home Videos/Family Vacation 2024/Day 3`, 0, true, CAT.movies, [
          createNode("snorkeling-gopro.mp4", `${h}/Movies/Home Videos/Family Vacation 2024/Day 3/snorkeling-gopro.mp4`, 850 * MB, false, CAT.movies),
          createNode("restaurant-dinner.mov", `${h}/Movies/Home Videos/Family Vacation 2024/Day 3/restaurant-dinner.mov`, 320 * MB, false, CAT.movies),
          createNode("IMG_4567.MOV", `${h}/Movies/Home Videos/Family Vacation 2024/Day 3/IMG_4567.MOV`, 200 * MB, false, CAT.movies),
          createNode("drone-coastal-flyover.mp4", `${h}/Movies/Home Videos/Family Vacation 2024/Day 3/drone-coastal-flyover.mp4`, 680 * MB, false, CAT.movies),
        ]),
        createNode("Day 4", `${h}/Movies/Home Videos/Family Vacation 2024/Day 4`, 0, true, CAT.movies, [
          createNode("kayaking-adventure.mp4", `${h}/Movies/Home Videos/Family Vacation 2024/Day 4/kayaking-adventure.mp4`, 750 * MB, false, CAT.movies),
          createNode("market-walk.mov", `${h}/Movies/Home Videos/Family Vacation 2024/Day 4/market-walk.mov`, 420 * MB, false, CAT.movies),
          createNode("IMG_4589.MOV", `${h}/Movies/Home Videos/Family Vacation 2024/Day 4/IMG_4589.MOV`, 310 * MB, false, CAT.movies),
        ]),
      ]),
      createNode("Graduation", `${h}/Movies/Home Videos/Graduation`, 0, true, CAT.movies, [
        createNode("ceremony.mov", `${h}/Movies/Home Videos/Graduation/ceremony.mov`, 1.5 * GB, false, CAT.movies),
        createNode("family-photos-slideshow.mov", `${h}/Movies/Home Videos/Graduation/family-photos-slideshow.mov`, 350 * MB, false, CAT.movies),
        createNode("after-party.mov", `${h}/Movies/Home Videos/Graduation/after-party.mov`, 480 * MB, false, CAT.movies),
        createNode("cap-toss.mov", `${h}/Movies/Home Videos/Graduation/cap-toss.mov`, 120 * MB, false, CAT.movies),
      ]),
      createNode("Birthday 2023", `${h}/Movies/Home Videos/Birthday 2023`, 0, true, CAT.movies, [
        createNode("surprise-reaction.mov", `${h}/Movies/Home Videos/Birthday 2023/surprise-reaction.mov`, 380 * MB, false, CAT.movies),
        createNode("cake-cutting.mov", `${h}/Movies/Home Videos/Birthday 2023/cake-cutting.mov`, 220 * MB, false, CAT.movies),
        createNode("group-photo-video.mov", `${h}/Movies/Home Videos/Birthday 2023/group-photo-video.mov`, 195 * MB, false, CAT.movies),
        createNode("karaoke-compilation.mov", `${h}/Movies/Home Videos/Birthday 2023/karaoke-compilation.mov`, 450 * MB, false, CAT.movies),
      ]),
      createNode("Wedding 2023", `${h}/Movies/Home Videos/Wedding 2023`, 0, true, CAT.movies, [
        createNode("ceremony-full.mov", `${h}/Movies/Home Videos/Wedding 2023/ceremony-full.mov`, 2.8 * GB, false, CAT.movies),
        createNode("reception-highlights.mov", `${h}/Movies/Home Videos/Wedding 2023/reception-highlights.mov`, 1.5 * GB, false, CAT.movies),
        createNode("first-dance.mov", `${h}/Movies/Home Videos/Wedding 2023/first-dance.mov`, 380 * MB, false, CAT.movies),
        createNode("speeches-compilation.mov", `${h}/Movies/Home Videos/Wedding 2023/speeches-compilation.mov`, 920 * MB, false, CAT.movies),
        createNode("drone-venue-flyover.mp4", `${h}/Movies/Home Videos/Wedding 2023/drone-venue-flyover.mp4`, 650 * MB, false, CAT.movies),
        createNode("photo-booth-clips.mov", `${h}/Movies/Home Videos/Wedding 2023/photo-booth-clips.mov`, 350 * MB, false, CAT.movies),
      ]),
    ]),
    createNode("GoPro", `${h}/Movies/GoPro`, 0, true, CAT.movies, [
      createNode("2024-02-skiing", `${h}/Movies/GoPro/2024-02-skiing`, 0, true, CAT.movies, [
        createNode("GX010084.MP4", `${h}/Movies/GoPro/2024-02-skiing/GX010084.MP4`, 1.8 * GB, false, CAT.movies),
        createNode("GX010085.MP4", `${h}/Movies/GoPro/2024-02-skiing/GX010085.MP4`, 1.5 * GB, false, CAT.movies),
        createNode("GX010086.MP4", `${h}/Movies/GoPro/2024-02-skiing/GX010086.MP4`, 2.1 * GB, false, CAT.movies),
        createNode("GX010087.MP4", `${h}/Movies/GoPro/2024-02-skiing/GX010087.MP4`, 1.2 * GB, false, CAT.movies),
      ]),
      createNode("2023-08-surfing", `${h}/Movies/GoPro/2023-08-surfing`, 0, true, CAT.movies, [
        createNode("GX010041.MP4", `${h}/Movies/GoPro/2023-08-surfing/GX010041.MP4`, 1.4 * GB, false, CAT.movies),
        createNode("GX010042.MP4", `${h}/Movies/GoPro/2023-08-surfing/GX010042.MP4`, 1.1 * GB, false, CAT.movies),
        createNode("GX010043.MP4", `${h}/Movies/GoPro/2023-08-surfing/GX010043.MP4`, 950 * MB, false, CAT.movies),
      ]),
    ]),
    createNode("Downloaded", `${h}/Movies/Downloaded`, 0, true, CAT.movies, [
      createNode("Conference Talks", `${h}/Movies/Downloaded/Conference Talks`, 0, true, CAT.movies, [
        createNode("dotJS-2024-keynote-performance-web.mp4", `${h}/Movies/Downloaded/Conference Talks/dotJS-2024-keynote-performance-web.mp4`, 680 * MB, false, CAT.movies),
        createNode("RustConf-2024-async-patterns.mp4", `${h}/Movies/Downloaded/Conference Talks/RustConf-2024-async-patterns.mp4`, 520 * MB, false, CAT.movies),
        createNode("WWDC-2024-swift-concurrency.mp4", `${h}/Movies/Downloaded/Conference Talks/WWDC-2024-swift-concurrency.mp4`, 550 * MB, false, CAT.movies),
        createNode("ReactConf-2024-server-components.mp4", `${h}/Movies/Downloaded/Conference Talks/ReactConf-2024-server-components.mp4`, 480 * MB, false, CAT.movies),
        createNode("Strange-Loop-2023-data-structures.mp4", `${h}/Movies/Downloaded/Conference Talks/Strange-Loop-2023-data-structures.mp4`, 470 * MB, false, CAT.movies),
      ]),
      createNode("Tutorials", `${h}/Movies/Downloaded/Tutorials`, 0, true, CAT.movies, [
        createNode("ThePrimeagen-vim-masterclass.mp4", `${h}/Movies/Downloaded/Tutorials/ThePrimeagen-vim-masterclass.mp4`, 480 * MB, false, CAT.movies),
        createNode("fireship-nextjs-full-course.mp4", `${h}/Movies/Downloaded/Tutorials/fireship-nextjs-full-course.mp4`, 510 * MB, false, CAT.movies),
        createNode("3blue1brown-linear-algebra.mp4", `${h}/Movies/Downloaded/Tutorials/3blue1brown-linear-algebra.mp4`, 365 * MB, false, CAT.movies),
        createNode("ben-awad-graphql-tutorial.mp4", `${h}/Movies/Downloaded/Tutorials/ben-awad-graphql-tutorial.mp4`, 345 * MB, false, CAT.movies),
        createNode("how-to-exit-vim.mp4", `${h}/Movies/Downloaded/Tutorials/how-to-exit-vim.mp4`, 420 * MB, false, CAT.movies),
      ]),
      createNode("10-hours-of-nyan-cat.mp4", `${h}/Movies/Downloaded/10-hours-of-nyan-cat.mp4`, 2.4 * GB, false, CAT.movies),
    ]),
    createNode("iMovie Library.imovielibrary", `${h}/Movies/iMovie Library.imovielibrary`, 0, true, CAT.movies, [
      createNode("Render Files", `${h}/Movies/iMovie Library.imovielibrary/Render Files`, 0, true, CAT.movies, [
        ...filesBatch(`${h}/Movies/iMovie Library.imovielibrary/Render Files`, "render-", "mov", 12, 1.8 * GB, CAT.movies),
      ]),
      createNode("Original Media", `${h}/Movies/iMovie Library.imovielibrary/Original Media`, 0, true, CAT.movies, [
        createNode("clip-001.mov", `${h}/Movies/iMovie Library.imovielibrary/Original Media/clip-001.mov`, 265 * MB, false, CAT.movies),
        createNode("clip-002.mov", `${h}/Movies/iMovie Library.imovielibrary/Original Media/clip-002.mov`, 372 * MB, false, CAT.movies),
        createNode("clip-003.mov", `${h}/Movies/iMovie Library.imovielibrary/Original Media/clip-003.mov`, 263 * MB, false, CAT.movies),
        createNode("clip-004.mov", `${h}/Movies/iMovie Library.imovielibrary/Original Media/clip-004.mov`, 190 * MB, false, CAT.movies),
        createNode("clip-005.mov", `${h}/Movies/iMovie Library.imovielibrary/Original Media/clip-005.mov`, 310 * MB, false, CAT.movies),
      ]),
      createNode("Analysis Files", `${h}/Movies/iMovie Library.imovielibrary/Analysis Files`, 0, true, CAT.movies, [
        ...filesBatch(`${h}/Movies/iMovie Library.imovielibrary/Analysis Files`, "analysis-", "plist", 15, 200 * MB, CAT.movies),
      ]),
    ]),
    createNode("Final Cut Projects", `${h}/Movies/Final Cut Projects`, 0, true, CAT.movies, [
      createNode("Product Launch Video", `${h}/Movies/Final Cut Projects/Product Launch Video`, 0, true, CAT.movies, [
        createNode("project.fcpbundle", `${h}/Movies/Final Cut Projects/Product Launch Video/project.fcpbundle`, 285 * MB, false, CAT.movies),
        createNode("exports", `${h}/Movies/Final Cut Projects/Product Launch Video/exports`, 0, true, CAT.movies, [
          createNode("launch-video-draft-1.mp4", `${h}/Movies/Final Cut Projects/Product Launch Video/exports/launch-video-draft-1.mp4`, 235 * MB, false, CAT.movies),
          createNode("launch-video-draft-2.mp4", `${h}/Movies/Final Cut Projects/Product Launch Video/exports/launch-video-draft-2.mp4`, 230 * MB, false, CAT.movies),
          createNode("launch-video-final.mp4", `${h}/Movies/Final Cut Projects/Product Launch Video/exports/launch-video-final.mp4`, 280 * MB, false, CAT.movies),
        ]),
      ]),
      createNode("YouTube Channel", `${h}/Movies/Final Cut Projects/YouTube Channel`, 0, true, CAT.movies, [
        createNode("ep01-getting-started.fcpbundle", `${h}/Movies/Final Cut Projects/YouTube Channel/ep01-getting-started.fcpbundle`, 355 * MB, false, CAT.movies),
        createNode("ep02-advanced-tips.fcpbundle", `${h}/Movies/Final Cut Projects/YouTube Channel/ep02-advanced-tips.fcpbundle`, 345 * MB, false, CAT.movies),
        createNode("ep03-deep-dive.fcpbundle", `${h}/Movies/Final Cut Projects/YouTube Channel/ep03-deep-dive.fcpbundle`, 420 * MB, false, CAT.movies),
        createNode("ep04-performance.fcpbundle", `${h}/Movies/Final Cut Projects/YouTube Channel/ep04-performance.fcpbundle`, 380 * MB, false, CAT.movies),
      ]),
    ]),
  ]);

  // ── Desktop (~15 GB) ─────────────────────────────────────────────
  const desktop = createNode("Desktop", `${h}/Desktop`, 0, true, CAT.desktop, [
    // Scattered screenshots
    createNode("Screenshot 2024-02-20 at 11.45.22.png", `${h}/Desktop/Screenshot 2024-02-20 at 11.45.22.png`, 5.2 * MB, false, CAT.desktop),
    createNode("Screenshot 2024-02-18 at 09.33.15.png", `${h}/Desktop/Screenshot 2024-02-18 at 09.33.15.png`, 4.8 * MB, false, CAT.desktop),
    createNode("Screenshot 2024-02-17 at 16.22.08.png", `${h}/Desktop/Screenshot 2024-02-17 at 16.22.08.png`, 3.9 * MB, false, CAT.desktop),
    createNode("Screenshot 2024-02-14 at 15.08.33.png", `${h}/Desktop/Screenshot 2024-02-14 at 15.08.33.png`, 4.5 * MB, false, CAT.desktop),
    createNode("Screenshot 2024-02-12 at 10.19.47.png", `${h}/Desktop/Screenshot 2024-02-12 at 10.19.47.png`, 3.6 * MB, false, CAT.desktop),
    createNode("Screenshot 2024-02-09 at 14.55.02.png", `${h}/Desktop/Screenshot 2024-02-09 at 14.55.02.png`, 5.1 * MB, false, CAT.desktop),
    createNode("Screenshot 2024-02-05 at 08.42.11.png", `${h}/Desktop/Screenshot 2024-02-05 at 08.42.11.png`, 4.2 * MB, false, CAT.desktop),
    createNode("Screenshot 2024-01-30 at 17.33.28.png", `${h}/Desktop/Screenshot 2024-01-30 at 17.33.28.png`, 3.8 * MB, false, CAT.desktop),
    createNode("Screenshot 2024-01-25 at 11.22.05.png", `${h}/Desktop/Screenshot 2024-01-25 at 11.22.05.png`, 4.9 * MB, false, CAT.desktop),
    createNode("Screenshot 2024-01-18 at 09.15.44.png", `${h}/Desktop/Screenshot 2024-01-18 at 09.15.44.png`, 3.4 * MB, false, CAT.desktop),
    // Loose files people accumulate
    createNode("quick-notes.txt", `${h}/Desktop/quick-notes.txt`, 2 * MB, false, CAT.desktop),
    createNode("TODO.md", `${h}/Desktop/TODO.md`, 1.5 * MB, false, CAT.desktop),
    createNode("api-response.json", `${h}/Desktop/api-response.json`, 15 * MB, false, CAT.desktop),
    createNode("debug-output.log", `${h}/Desktop/debug-output.log`, 28 * MB, false, CAT.desktop),
    createNode("design-mockup-v3.fig", `${h}/Desktop/design-mockup-v3.fig`, 280 * MB, false, CAT.desktop),
    createNode("presentation-draft.key", `${h}/Desktop/presentation-draft.key`, 350 * MB, false, CAT.desktop),
    createNode("scrape-prices.py", `${h}/Desktop/scrape-prices.py`, 4 * MB, false, CAT.desktop),
    createNode("benchmark-results.csv", `${h}/Desktop/benchmark-results.csv`, 18 * MB, false, CAT.desktop),
    createNode("env-vars-backup.txt", `${h}/Desktop/env-vars-backup.txt`, 3 * MB, false, CAT.desktop),
    createNode("meeting-whiteboard-photo.jpg", `${h}/Desktop/meeting-whiteboard-photo.jpg`, 8.5 * MB, false, CAT.desktop),
    createNode("team-photo-offsite.jpg", `${h}/Desktop/team-photo-offsite.jpg`, 6.2 * MB, false, CAT.desktop),
    createNode("invoice-january-2024.pdf", `${h}/Desktop/invoice-january-2024.pdf`, 2.5 * MB, false, CAT.desktop),
    createNode("Screen Recording 2024-02-18 at 16.45.12.mov", `${h}/Desktop/Screen Recording 2024-02-18 at 16.45.12.mov`, 485 * MB, false, CAT.desktop),
    createNode("Screen Recording 2024-02-10 at 11.22.05.mov", `${h}/Desktop/Screen Recording 2024-02-10 at 11.22.05.mov`, 362 * MB, false, CAT.desktop),
    createNode("Screen Recording 2024-01-28 at 14.05.33.mov", `${h}/Desktop/Screen Recording 2024-01-28 at 14.05.33.mov`, 520 * MB, false, CAT.desktop),
    createNode("zoom-recording-2024-02-14.mp4", `${h}/Desktop/zoom-recording-2024-02-14.mp4`, 245 * MB, false, CAT.desktop),
    createNode("zoom-recording-2024-01-30.mp4", `${h}/Desktop/zoom-recording-2024-01-30.mp4`, 180 * MB, false, CAT.desktop),
    createNode("flight-confirmation.pdf", `${h}/Desktop/flight-confirmation.pdf`, 3.2 * MB, false, CAT.desktop),
    createNode("apartment-lease-2024.pdf", `${h}/Desktop/apartment-lease-2024.pdf`, 8 * MB, false, CAT.desktop),
    createNode("recipe-sourdough.png", `${h}/Desktop/recipe-sourdough.png`, 4.5 * MB, false, CAT.desktop),
    createNode("shopping-list.txt", `${h}/Desktop/shopping-list.txt`, 0.5 * MB, false, CAT.desktop),
    createNode("wifi-passwords.txt", `${h}/Desktop/wifi-passwords.txt`, 0.3 * MB, false, CAT.desktop),
    createNode("this-is-fine.png", `${h}/Desktop/this-is-fine.png`, 3.2 * MB, false, CAT.desktop),
    createNode("surprised-pikachu.png", `${h}/Desktop/surprised-pikachu.png`, 2.8 * MB, false, CAT.desktop),
    createNode("passwords-DO-NOT-OPEN.txt", `${h}/Desktop/passwords-DO-NOT-OPEN.txt`, 0.4 * MB, false, CAT.desktop),
    createNode("wedding-speech-draft-7-final-USE-THIS-ONE.docx", `${h}/Desktop/wedding-speech-draft-7-final-USE-THIS-ONE.docx`, 1.5 * MB, false, CAT.desktop),
    createNode("taxes-ugh.xlsx", `${h}/Desktop/taxes-ugh.xlsx`, 4.2 * MB, false, CAT.desktop),
    // VM images — big space hogs people forget about
    createNode("VMs", `${h}/Desktop/VMs`, 0, true, CAT.desktop, [
      createNode("Ubuntu-22.04-dev.utm", `${h}/Desktop/VMs/Ubuntu-22.04-dev.utm`, 0, true, CAT.desktop, [
        createNode("Data", `${h}/Desktop/VMs/Ubuntu-22.04-dev.utm/Data`, 0, true, CAT.desktop, [
          createNode("disk-0.qcow2", `${h}/Desktop/VMs/Ubuntu-22.04-dev.utm/Data/disk-0.qcow2`, 5.8 * GB, false, CAT.desktop),
          createNode("efi_vars.fd", `${h}/Desktop/VMs/Ubuntu-22.04-dev.utm/Data/efi_vars.fd`, 128 * MB, false, CAT.desktop),
        ]),
      ]),
      createNode("Windows-11-ARM.utm", `${h}/Desktop/VMs/Windows-11-ARM.utm`, 0, true, CAT.desktop, [
        createNode("Data", `${h}/Desktop/VMs/Windows-11-ARM.utm/Data`, 0, true, CAT.desktop, [
          createNode("disk-0.qcow2", `${h}/Desktop/VMs/Windows-11-ARM.utm/Data/disk-0.qcow2`, 4.2 * GB, false, CAT.desktop),
          createNode("efi_vars.fd", `${h}/Desktop/VMs/Windows-11-ARM.utm/Data/efi_vars.fd`, 128 * MB, false, CAT.desktop),
        ]),
      ]),
    ]),
    // Work project folder
    createNode("Client Project - Acme Corp", `${h}/Desktop/Client Project - Acme Corp`, 0, true, CAT.desktop, [
      createNode("deliverables", `${h}/Desktop/Client Project - Acme Corp/deliverables`, 0, true, CAT.desktop, [
        createNode("final-mockups", `${h}/Desktop/Client Project - Acme Corp/deliverables/final-mockups`, 0, true, CAT.desktop, [
          createNode("homepage-v4-approved.fig", `${h}/Desktop/Client Project - Acme Corp/deliverables/final-mockups/homepage-v4-approved.fig`, 122 * MB, false, CAT.desktop),
          createNode("dashboard-redesign.fig", `${h}/Desktop/Client Project - Acme Corp/deliverables/final-mockups/dashboard-redesign.fig`, 98 * MB, false, CAT.desktop),
          createNode("mobile-app-screens.fig", `${h}/Desktop/Client Project - Acme Corp/deliverables/final-mockups/mobile-app-screens.fig`, 85 * MB, false, CAT.desktop),
        ]),
        createNode("presentation-to-stakeholders.pptx", `${h}/Desktop/Client Project - Acme Corp/deliverables/presentation-to-stakeholders.pptx`, 78 * MB, false, CAT.desktop),
        createNode("brand-guidelines-v2.pdf", `${h}/Desktop/Client Project - Acme Corp/deliverables/brand-guidelines-v2.pdf`, 52 * MB, false, CAT.desktop),
      ]),
      createNode("meeting-notes", `${h}/Desktop/Client Project - Acme Corp/meeting-notes`, 0, true, CAT.desktop, [
        createNode("kickoff-2024-01-08.md", `${h}/Desktop/Client Project - Acme Corp/meeting-notes/kickoff-2024-01-08.md`, 3 * MB, false, CAT.desktop),
        createNode("design-review-2024-01-22.md", `${h}/Desktop/Client Project - Acme Corp/meeting-notes/design-review-2024-01-22.md`, 4 * MB, false, CAT.desktop),
        createNode("sprint-planning-2024-02-05.md", `${h}/Desktop/Client Project - Acme Corp/meeting-notes/sprint-planning-2024-02-05.md`, 3.5 * MB, false, CAT.desktop),
        createNode("feedback-session-2024-02-12.md", `${h}/Desktop/Client Project - Acme Corp/meeting-notes/feedback-session-2024-02-12.md`, 4.5 * MB, false, CAT.desktop),
      ]),
      createNode("assets", `${h}/Desktop/Client Project - Acme Corp/assets`, 0, true, CAT.desktop, [
        createNode("logos", `${h}/Desktop/Client Project - Acme Corp/assets/logos`, 0, true, CAT.desktop, [
          createNode("acme-logo-dark.svg", `${h}/Desktop/Client Project - Acme Corp/assets/logos/acme-logo-dark.svg`, 2 * MB, false, CAT.desktop),
          createNode("acme-logo-light.svg", `${h}/Desktop/Client Project - Acme Corp/assets/logos/acme-logo-light.svg`, 2 * MB, false, CAT.desktop),
          createNode("acme-logo-icon.png", `${h}/Desktop/Client Project - Acme Corp/assets/logos/acme-logo-icon.png`, 4 * MB, false, CAT.desktop),
          createNode("acme-wordmark.svg", `${h}/Desktop/Client Project - Acme Corp/assets/logos/acme-wordmark.svg`, 1.5 * MB, false, CAT.desktop),
          createNode("old-logo-archive.zip", `${h}/Desktop/Client Project - Acme Corp/assets/logos/old-logo-archive.zip`, 8 * MB, false, CAT.desktop),
        ]),
        createNode("stock-photos", `${h}/Desktop/Client Project - Acme Corp/assets/stock-photos`, 0, true, CAT.desktop, [
          createNode("hero-office-team.jpg", `${h}/Desktop/Client Project - Acme Corp/assets/stock-photos/hero-office-team.jpg`, 8 * MB, false, CAT.desktop),
          createNode("about-us-header.jpg", `${h}/Desktop/Client Project - Acme Corp/assets/stock-photos/about-us-header.jpg`, 6 * MB, false, CAT.desktop),
          createNode("product-demo-bg.jpg", `${h}/Desktop/Client Project - Acme Corp/assets/stock-photos/product-demo-bg.jpg`, 7 * MB, false, CAT.desktop),
          createNode("testimonial-bg.jpg", `${h}/Desktop/Client Project - Acme Corp/assets/stock-photos/testimonial-bg.jpg`, 5.5 * MB, false, CAT.desktop),
          createNode("careers-page-hero.jpg", `${h}/Desktop/Client Project - Acme Corp/assets/stock-photos/careers-page-hero.jpg`, 8.5 * MB, false, CAT.desktop),
        ]),
        createNode("fonts", `${h}/Desktop/Client Project - Acme Corp/assets/fonts`, 0, true, CAT.desktop, [
          createNode("Inter-Regular.woff2", `${h}/Desktop/Client Project - Acme Corp/assets/fonts/Inter-Regular.woff2`, 3 * MB, false, CAT.desktop),
          createNode("Inter-Bold.woff2", `${h}/Desktop/Client Project - Acme Corp/assets/fonts/Inter-Bold.woff2`, 3 * MB, false, CAT.desktop),
          createNode("Inter-Medium.woff2", `${h}/Desktop/Client Project - Acme Corp/assets/fonts/Inter-Medium.woff2`, 3 * MB, false, CAT.desktop),
          createNode("JetBrainsMono-Regular.woff2", `${h}/Desktop/Client Project - Acme Corp/assets/fonts/JetBrainsMono-Regular.woff2`, 3 * MB, false, CAT.desktop),
        ]),
      ]),
      createNode("contracts", `${h}/Desktop/Client Project - Acme Corp/contracts`, 0, true, CAT.desktop, [
        createNode("SOW-acme-redesign-2024.pdf", `${h}/Desktop/Client Project - Acme Corp/contracts/SOW-acme-redesign-2024.pdf`, 5 * MB, false, CAT.desktop),
        createNode("MSA-signed.pdf", `${h}/Desktop/Client Project - Acme Corp/contracts/MSA-signed.pdf`, 4 * MB, false, CAT.desktop),
        createNode("NDA-mutual.pdf", `${h}/Desktop/Client Project - Acme Corp/contracts/NDA-mutual.pdf`, 3 * MB, false, CAT.desktop),
        createNode("change-order-001.pdf", `${h}/Desktop/Client Project - Acme Corp/contracts/change-order-001.pdf`, 3 * MB, false, CAT.desktop),
      ]),
      createNode("video-assets", `${h}/Desktop/Client Project - Acme Corp/video-assets`, 0, true, CAT.desktop, [
        createNode("product-demo-raw.mov", `${h}/Desktop/Client Project - Acme Corp/video-assets/product-demo-raw.mov`, 1.2 * GB, false, CAT.desktop),
        createNode("product-demo-final.mp4", `${h}/Desktop/Client Project - Acme Corp/video-assets/product-demo-final.mp4`, 380 * MB, false, CAT.desktop),
        createNode("testimonial-customer-a.mov", `${h}/Desktop/Client Project - Acme Corp/video-assets/testimonial-customer-a.mov`, 650 * MB, false, CAT.desktop),
        createNode("testimonial-customer-b.mov", `${h}/Desktop/Client Project - Acme Corp/video-assets/testimonial-customer-b.mov`, 580 * MB, false, CAT.desktop),
      ]),
    ]),
    // Untitled folders people create and forget
    createNode("Untitled Folder", `${h}/Desktop/Untitled Folder`, 0, true, CAT.desktop, [
      createNode("test-data.json", `${h}/Desktop/Untitled Folder/test-data.json`, 45 * MB, false, CAT.desktop),
      createNode("export.csv", `${h}/Desktop/Untitled Folder/export.csv`, 38 * MB, false, CAT.desktop),
      createNode("notes-from-call.md", `${h}/Desktop/Untitled Folder/notes-from-call.md`, 12 * MB, false, CAT.desktop),
      createNode("diagram-draft.svg", `${h}/Desktop/Untitled Folder/diagram-draft.svg`, 25 * MB, false, CAT.desktop),
    ]),
    createNode("Untitled Folder 2", `${h}/Desktop/Untitled Folder 2`, 0, true, CAT.desktop, [
      createNode("image.png", `${h}/Desktop/Untitled Folder 2/image.png`, 8 * MB, false, CAT.desktop),
      createNode("image (1).png", `${h}/Desktop/Untitled Folder 2/image (1).png`, 7.5 * MB, false, CAT.desktop),
      createNode("image (2).png", `${h}/Desktop/Untitled Folder 2/image (2).png`, 9 * MB, false, CAT.desktop),
      createNode("Untitled.txt", `${h}/Desktop/Untitled Folder 2/Untitled.txt`, 0.5 * MB, false, CAT.desktop),
      createNode("New folder", `${h}/Desktop/Untitled Folder 2/New folder`, 0, true, CAT.desktop, [
        createNode("copy of report.docx", `${h}/Desktop/Untitled Folder 2/New folder/copy of report.docx`, 5 * MB, false, CAT.desktop),
        createNode("old-version.docx", `${h}/Desktop/Untitled Folder 2/New folder/old-version.docx`, 5 * MB, false, CAT.desktop),
      ]),
    ]),
    createNode("Archive", `${h}/Desktop/Archive`, 0, true, CAT.desktop, [
      createNode("old-resume-2023.pdf", `${h}/Desktop/Archive/old-resume-2023.pdf`, 12 * MB, false, CAT.desktop),
      createNode("tax-prep-notes.docx", `${h}/Desktop/Archive/tax-prep-notes.docx`, 18 * MB, false, CAT.desktop),
      createNode("interview-prep.md", `${h}/Desktop/Archive/interview-prep.md`, 8 * MB, false, CAT.desktop),
      createNode("client-feedback-jan.pdf", `${h}/Desktop/Archive/client-feedback-jan.pdf`, 22 * MB, false, CAT.desktop),
      createNode("wireframes-v1.fig", `${h}/Desktop/Archive/wireframes-v1.fig`, 180 * MB, false, CAT.desktop),
      createNode("database-schema-draft.sql", `${h}/Desktop/Archive/database-schema-draft.sql`, 5 * MB, false, CAT.desktop),
      createNode("color-palette.png", `${h}/Desktop/Archive/color-palette.png`, 8 * MB, false, CAT.desktop),
      createNode("logo-variations.zip", `${h}/Desktop/Archive/logo-variations.zip`, 127 * MB, false, CAT.desktop),
    ]),
    // Hackathon project
    createNode("hackathon-2024", `${h}/Desktop/hackathon-2024`, 0, true, CAT.desktop, [
      createNode("src", `${h}/Desktop/hackathon-2024/src`, 0, true, CAT.desktop, [
        createNode("main.py", `${h}/Desktop/hackathon-2024/src/main.py`, 3 * MB, false, CAT.desktop),
        createNode("model.py", `${h}/Desktop/hackathon-2024/src/model.py`, 4 * MB, false, CAT.desktop),
        createNode("utils.py", `${h}/Desktop/hackathon-2024/src/utils.py`, 2 * MB, false, CAT.desktop),
        createNode("api.py", `${h}/Desktop/hackathon-2024/src/api.py`, 3 * MB, false, CAT.desktop),
        createNode("config.yaml", `${h}/Desktop/hackathon-2024/src/config.yaml`, 1 * MB, false, CAT.desktop),
        createNode("requirements.txt", `${h}/Desktop/hackathon-2024/src/requirements.txt`, 0.5 * MB, false, CAT.desktop),
        createNode("templates", `${h}/Desktop/hackathon-2024/src/templates`, 0, true, CAT.desktop, [
          createNode("index.html", `${h}/Desktop/hackathon-2024/src/templates/index.html`, 2 * MB, false, CAT.desktop),
          createNode("dashboard.html", `${h}/Desktop/hackathon-2024/src/templates/dashboard.html`, 3 * MB, false, CAT.desktop),
          createNode("static", `${h}/Desktop/hackathon-2024/src/templates/static`, 0, true, CAT.desktop, [
            createNode("styles.css", `${h}/Desktop/hackathon-2024/src/templates/static/styles.css`, 1.5 * MB, false, CAT.desktop),
            createNode("app.js", `${h}/Desktop/hackathon-2024/src/templates/static/app.js`, 2 * MB, false, CAT.desktop),
            createNode("chart.min.js", `${h}/Desktop/hackathon-2024/src/templates/static/chart.min.js`, 3 * MB, false, CAT.desktop),
          ]),
        ]),
      ]),
      createNode("data", `${h}/Desktop/hackathon-2024/data`, 0, true, CAT.desktop, [
        createNode("training-data.csv", `${h}/Desktop/hackathon-2024/data/training-data.csv`, 22 * MB, false, CAT.desktop),
        createNode("test-data.csv", `${h}/Desktop/hackathon-2024/data/test-data.csv`, 12 * MB, false, CAT.desktop),
        createNode("cleaned-output.json", `${h}/Desktop/hackathon-2024/data/cleaned-output.json`, 6 * MB, false, CAT.desktop),
      ]),
      createNode("pitch-deck.pptx", `${h}/Desktop/hackathon-2024/pitch-deck.pptx`, 18 * MB, false, CAT.desktop),
      createNode("README.md", `${h}/Desktop/hackathon-2024/README.md`, 2 * MB, false, CAT.desktop),
      createNode("demo-video.mp4", `${h}/Desktop/hackathon-2024/demo-video.mp4`, 10 * MB, false, CAT.desktop),
    ]),
    createNode("temp-exports", `${h}/Desktop/temp-exports`, 0, true, CAT.desktop, [
      createNode("data-export-feb.csv", `${h}/Desktop/temp-exports/data-export-feb.csv`, 65 * MB, false, CAT.desktop),
      createNode("analytics-dashboard.pdf", `${h}/Desktop/temp-exports/analytics-dashboard.pdf`, 35 * MB, false, CAT.desktop),
      createNode("user-research-notes.docx", `${h}/Desktop/temp-exports/user-research-notes.docx`, 25 * MB, false, CAT.desktop),
      createNode("competitor-analysis.xlsx", `${h}/Desktop/temp-exports/competitor-analysis.xlsx`, 30 * MB, false, CAT.desktop),
      createNode("quarterly-report-draft.pptx", `${h}/Desktop/temp-exports/quarterly-report-draft.pptx`, 42 * MB, false, CAT.desktop),
      createNode("customer-feedback-survey-results.xlsx", `${h}/Desktop/temp-exports/customer-feedback-survey-results.xlsx`, 23 * MB, false, CAT.desktop),
    ]),
  ]);

  // ── Music (~12 GB) ───────────────────────────────────────────────
  const music = createNode("Music", `${h}/Music`, 0, true, CAT.music, [
    createNode("Music", `${h}/Music/Music`, 0, true, CAT.music, [
      createNode("Media.localized", `${h}/Music/Music/Media.localized`, 650 * MB, true, CAT.music, [
        createNode("Music", `${h}/Music/Music/Media.localized/Music`, 650 * MB, true, CAT.music, [
          createNode("Radiohead", `${h}/Music/Music/Media.localized/Music/Radiohead`, 220 * MB, true, CAT.music, [
            createNode("OK Computer", `${h}/Music/Music/Media.localized/Music/Radiohead/OK Computer`, 130 * MB, true, CAT.music, [
              createNode("01 Airbag.m4a", `${h}/Music/Music/Media.localized/Music/Radiohead/OK Computer/01 Airbag.m4a`, 12 * MB, false, CAT.music),
              createNode("02 Paranoid Android.m4a", `${h}/Music/Music/Media.localized/Music/Radiohead/OK Computer/02 Paranoid Android.m4a`, 16 * MB, false, CAT.music),
              createNode("03 Subterranean Homesick Alien.m4a", `${h}/Music/Music/Media.localized/Music/Radiohead/OK Computer/03 Subterranean Homesick Alien.m4a`, 12 * MB, false, CAT.music),
              createNode("04 Exit Music (For a Film).m4a", `${h}/Music/Music/Media.localized/Music/Radiohead/OK Computer/04 Exit Music (For a Film).m4a`, 11 * MB, false, CAT.music),
              createNode("05 Let Down.m4a", `${h}/Music/Music/Media.localized/Music/Radiohead/OK Computer/05 Let Down.m4a`, 13 * MB, false, CAT.music),
              createNode("06 Karma Police.m4a", `${h}/Music/Music/Media.localized/Music/Radiohead/OK Computer/06 Karma Police.m4a`, 11 * MB, false, CAT.music),
              createNode("07 Fitter Happier.m4a", `${h}/Music/Music/Media.localized/Music/Radiohead/OK Computer/07 Fitter Happier.m4a`, 5 * MB, false, CAT.music),
              createNode("08 Electioneering.m4a", `${h}/Music/Music/Media.localized/Music/Radiohead/OK Computer/08 Electioneering.m4a`, 10 * MB, false, CAT.music),
              createNode("09 Climbing Up the Walls.m4a", `${h}/Music/Music/Media.localized/Music/Radiohead/OK Computer/09 Climbing Up the Walls.m4a`, 12 * MB, false, CAT.music),
              createNode("10 No Surprises.m4a", `${h}/Music/Music/Media.localized/Music/Radiohead/OK Computer/10 No Surprises.m4a`, 10 * MB, false, CAT.music),
              createNode("11 Lucky.m4a", `${h}/Music/Music/Media.localized/Music/Radiohead/OK Computer/11 Lucky.m4a`, 11 * MB, false, CAT.music),
              createNode("12 The Tourist.m4a", `${h}/Music/Music/Media.localized/Music/Radiohead/OK Computer/12 The Tourist.m4a`, 7 * MB, false, CAT.music),
            ]),
            createNode("In Rainbows", `${h}/Music/Music/Media.localized/Music/Radiohead/In Rainbows`, 90 * MB, true, CAT.music, [
              createNode("01 15 Step.m4a", `${h}/Music/Music/Media.localized/Music/Radiohead/In Rainbows/01 15 Step.m4a`, 10 * MB, false, CAT.music),
              createNode("02 Bodysnatchers.m4a", `${h}/Music/Music/Media.localized/Music/Radiohead/In Rainbows/02 Bodysnatchers.m4a`, 11 * MB, false, CAT.music),
              createNode("03 Nude.m4a", `${h}/Music/Music/Media.localized/Music/Radiohead/In Rainbows/03 Nude.m4a`, 12 * MB, false, CAT.music),
              createNode("04 Weird Fishes_Arpeggi.m4a", `${h}/Music/Music/Media.localized/Music/Radiohead/In Rainbows/04 Weird Fishes_Arpeggi.m4a`, 13 * MB, false, CAT.music),
              createNode("05 All I Need.m4a", `${h}/Music/Music/Media.localized/Music/Radiohead/In Rainbows/05 All I Need.m4a`, 10 * MB, false, CAT.music),
              createNode("06 Faust Arp.m4a", `${h}/Music/Music/Media.localized/Music/Radiohead/In Rainbows/06 Faust Arp.m4a`, 6 * MB, false, CAT.music),
              createNode("07 Reckoner.m4a", `${h}/Music/Music/Media.localized/Music/Radiohead/In Rainbows/07 Reckoner.m4a`, 12 * MB, false, CAT.music),
              createNode("08 House of Cards.m4a", `${h}/Music/Music/Media.localized/Music/Radiohead/In Rainbows/08 House of Cards.m4a`, 8 * MB, false, CAT.music),
              createNode("09 Jigsaw Falling into Place.m4a", `${h}/Music/Music/Media.localized/Music/Radiohead/In Rainbows/09 Jigsaw Falling into Place.m4a`, 11 * MB, false, CAT.music),
              createNode("10 Videotape.m4a", `${h}/Music/Music/Media.localized/Music/Radiohead/In Rainbows/10 Videotape.m4a`, 7 * MB, false, CAT.music),
            ]),
          ]),
          createNode("Daft Punk", `${h}/Music/Music/Media.localized/Music/Daft Punk`, 130 * MB, true, CAT.music, [
            createNode("Random Access Memories", `${h}/Music/Music/Media.localized/Music/Daft Punk/Random Access Memories`, 130 * MB, true, CAT.music, [
              createNode("01 Give Life Back to Music.m4a", `${h}/Music/Music/Media.localized/Music/Daft Punk/Random Access Memories/01 Give Life Back to Music.m4a`, 12 * MB, false, CAT.music),
              createNode("02 The Game of Love.m4a", `${h}/Music/Music/Media.localized/Music/Daft Punk/Random Access Memories/02 The Game of Love.m4a`, 10 * MB, false, CAT.music),
              createNode("03 Giorgio by Moroder.m4a", `${h}/Music/Music/Media.localized/Music/Daft Punk/Random Access Memories/03 Giorgio by Moroder.m4a`, 22 * MB, false, CAT.music),
              createNode("04 Within.m4a", `${h}/Music/Music/Media.localized/Music/Daft Punk/Random Access Memories/04 Within.m4a`, 9 * MB, false, CAT.music),
              createNode("05 Instant Crush.m4a", `${h}/Music/Music/Media.localized/Music/Daft Punk/Random Access Memories/05 Instant Crush.m4a`, 13 * MB, false, CAT.music),
              createNode("06 Lose Yourself to Dance.m4a", `${h}/Music/Music/Media.localized/Music/Daft Punk/Random Access Memories/06 Lose Yourself to Dance.m4a`, 14 * MB, false, CAT.music),
              createNode("07 Touch.m4a", `${h}/Music/Music/Media.localized/Music/Daft Punk/Random Access Memories/07 Touch.m4a`, 20 * MB, false, CAT.music),
              createNode("08 Get Lucky.m4a", `${h}/Music/Music/Media.localized/Music/Daft Punk/Random Access Memories/08 Get Lucky.m4a`, 15 * MB, false, CAT.music),
              createNode("09 Beyond.m4a", `${h}/Music/Music/Media.localized/Music/Daft Punk/Random Access Memories/09 Beyond.m4a`, 12 * MB, false, CAT.music),
              createNode("10 Doin' It Right.m4a", `${h}/Music/Music/Media.localized/Music/Daft Punk/Random Access Memories/10 Doin' It Right.m4a`, 3 * MB, false, CAT.music),
            ]),
          ]),
          createNode("Tycho", `${h}/Music/Music/Media.localized/Music/Tycho`, 90 * MB, true, CAT.music, [
            createNode("Dive", `${h}/Music/Music/Media.localized/Music/Tycho/Dive`, 50 * MB, true, CAT.music, [
              createNode("01 A Walk.m4a", `${h}/Music/Music/Media.localized/Music/Tycho/Dive/01 A Walk.m4a`, 12 * MB, false, CAT.music),
              createNode("02 Hours.m4a", `${h}/Music/Music/Media.localized/Music/Tycho/Dive/02 Hours.m4a`, 10 * MB, false, CAT.music),
              createNode("03 Dive.m4a", `${h}/Music/Music/Media.localized/Music/Tycho/Dive/03 Dive.m4a`, 11 * MB, false, CAT.music),
              createNode("04 Coastal Brake.m4a", `${h}/Music/Music/Media.localized/Music/Tycho/Dive/04 Coastal Brake.m4a`, 10 * MB, false, CAT.music),
              createNode("05 Ascension.m4a", `${h}/Music/Music/Media.localized/Music/Tycho/Dive/05 Ascension.m4a`, 7 * MB, false, CAT.music),
            ]),
            createNode("Awake", `${h}/Music/Music/Media.localized/Music/Tycho/Awake`, 40 * MB, true, CAT.music, [
              createNode("01 Awake.m4a", `${h}/Music/Music/Media.localized/Music/Tycho/Awake/01 Awake.m4a`, 8 * MB, false, CAT.music),
              createNode("02 Montana.m4a", `${h}/Music/Music/Media.localized/Music/Tycho/Awake/02 Montana.m4a`, 7 * MB, false, CAT.music),
              createNode("03 L.m4a", `${h}/Music/Music/Media.localized/Music/Tycho/Awake/03 L.m4a`, 9 * MB, false, CAT.music),
              createNode("04 Dye.m4a", `${h}/Music/Music/Media.localized/Music/Tycho/Awake/04 Dye.m4a`, 10 * MB, false, CAT.music),
              createNode("05 See.m4a", `${h}/Music/Music/Media.localized/Music/Tycho/Awake/05 See.m4a`, 6 * MB, false, CAT.music),
            ]),
          ]),
          createNode("Khruangbin", `${h}/Music/Music/Media.localized/Music/Khruangbin`, 70 * MB, true, CAT.music, [
            createNode("Con Todo El Mundo", `${h}/Music/Music/Media.localized/Music/Khruangbin/Con Todo El Mundo`, 70 * MB, true, CAT.music, [
              createNode("01 Como Me Quieres.m4a", `${h}/Music/Music/Media.localized/Music/Khruangbin/Con Todo El Mundo/01 Como Me Quieres.m4a`, 10 * MB, false, CAT.music),
              createNode("02 Maria Tambien.m4a", `${h}/Music/Music/Media.localized/Music/Khruangbin/Con Todo El Mundo/02 Maria Tambien.m4a`, 9 * MB, false, CAT.music),
              createNode("03 Evan Finds the Third Room.m4a", `${h}/Music/Music/Media.localized/Music/Khruangbin/Con Todo El Mundo/03 Evan Finds the Third Room.m4a`, 8 * MB, false, CAT.music),
              createNode("04 Friday Morning.m4a", `${h}/Music/Music/Media.localized/Music/Khruangbin/Con Todo El Mundo/04 Friday Morning.m4a`, 9 * MB, false, CAT.music),
              createNode("05 Cómo Te Quiero.m4a", `${h}/Music/Music/Media.localized/Music/Khruangbin/Con Todo El Mundo/05 Cómo Te Quiero.m4a`, 8 * MB, false, CAT.music),
              createNode("06 Lady and Man.m4a", `${h}/Music/Music/Media.localized/Music/Khruangbin/Con Todo El Mundo/06 Lady and Man.m4a`, 9 * MB, false, CAT.music),
              createNode("07 August Twelve.m4a", `${h}/Music/Music/Media.localized/Music/Khruangbin/Con Todo El Mundo/07 August Twelve.m4a`, 8 * MB, false, CAT.music),
              createNode("08 Shades of Man.m4a", `${h}/Music/Music/Media.localized/Music/Khruangbin/Con Todo El Mundo/08 Shades of Man.m4a`, 9 * MB, false, CAT.music),
            ]),
          ]),
          createNode("Tame Impala", `${h}/Music/Music/Media.localized/Music/Tame Impala`, 70 * MB, true, CAT.music, [
            createNode("Currents", `${h}/Music/Music/Media.localized/Music/Tame Impala/Currents`, 70 * MB, true, CAT.music, [
              createNode("01 Let It Happen.m4a", `${h}/Music/Music/Media.localized/Music/Tame Impala/Currents/01 Let It Happen.m4a`, 14 * MB, false, CAT.music),
              createNode("02 Nangs.m4a", `${h}/Music/Music/Media.localized/Music/Tame Impala/Currents/02 Nangs.m4a`, 5 * MB, false, CAT.music),
              createNode("03 The Moment.m4a", `${h}/Music/Music/Media.localized/Music/Tame Impala/Currents/03 The Moment.m4a`, 10 * MB, false, CAT.music),
              createNode("04 Yes I'm Changing.m4a", `${h}/Music/Music/Media.localized/Music/Tame Impala/Currents/04 Yes I'm Changing.m4a`, 9 * MB, false, CAT.music),
              createNode("05 Eventually.m4a", `${h}/Music/Music/Media.localized/Music/Tame Impala/Currents/05 Eventually.m4a`, 12 * MB, false, CAT.music),
              createNode("06 Gossip.m4a", `${h}/Music/Music/Media.localized/Music/Tame Impala/Currents/06 Gossip.m4a`, 3 * MB, false, CAT.music),
              createNode("07 The Less I Know the Better.m4a", `${h}/Music/Music/Media.localized/Music/Tame Impala/Currents/07 The Less I Know the Better.m4a`, 9 * MB, false, CAT.music),
              createNode("08 Past Life.m4a", `${h}/Music/Music/Media.localized/Music/Tame Impala/Currents/08 Past Life.m4a`, 8 * MB, false, CAT.music),
            ]),
          ]),
          createNode("Rick Astley - Never Gonna Give You Up.m4a", `${h}/Music/Music/Media.localized/Music/Rick Astley - Never Gonna Give You Up.m4a`, 10 * MB, false, CAT.music),
          createNode("Darude - Sandstorm.m4a", `${h}/Music/Music/Media.localized/Music/Darude - Sandstorm.m4a`, 9 * MB, false, CAT.music),
          createNode("Fleetwood Mac", `${h}/Music/Music/Media.localized/Music/Fleetwood Mac`, 70 * MB, true, CAT.music, [
            createNode("Rumours", `${h}/Music/Music/Media.localized/Music/Fleetwood Mac/Rumours`, 70 * MB, true, CAT.music, [
              createNode("01 Second Hand News.m4a", `${h}/Music/Music/Media.localized/Music/Fleetwood Mac/Rumours/01 Second Hand News.m4a`, 7 * MB, false, CAT.music),
              createNode("02 Dreams.m4a", `${h}/Music/Music/Media.localized/Music/Fleetwood Mac/Rumours/02 Dreams.m4a`, 10 * MB, false, CAT.music),
              createNode("03 Never Going Back Again.m4a", `${h}/Music/Music/Media.localized/Music/Fleetwood Mac/Rumours/03 Never Going Back Again.m4a`, 5 * MB, false, CAT.music),
              createNode("04 Don't Stop.m4a", `${h}/Music/Music/Media.localized/Music/Fleetwood Mac/Rumours/04 Don't Stop.m4a`, 8 * MB, false, CAT.music),
              createNode("05 Go Your Own Way.m4a", `${h}/Music/Music/Media.localized/Music/Fleetwood Mac/Rumours/05 Go Your Own Way.m4a`, 9 * MB, false, CAT.music),
              createNode("06 Songbird.m4a", `${h}/Music/Music/Media.localized/Music/Fleetwood Mac/Rumours/06 Songbird.m4a`, 7 * MB, false, CAT.music),
              createNode("07 The Chain.m4a", `${h}/Music/Music/Media.localized/Music/Fleetwood Mac/Rumours/07 The Chain.m4a`, 11 * MB, false, CAT.music),
              createNode("08 You Make Loving Fun.m4a", `${h}/Music/Music/Media.localized/Music/Fleetwood Mac/Rumours/08 You Make Loving Fun.m4a`, 8 * MB, false, CAT.music),
              createNode("09 Oh Daddy.m4a", `${h}/Music/Music/Media.localized/Music/Fleetwood Mac/Rumours/09 Oh Daddy.m4a`, 5 * MB, false, CAT.music),
            ]),
          ]),
        ]),
      ]),
    ]),
    createNode("GarageBand", `${h}/Music/GarageBand`, 0, true, CAT.music, [
      createNode("podcast-episode-01.band", `${h}/Music/GarageBand/podcast-episode-01.band`, 155 * MB, false, CAT.music),
      createNode("podcast-episode-02.band", `${h}/Music/GarageBand/podcast-episode-02.band`, 148 * MB, false, CAT.music),
      createNode("podcast-episode-03.band", `${h}/Music/GarageBand/podcast-episode-03.band`, 152 * MB, false, CAT.music),
      createNode("podcast-episode-04.band", `${h}/Music/GarageBand/podcast-episode-04.band`, 135 * MB, false, CAT.music),
      createNode("podcast-episode-05.band", `${h}/Music/GarageBand/podcast-episode-05.band`, 162 * MB, false, CAT.music),
      createNode("jingle-project.band", `${h}/Music/GarageBand/jingle-project.band`, 80 * MB, false, CAT.music),
      createNode("ambient-loop-experiment.band", `${h}/Music/GarageBand/ambient-loop-experiment.band`, 65 * MB, false, CAT.music),
      createNode("voice-memo-song-idea.band", `${h}/Music/GarageBand/voice-memo-song-idea.band`, 48 * MB, false, CAT.music),
      createNode("guitar-practice-jan.band", `${h}/Music/GarageBand/guitar-practice-jan.band`, 72 * MB, false, CAT.music),
      createNode("band-rehearsal-2024-01.band", `${h}/Music/GarageBand/band-rehearsal-2024-01.band`, 220 * MB, false, CAT.music),
      createNode("cover-song-attempt.band", `${h}/Music/GarageBand/cover-song-attempt.band`, 95 * MB, false, CAT.music),
    ]),
    // Sample libraries — these are the real space hogs
    createNode("Native Instruments", `${h}/Music/Native Instruments`, 0, true, CAT.music, [
      createNode("Kontakt", `${h}/Music/Native Instruments/Kontakt`, 0, true, CAT.music, [
        createNode("Factory Library", `${h}/Music/Native Instruments/Kontakt/Factory Library`, 0, true, CAT.music, [
          createNode("Samples", `${h}/Music/Native Instruments/Kontakt/Factory Library/Samples`, 0, true, CAT.music, [
            ...filesBatch(`${h}/Music/Native Instruments/Kontakt/Factory Library/Samples`, "sample_", "wav", 50, 2.8 * GB, CAT.music),
          ]),
          createNode("Instruments", `${h}/Music/Native Instruments/Kontakt/Factory Library/Instruments`, 0, true, CAT.music, [
            ...filesBatch(`${h}/Music/Native Instruments/Kontakt/Factory Library/Instruments`, "instrument_", "nki", 30, 450 * MB, CAT.music),
          ]),
        ]),
        createNode("Abbey Road Drummer", `${h}/Music/Native Instruments/Kontakt/Abbey Road Drummer`, 0, true, CAT.music, [
          ...filesBatch(`${h}/Music/Native Instruments/Kontakt/Abbey Road Drummer`, "drum_", "wav", 40, 1.5 * GB, CAT.music),
        ]),
      ]),
      createNode("Massive X", `${h}/Music/Native Instruments/Massive X`, 0, true, CAT.music, [
        createNode("Presets", `${h}/Music/Native Instruments/Massive X/Presets`, 0, true, CAT.music, [
          ...filesBatch(`${h}/Music/Native Instruments/Massive X/Presets`, "preset_", "nmsv", 25, 380 * MB, CAT.music),
        ]),
        createNode("Wavetables", `${h}/Music/Native Instruments/Massive X/Wavetables`, 0, true, CAT.music, [
          ...filesBatch(`${h}/Music/Native Instruments/Massive X/Wavetables`, "wavetable_", "wav", 20, 220 * MB, CAT.music),
        ]),
      ]),
    ]),
    createNode("Splice", `${h}/Music/Splice`, 0, true, CAT.music, [
      createNode("Samples", `${h}/Music/Splice/Samples`, 0, true, CAT.music, [
        createNode("KSHMR Vol 3", `${h}/Music/Splice/Samples/KSHMR Vol 3`, 0, true, CAT.music, [
          createNode("Drums", `${h}/Music/Splice/Samples/KSHMR Vol 3/Drums`, 0, true, CAT.music, [
            ...filesBatch(`${h}/Music/Splice/Samples/KSHMR Vol 3/Drums`, "kick_", "wav", 15, 120 * MB, CAT.music),
            ...filesBatch(`${h}/Music/Splice/Samples/KSHMR Vol 3/Drums`, "snare_", "wav", 15, 95 * MB, CAT.music),
            ...filesBatch(`${h}/Music/Splice/Samples/KSHMR Vol 3/Drums`, "hihat_", "wav", 12, 65 * MB, CAT.music),
          ]),
          createNode("Loops", `${h}/Music/Splice/Samples/KSHMR Vol 3/Loops`, 0, true, CAT.music, [
            ...filesBatch(`${h}/Music/Splice/Samples/KSHMR Vol 3/Loops`, "loop_", "wav", 20, 280 * MB, CAT.music),
          ]),
          createNode("One Shots", `${h}/Music/Splice/Samples/KSHMR Vol 3/One Shots`, 0, true, CAT.music, [
            ...filesBatch(`${h}/Music/Splice/Samples/KSHMR Vol 3/One Shots`, "oneshot_", "wav", 25, 180 * MB, CAT.music),
          ]),
        ]),
        createNode("Vital Vocals", `${h}/Music/Splice/Samples/Vital Vocals`, 0, true, CAT.music, [
          ...filesBatch(`${h}/Music/Splice/Samples/Vital Vocals`, "vocal_", "wav", 30, 450 * MB, CAT.music),
        ]),
        createNode("Lo-Fi Dreams", `${h}/Music/Splice/Samples/Lo-Fi Dreams`, 0, true, CAT.music, [
          ...filesBatch(`${h}/Music/Splice/Samples/Lo-Fi Dreams`, "lofi_", "wav", 25, 320 * MB, CAT.music),
        ]),
      ]),
    ]),
    createNode("Audio Hijack", `${h}/Music/Audio Hijack`, 0, true, CAT.music, [
      createNode("Recordings", `${h}/Music/Audio Hijack/Recordings`, 0, true, CAT.music, [
        createNode("system-audio-2024-02-15.wav", `${h}/Music/Audio Hijack/Recordings/system-audio-2024-02-15.wav`, 180 * MB, false, CAT.music),
        createNode("podcast-guest-interview.wav", `${h}/Music/Audio Hijack/Recordings/podcast-guest-interview.wav`, 220 * MB, false, CAT.music),
        createNode("webinar-recording-jan.wav", `${h}/Music/Audio Hijack/Recordings/webinar-recording-jan.wav`, 200 * MB, false, CAT.music),
        createNode("conference-stream-capture.wav", `${h}/Music/Audio Hijack/Recordings/conference-stream-capture.wav`, 350 * MB, false, CAT.music),
        createNode("music-stream-capture-2024-01.wav", `${h}/Music/Audio Hijack/Recordings/music-stream-capture-2024-01.wav`, 280 * MB, false, CAT.music),
      ]),
    ]),
    createNode("Logic Pro", `${h}/Music/Logic Pro`, 0, true, CAT.music, [
      createNode("Projects", `${h}/Music/Logic Pro/Projects`, 0, true, CAT.music, [
        createNode("beat-sketch-01.logicx", `${h}/Music/Logic Pro/Projects/beat-sketch-01.logicx`, 315 * MB, false, CAT.music),
        createNode("remix-experiment.logicx", `${h}/Music/Logic Pro/Projects/remix-experiment.logicx`, 280 * MB, false, CAT.music),
        createNode("demo-track-vocals.logicx", `${h}/Music/Logic Pro/Projects/demo-track-vocals.logicx`, 420 * MB, false, CAT.music),
        createNode("live-session-recording.logicx", `${h}/Music/Logic Pro/Projects/live-session-recording.logicx`, 680 * MB, false, CAT.music),
        createNode("podcast-master-template.logicx", `${h}/Music/Logic Pro/Projects/podcast-master-template.logicx`, 190 * MB, false, CAT.music),
      ]),
      createNode("Sound Library", `${h}/Music/Logic Pro/Sound Library`, 0, true, CAT.music, [
        createNode("Apple Loops", `${h}/Music/Logic Pro/Sound Library/Apple Loops`, 0, true, CAT.music, [
          ...filesBatch(`${h}/Music/Logic Pro/Sound Library/Apple Loops`, "loop_", "caf", 40, 1.2 * GB, CAT.music),
        ]),
        createNode("Sampler Instruments", `${h}/Music/Logic Pro/Sound Library/Sampler Instruments`, 0, true, CAT.music, [
          ...filesBatch(`${h}/Music/Logic Pro/Sound Library/Sampler Instruments`, "instrument_", "exs", 30, 800 * MB, CAT.music),
        ]),
        createNode("Impulse Responses", `${h}/Music/Logic Pro/Sound Library/Impulse Responses`, 0, true, CAT.music, [
          ...filesBatch(`${h}/Music/Logic Pro/Sound Library/Impulse Responses`, "ir_", "wav", 20, 350 * MB, CAT.music),
        ]),
      ]),
    ]),
    createNode("Podcasts", `${h}/Music/Podcasts`, 0, true, CAT.music, [
      createNode("Talk Show with John Gruber", `${h}/Music/Podcasts/Talk Show with John Gruber`, 0, true, CAT.music, [
        createNode("ep401-wwdc-recap.mp3", `${h}/Music/Podcasts/Talk Show with John Gruber/ep401-wwdc-recap.mp3`, 180 * MB, false, CAT.music),
        createNode("ep398-vision-pro-review.mp3", `${h}/Music/Podcasts/Talk Show with John Gruber/ep398-vision-pro-review.mp3`, 220 * MB, false, CAT.music),
        createNode("ep395-mac-pro-deep-dive.mp3", `${h}/Music/Podcasts/Talk Show with John Gruber/ep395-mac-pro-deep-dive.mp3`, 195 * MB, false, CAT.music),
        createNode("ep392-apple-silicon-year-three.mp3", `${h}/Music/Podcasts/Talk Show with John Gruber/ep392-apple-silicon-year-three.mp3`, 210 * MB, false, CAT.music),
      ]),
      createNode("Mac Power Users", `${h}/Music/Podcasts/Mac Power Users`, 0, true, CAT.music, [
        createNode("automating-your-mac.mp3", `${h}/Music/Podcasts/Mac Power Users/automating-your-mac.mp3`, 165 * MB, false, CAT.music),
        createNode("shortcuts-deep-dive.mp3", `${h}/Music/Podcasts/Mac Power Users/shortcuts-deep-dive.mp3`, 175 * MB, false, CAT.music),
        createNode("finder-tips-and-tricks.mp3", `${h}/Music/Podcasts/Mac Power Users/finder-tips-and-tricks.mp3`, 155 * MB, false, CAT.music),
        createNode("backup-strategies.mp3", `${h}/Music/Podcasts/Mac Power Users/backup-strategies.mp3`, 148 * MB, false, CAT.music),
      ]),
      createNode("Accidental Tech Podcast", `${h}/Music/Podcasts/Accidental Tech Podcast`, 0, true, CAT.music, [
        createNode("ep572-m4-mac-mini.mp3", `${h}/Music/Podcasts/Accidental Tech Podcast/ep572-m4-mac-mini.mp3`, 95 * MB, false, CAT.music),
        createNode("ep570-swiftui-state-of-the-union.mp3", `${h}/Music/Podcasts/Accidental Tech Podcast/ep570-swiftui-state-of-the-union.mp3`, 88 * MB, false, CAT.music),
        createNode("ep568-thunderbolt-5.mp3", `${h}/Music/Podcasts/Accidental Tech Podcast/ep568-thunderbolt-5.mp3`, 102 * MB, false, CAT.music),
      ]),
    ]),
  ]);

  // ── Applications (~18 GB) ────────────────────────────────────────
  const appPath = "/Applications";
  const applications = createNode("Applications", appPath, 0, true, CAT.applications, [
    // Matches Application Support entries
    createNode("Google Chrome.app", `${appPath}/Google Chrome.app`, 1.2 * GB, false, CAT.applications),
    createNode("Slack.app", `${appPath}/Slack.app`, 580 * MB, false, CAT.applications),
    createNode("Discord.app", `${appPath}/Discord.app`, 520 * MB, false, CAT.applications),
    createNode("Spotify.app", `${appPath}/Spotify.app`, 490 * MB, false, CAT.applications),
    createNode("Cursor.app", `${appPath}/Cursor.app`, 850 * MB, false, CAT.applications),
    createNode("Claude.app", `${appPath}/Claude.app`, 420 * MB, false, CAT.applications),
    // Apple apps
    createNode("Xcode.app", `${appPath}/Xcode.app`, 5.2 * GB, false, CAT.applications),
    createNode("Final Cut Pro.app", `${appPath}/Final Cut Pro.app`, 3.1 * GB, false, CAT.applications),
    createNode("Logic Pro.app", `${appPath}/Logic Pro.app`, 1.8 * GB, false, CAT.applications),
    createNode("GarageBand.app", `${appPath}/GarageBand.app`, 1.5 * GB, false, CAT.applications),
    createNode("iMovie.app", `${appPath}/iMovie.app`, 680 * MB, false, CAT.applications),
    createNode("Pages.app", `${appPath}/Pages.app`, 380 * MB, false, CAT.applications),
    createNode("Numbers.app", `${appPath}/Numbers.app`, 340 * MB, false, CAT.applications),
    createNode("Keynote.app", `${appPath}/Keynote.app`, 450 * MB, false, CAT.applications),
    // Dev tools
    createNode("Docker.app", `${appPath}/Docker.app`, 1.2 * GB, false, CAT.applications),
    createNode("Figma.app", `${appPath}/Figma.app`, 420 * MB, false, CAT.applications),
    createNode("iTerm.app", `${appPath}/iTerm.app`, 55 * MB, false, CAT.applications),
    createNode("Postman.app", `${appPath}/Postman.app`, 520 * MB, false, CAT.applications),
    createNode("TablePlus.app", `${appPath}/TablePlus.app`, 85 * MB, false, CAT.applications),
    // Common apps
    createNode("Zoom.app", `${appPath}/Zoom.app`, 280 * MB, false, CAT.applications),
    createNode("1Password 7.app", `${appPath}/1Password 7.app`, 195 * MB, false, CAT.applications),
    createNode("Notion.app", `${appPath}/Notion.app`, 380 * MB, false, CAT.applications),
    createNode("Firefox.app", `${appPath}/Firefox.app`, 450 * MB, false, CAT.applications),
    createNode("VLC.app", `${appPath}/VLC.app`, 210 * MB, false, CAT.applications),
    createNode("OBS.app", `${appPath}/OBS.app`, 320 * MB, false, CAT.applications),
    createNode("Raycast.app", `${appPath}/Raycast.app`, 95 * MB, false, CAT.applications),
    createNode("Arc.app", `${appPath}/Arc.app`, 620 * MB, false, CAT.applications),
    createNode("Blender.app", `${appPath}/Blender.app`, 890 * MB, false, CAT.applications),
    createNode("Audacity.app", `${appPath}/Audacity.app`, 120 * MB, false, CAT.applications),
    createNode("HandBrake.app", `${appPath}/HandBrake.app`, 85 * MB, false, CAT.applications),
    createNode("Wireshark.app", `${appPath}/Wireshark.app`, 180 * MB, false, CAT.applications),
    createNode("DaVinci Resolve.app", `${appPath}/DaVinci Resolve.app`, 2.8 * GB, false, CAT.applications),
    // Adobe Creative Cloud
    createNode("Adobe Creative Cloud", `${appPath}/Adobe Creative Cloud`, 0, true, CAT.applications, [
      createNode("Adobe Creative Cloud.app", `${appPath}/Adobe Creative Cloud/Adobe Creative Cloud.app`, 980 * MB, false, CAT.applications),
      createNode("Uninstall Adobe Creative Cloud.app", `${appPath}/Adobe Creative Cloud/Uninstall Adobe Creative Cloud.app`, 25 * MB, false, CAT.applications),
    ]),
    createNode("Adobe Photoshop 2024", `${appPath}/Adobe Photoshop 2024`, 0, true, CAT.applications, [
      createNode("Adobe Photoshop 2024.app", `${appPath}/Adobe Photoshop 2024/Adobe Photoshop 2024.app`, 4.5 * GB, false, CAT.applications),
    ]),
    createNode("Adobe Illustrator 2024", `${appPath}/Adobe Illustrator 2024`, 0, true, CAT.applications, [
      createNode("Adobe Illustrator.app", `${appPath}/Adobe Illustrator 2024/Adobe Illustrator.app`, 3.8 * GB, false, CAT.applications),
    ]),
    createNode("Adobe Premiere Pro 2024", `${appPath}/Adobe Premiere Pro 2024`, 0, true, CAT.applications, [
      createNode("Adobe Premiere Pro 2024.app", `${appPath}/Adobe Premiere Pro 2024/Adobe Premiere Pro 2024.app`, 3.5 * GB, false, CAT.applications),
    ]),
    createNode("Adobe After Effects 2024", `${appPath}/Adobe After Effects 2024`, 0, true, CAT.applications, [
      createNode("Adobe After Effects 2024.app", `${appPath}/Adobe After Effects 2024/Adobe After Effects 2024.app`, 4.2 * GB, false, CAT.applications),
    ]),
    createNode("Adobe Lightroom Classic", `${appPath}/Adobe Lightroom Classic`, 0, true, CAT.applications, [
      createNode("Adobe Lightroom Classic.app", `${appPath}/Adobe Lightroom Classic/Adobe Lightroom Classic.app`, 2.8 * GB, false, CAT.applications),
    ]),
    createNode("Adobe XD.app", `${appPath}/Adobe XD.app`, 680 * MB, false, CAT.applications),
  ]);

  // ── Root ─────────────────────────────────────────────────────────
  const root = createNode("Home", homePath, 0, true, CAT.other, [
    library,
    applications,
    projects,
    downloads,
    documents,
    pictures,
    movies,
    desktop,
    music,
  ]);

  return {
    root,
    total_size: root.size,
    total_files: root.total_files,
    total_folders: root.total_folders,
  };
}

// ============================================
// JUNK SCAN DEMO DATA
// ============================================

function createJunkItem(
  name: string, 
  path: string, 
  size: number, 
  itemType: string,
  fileCount: number = 1,
  isDirectory: boolean = true
): JunkItem {
  return { name, path, size, item_type: itemType, file_count: fileCount, is_directory: isDirectory };
}

function createJunkCategory(
  id: string,
  name: string,
  description: string,
  icon: string,
  items: JunkItem[],
  safeToDelete: boolean = true
): JunkCategory {
  const size = items.reduce((sum, item) => sum + item.size, 0);
  const fileCount = items.reduce((sum, item) => sum + item.file_count, 0);
  return {
    id,
    name,
    description,
    icon,
    size,
    file_count: fileCount,
    items,
    safe_to_delete: safeToDelete,
  };
}

export function getDemoJunkScanResult(): JunkScanResult {
  const categories: JunkCategory[] = [
    // 1. User Cache Files - largest category
    createJunkCategory(
      "user_cache",
      "User Cache Files",
      "Temporary data that apps store to speed up loading times, like images, web pages, and downloaded content. Apps automatically recreate these files when needed.",
      "🗄️",
      [
        createJunkItem("com.spotify.client", "/Users/demo/Library/Caches/com.spotify.client", 4.2 * GB, "user_cache", 2341),
        createJunkItem("com.google.Chrome", "/Users/demo/Library/Caches/com.google.Chrome", 3.8 * GB, "user_cache", 4892),
        createJunkItem("com.apple.Safari", "/Users/demo/Library/Caches/com.apple.Safari", 2.4 * GB, "user_cache", 1567),
        createJunkItem("com.microsoft.VSCode", "/Users/demo/Library/Caches/com.microsoft.VSCode", 1.6 * GB, "user_cache", 823),
        createJunkItem("Slack", "/Users/demo/Library/Caches/Slack", 1.1 * GB, "user_cache", 289),
      ],
      true
    ),
    // 2. Xcode Developer Data
    createJunkCategory(
      "xcode_derived",
      "Xcode Developer Data",
      "Build artifacts and caches created by Xcode during app development. Includes DerivedData, Archives, and simulator caches. These are automatically regenerated when needed.",
      "🔨",
      [
        createJunkItem("MyApp-abc123", "/Users/demo/Library/Developer/Xcode/DerivedData/MyApp-abc123", 5.2 * GB, "xcode_derived", 3241),
        createJunkItem("SideProject-def456", "/Users/demo/Library/Developer/Xcode/DerivedData/SideProject-def456", 3.6 * GB, "xcode_derived", 2167),
        createJunkItem("TestApp-ghi789", "/Users/demo/Library/Developer/Xcode/DerivedData/TestApp-ghi789", 2.1 * GB, "xcode_derived", 1092),
      ],
      true
    ),
    // 2b. iOS Device Support (separate — slow to re-download)
    createJunkCategory(
      "ios_device_support",
      "iOS Device Support",
      "Debug symbols for physical iOS devices connected to Xcode. Deleting these means Xcode will need to reprocess symbols (10-30 min) the next time you connect that device. Safe to delete for devices you no longer develop on.",
      "📲",
      [
        createJunkItem("18.0 (22A3354)", "/Users/demo/Library/Developer/Xcode/iOS DeviceSupport/18.0 (22A3354)", 4.8 * GB, "ios_device_support", 2103),
        createJunkItem("17.4 (21E219)", "/Users/demo/Library/Developer/Xcode/iOS DeviceSupport/17.4 (21E219)", 4.2 * GB, "ios_device_support", 1842),
        createJunkItem("16.6 (20G75)", "/Users/demo/Library/Developer/Xcode/iOS DeviceSupport/16.6 (20G75)", 3.6 * GB, "ios_device_support", 1567),
      ],
      false  // NOT safe — user should review
    ),
    // 3. Trash
    createJunkCategory(
      "trash",
      "Trash",
      "Files you've previously moved to the Trash but haven't permanently deleted yet. Make sure you don't need anything before emptying.",
      "🗑️",
      [
        createJunkItem("old-project-backup.zip", "/Users/demo/.Trash/old-project-backup.zip", 3.5 * GB, "trash", 1, false),
        createJunkItem("unused-assets", "/Users/demo/.Trash/unused-assets", 2.1 * GB, "trash", 234),
        createJunkItem("archived-docs.tar.gz", "/Users/demo/.Trash/archived-docs.tar.gz", 1.4 * GB, "trash", 1, false),
        createJunkItem("temp-downloads", "/Users/demo/.Trash/temp-downloads", 890 * MB, "trash", 45),
      ],
      true
    ),
    // 4. Docker
    createJunkCategory(
      "docker",
      "Docker",
      "Unused Docker images, stopped containers, and build cache. Safe to remove and will be re-downloaded when needed.",
      "🐳",
      [
        createJunkItem("Dangling Images (12)", "docker:dangling_images", 8.4 * GB, "docker", 12, false),
        createJunkItem("Build Cache", "docker:buildcache", 3.2 * GB, "docker", 1, false),
        createJunkItem("Stopped Containers (7)", "docker:containers", 1.5 * GB, "docker", 7, false),
      ],
      true
    ),
    // 5. Installed Disk Images
    createJunkCategory(
      "installed_dmgs",
      "Installed Disk Images",
      "Installer disk images (.dmg) for apps that are already installed. These can be safely deleted — the apps will remain installed.",
      "💿",
      [
        createJunkItem("Xcode_15.2.dmg", "/Users/demo/Downloads/Xcode_15.2.dmg", 7.8 * GB, "installed_dmgs", 1, false),
        createJunkItem("Firefox 123.0.dmg", "/Users/demo/Downloads/Firefox 123.0.dmg", 380 * MB, "installed_dmgs", 1, false),
        createJunkItem("Slack-4.35.126-macOS.dmg", "/Users/demo/Downloads/Slack-4.35.126-macOS.dmg", 195 * MB, "installed_dmgs", 1, false),
        createJunkItem("googlechrome.dmg", "/Users/demo/Downloads/googlechrome.dmg", 210 * MB, "installed_dmgs", 1, false),
      ],
      true
    ),
    // 6. Developer Package Caches
    createJunkCategory(
      "dev_caches",
      "Developer Package Caches",
      "Downloaded libraries and dependencies for programming languages. Safe to delete but first builds will be slower.",
      "📦",
      [
        createJunkItem("npm cache", "/Users/demo/.npm/_cacache", 2.8 * GB, "dev_caches", 6521),
        createJunkItem("yarn cache", "/Users/demo/Library/Caches/Yarn", 1.6 * GB, "dev_caches", 3341),
        createJunkItem("pip cache", "/Users/demo/.cache/pip", 1.2 * GB, "dev_caches", 1292),
        createJunkItem("go modules", "/Users/demo/go/pkg/mod", 980 * MB, "dev_caches", 892),
        createJunkItem("cargo registry", "/Users/demo/.cargo/registry", 1.4 * GB, "dev_caches", 2104),
      ],
      true
    ),
    // 7. iOS Device Backups
    createJunkCategory(
      "ios_backups",
      "iOS Device Backups",
      "Complete backups of iPhones and iPads. Only delete if you have current backups in iCloud, or if these are for devices you no longer own.",
      "📱",
      [
        createJunkItem("iPhone 15 Pro Backup", "/Users/demo/Library/Application Support/MobileSync/Backup/abc123", 28.5 * GB, "ios_backups", 12847),
        createJunkItem("iPhone 12 Backup (Old)", "/Users/demo/Library/Application Support/MobileSync/Backup/def456", 18.2 * GB, "ios_backups", 9341),
        createJunkItem("iPad Air Backup", "/Users/demo/Library/Application Support/MobileSync/Backup/ghi789", 14.6 * GB, "ios_backups", 7652),
      ],
      false  // NOT safe - user should review
    ),
    // 8. Application Caches (App Support)
    createJunkCategory(
      "app_support_caches",
      "Application Caches",
      "Cache files that some apps store in non-standard locations. Safe to delete - apps will recreate them.",
      "📁",
      [
        createJunkItem("Spotify Cache", "/Users/demo/Library/Application Support/Spotify/PersistentCache", 2.4 * GB, "app_support_caches", 256),
        createJunkItem("Discord Cache", "/Users/demo/Library/Application Support/discord/Cache", 1.2 * GB, "app_support_caches", 623),
        createJunkItem("Slack Cache", "/Users/demo/Library/Application Support/Slack/Cache", 860 * MB, "app_support_caches", 189),
        createJunkItem("Teams Cache", "/Users/demo/Library/Application Support/Microsoft/Teams/Cache", 720 * MB, "app_support_caches", 412),
      ],
      true
    ),
    // 9. User Log Files
    createJunkCategory(
      "user_logs",
      "User Log Files",
      "Diagnostic records that apps create to track errors and activity. Safe to delete once issues are resolved.",
      "📋",
      [
        createJunkItem("DiagnosticReports", "/Users/demo/Library/Logs/DiagnosticReports", 680 * MB, "user_logs", 542),
        createJunkItem("Homebrew", "/Users/demo/Library/Logs/Homebrew", 320 * MB, "user_logs", 167),
        createJunkItem("CoreSimulator", "/Users/demo/Library/Logs/CoreSimulator", 245 * MB, "user_logs", 223),
        createJunkItem("TidyFox (rotated logs: 7)", "/Users/demo/Library/Logs/TidyFox", 18 * MB, "user_logs", 7),
      ],
      true
    ),
    // 10. Crash Reports
    createJunkCategory(
      "crash_reports",
      "Crash Reports",
      "Diagnostic reports generated when apps crash or freeze. Safe to delete unless troubleshooting a specific crash.",
      "💥",
      [
        createJunkItem("Retired", "/Users/demo/Library/Logs/DiagnosticReports/Retired", 420 * MB, "crash_reports", 234),
        createJunkItem("com.apple.DiagnosticReporting", "/Users/demo/Library/Logs/com.apple.DiagnosticReporting", 185 * MB, "crash_reports", 89),
      ],
      true
    ),
    // 11. Mail Attachments
    createJunkCategory(
      "mail_attachments",
      "Mail Attachments",
      "Files downloaded from email attachments. Original files remain in your emails and can be re-downloaded.",
      "📎",
      [
        createJunkItem("Mail Downloads", "/Users/demo/Library/Mail Downloads", 1.8 * GB, "mail_attachments", 312),
      ],
      false  // NOT safe - user might have important attachments
    ),
    // 12. Document Versions
    createJunkCategory(
      "document_versions",
      "Document Versions",
      "Automatic snapshots of documents allowing you to revert to previous versions. Keep if you need to recover earlier versions.",
      "📚",
      [
        createJunkItem("DocumentRevisions-V100", "/Users/demo/.DocumentRevisions-V100", 2.4 * GB, "document_versions", 1872),
      ],
      false  // NOT safe - user might need old document versions
    ),
    // 13. iOS Simulator Data
    createJunkCategory(
      "simulator_devices",
      "iOS Simulator Data",
      "Virtual iPhone and iPad devices used by developers to test apps. Review before deleting as test data may be difficult to recreate.",
      "📱",
      [
        createJunkItem("iPhone 15 Pro - iOS 17.4", "/Users/demo/Library/Developer/CoreSimulator/Devices/A1B2C3D4", 4.2 * GB, "simulator_devices", 3421),
        createJunkItem("iPhone 14 - iOS 16.4", "/Users/demo/Library/Developer/CoreSimulator/Devices/E5F6G7H8", 3.8 * GB, "simulator_devices", 2987),
        createJunkItem("iPad Air - iOS 17.0", "/Users/demo/Library/Developer/CoreSimulator/Devices/I9J0K1L2", 2.6 * GB, "simulator_devices", 1845),
      ],
      false
    ),
    // 14. Language Files
    createJunkCategory(
      "language_files",
      "Language Files",
      "Translation files for apps to display in different languages. Safe to remove if you only use English.",
      "🌍",
      [
        createJunkItem("French (fr.lproj)", "/Applications/*/Contents/Resources/fr.lproj", 680 * MB, "language_files", 1247),
        createJunkItem("German (de.lproj)", "/Applications/*/Contents/Resources/de.lproj", 650 * MB, "language_files", 1198),
        createJunkItem("Japanese (ja.lproj)", "/Applications/*/Contents/Resources/ja.lproj", 620 * MB, "language_files", 1156),
        createJunkItem("Chinese (zh_CN.lproj)", "/Applications/*/Contents/Resources/zh_CN.lproj", 590 * MB, "language_files", 1089),
        createJunkItem("Spanish (es.lproj)", "/Applications/*/Contents/Resources/es.lproj", 560 * MB, "language_files", 1042),
      ],
      true
    ),
  ];
  
  const total_size = categories.reduce((sum, cat) => sum + cat.size, 0);
  const total_files = categories.reduce((sum, cat) => sum + cat.file_count, 0);
  
  return {
    categories,
    total_size,
    total_files,
  };
}

// ============================================
// LARGE FILES DEMO DATA
// ============================================

export function getDemoLargeFilesResult(): LargeFilesResult {
  const files: LargeFile[] = [
    {
      path: "/Users/demo/Downloads/Software/installers/Xcode_15.dmg",
      name: "Xcode_15.dmg",
      size: 12.5 * GB,
      size_formatted: formatBytes(12.5 * GB),
      last_accessed: "2024-01-15",
      created: "2024-01-10",
      file_type: "Disk Image",
      icon: "💿",
    },
    {
      path: "/Users/demo/Movies/Home Videos/Family Vacation 2024/beach-day.mov",
      name: "beach-day.mov",
      size: 4.2 * GB,
      size_formatted: formatBytes(4.2 * GB),
      last_accessed: "2024-02-20",
      created: "2024-01-28",
      file_type: "Video",
      icon: "🎬",
    },
    {
      path: "/Users/demo/Movies/Home Videos/Family Vacation 2024/hiking-trip.mov",
      name: "hiking-trip.mov",
      size: 3.8 * GB,
      size_formatted: formatBytes(3.8 * GB),
      last_accessed: "2024-02-18",
      created: "2024-01-28",
      file_type: "Video",
      icon: "🎬",
    },
    {
      path: "/Users/demo/Movies/Downloaded Movies/documentary-collection/nature-doc.mp4",
      name: "nature-doc.mp4",
      size: 3.0 * GB,
      size_formatted: formatBytes(3.0 * GB),
      last_accessed: "2024-01-05",
      created: "2023-12-15",
      file_type: "Video",
      icon: "🎬",
    },
    {
      path: "/Users/demo/Movies/Home Videos/Graduation/ceremony.mov",
      name: "ceremony.mov",
      size: 2.8 * GB,
      size_formatted: formatBytes(2.8 * GB),
      last_accessed: "2023-06-20",
      created: "2023-06-15",
      file_type: "Video",
      icon: "🎬",
    },
    {
      path: "/Users/demo/Downloads/Archives/project-backup.zip",
      name: "project-backup.zip",
      size: 1.8 * GB,
      size_formatted: formatBytes(1.8 * GB),
      last_accessed: "2024-01-02",
      created: "2023-12-28",
      file_type: "Archive",
      icon: "📦",
    },
    {
      path: "/Users/demo/Library/Application Support/MobileSync/Backup/iPhone-backup.zip",
      name: "iPhone-backup.zip",
      size: 1.5 * GB,
      size_formatted: formatBytes(1.5 * GB),
      last_accessed: "2023-11-15",
      created: "2023-11-10",
      file_type: "Archive",
      icon: "📦",
    },
  ];
  
  const total_size = files.reduce((sum, f) => sum + f.size, 0);
  
  return {
    files,
    total_size,
    total_count: files.length,
  };
}

// ============================================
// DUPLICATES DEMO DATA
// ============================================

function getIconForFile(name: string): string {
  const ext = name.includes('.') ? name.split('.').pop()?.toLowerCase() ?? '' : '';
  switch (ext) {
    case 'jpg': case 'jpeg': case 'png': case 'gif': case 'bmp':
    case 'tiff': case 'webp': case 'heic': case 'raw':
      return '/icons/filetype-jpg.png';
    case 'mp3': case 'wav': case 'aac': case 'flac': case 'ogg':
    case 'm4a': case 'wma': case 'band':
      return '/icons/filetype-mp3.png';
    case 'zip': case 'rar': case '7z': case 'tar': case 'gz':
    case 'bz2': case 'xz':
      return '/icons/filetype-zip.png';
    case 'ppt': case 'pptx':
      return '/icons/filetype-pptx.png';
    default:
      return '/icons/filetype-generic.png';
  }
}

function createDuplicateFile(
  name: string,
  path: string,
  size: number,
  modified: string,
  timestamp: number,
  dateAddedTimestamp?: number,
): DuplicateFile {
  const addedTs = dateAddedTimestamp ?? timestamp;
  return {
    path,
    name,
    size,
    size_formatted: formatBytes(size),
    modified,
    modified_timestamp: timestamp,
    created: modified,
    last_accessed: modified,
    date_added: new Date(addedTs).toISOString().slice(0, 10),
    date_added_timestamp: addedTs,
    icon: getIconForFile(name),
  };
}

// Export sample image for use in demo mode image preview
export const DEMO_IMAGE_PREVIEW = "/demo-preview.jpg";

export function getDemoDuplicateScanResult(): DuplicateScanResult {
  const groups: DuplicateGroup[] = [
    {
      id: "group-1",
      hash: "img567xyz890",
      size: 4.2 * MB,
      size_formatted: formatBytes(4.2 * MB),
      file_count: 2,
      wasted_space: 4.2 * MB,
      wasted_space_formatted: formatBytes(4.2 * MB),
      preview_name: "hemingways-typewriter.jpg",
      demo_preview_image: "/demo-typewriter.jpg",
      files: [
        createDuplicateFile("hemingways-typewriter.jpg", "/Users/demo/Pictures/Photos Library.photoslibrary/originals/hemingways-typewriter.jpg", 4.2 * MB, "2024-01-15", Date.now() - 86400000 * 40, Date.now() - 86400000 * 40),
        createDuplicateFile("IMG_5189.jpg", "/Users/demo/Desktop/IMG_5189.jpg", 4.2 * MB, "2024-01-15", Date.now() - 86400000 * 40, Date.now() - 86400000 * 5),
      ],
    },
    {
      id: "group-2",
      hash: "abc123def456",
      size: 8.5 * MB,
      size_formatted: formatBytes(8.5 * MB),
      file_count: 3,
      wasted_space: 17 * MB,
      wasted_space_formatted: formatBytes(17 * MB),
      preview_name: "vacation-photo-001.jpg",
      demo_preview_image: "/demo-vacation.jpg",
      files: [
        createDuplicateFile("vacation-photo-001.jpg", "/Users/demo/Pictures/Photos Library.photoslibrary/originals/vacation-photo-001.jpg", 8.5 * MB, "2024-02-15", Date.now() - 86400000, Date.now() - 86400000 * 60),
        createDuplicateFile("vacation-photo-001 (1).jpg", "/Users/demo/Downloads/Photos Export/vacation-photo-001 (1).jpg", 8.5 * MB, "2024-01-20", Date.now() - 86400000 * 30, Date.now() - 86400000 * 30),
        createDuplicateFile("IMG_1234.jpg", "/Users/demo/Desktop/To Sort/IMG_1234.jpg", 8.5 * MB, "2023-12-10", Date.now() - 86400000 * 60, Date.now() - 86400000 * 3),
      ],
    },
    {
      id: "group-3",
      hash: "xyz789abc012",
      size: 3.2 * GB,
      size_formatted: formatBytes(3.2 * GB),
      file_count: 2,
      wasted_space: 3.2 * GB,
      wasted_space_formatted: formatBytes(3.2 * GB),
      preview_name: "project-archive.zip",
      files: [
        createDuplicateFile("project-archive.zip", "/Users/demo/Documents/Archives/project-archive.zip", 3.2 * GB, "2024-02-01", Date.now() - 86400000 * 5, Date.now() - 86400000 * 20),
        createDuplicateFile("backup-2024-01.zip", "/Users/demo/Downloads/backup-2024-01.zip", 3.2 * GB, "2024-01-15", Date.now() - 86400000 * 20, Date.now() - 86400000 * 5),
      ],
    },
    {
      id: "group-4",
      hash: "def456ghi789",
      size: 1.8 * GB,
      size_formatted: formatBytes(1.8 * GB),
      file_count: 4,
      wasted_space: 5.4 * GB,
      wasted_space_formatted: formatBytes(5.4 * GB),
      preview_name: "presentation-final.pptx",
      files: [
        createDuplicateFile("presentation-final.pptx", "/Users/demo/Documents/Work Projects/presentation-final.pptx", 1.8 * GB, "2024-02-20", Date.now() - 86400000 * 2, Date.now() - 86400000 * 35),
        createDuplicateFile("presentation-final-v2.pptx", "/Users/demo/Documents/Work Projects/Client A/presentation-final-v2.pptx", 1.8 * GB, "2024-02-18", Date.now() - 86400000 * 4, Date.now() - 86400000 * 15),
        createDuplicateFile("Q4-Review.pptx", "/Users/demo/Desktop/Q4-Review.pptx", 1.8 * GB, "2024-01-30", Date.now() - 86400000 * 15, Date.now() - 86400000 * 4),
        createDuplicateFile("presentation-backup.pptx", "/Users/demo/Downloads/presentation-backup.pptx", 1.8 * GB, "2024-01-10", Date.now() - 86400000 * 35, Date.now() - 86400000 * 2),
      ],
    },
    {
      id: "group-5",
      hash: "mno345pqr678",
      size: 2.5 * GB,
      size_formatted: formatBytes(2.5 * GB),
      file_count: 3,
      wasted_space: 5.0 * GB,
      wasted_space_formatted: formatBytes(5.0 * GB),
      preview_name: "podcast-episode-raw.mp3",
      files: [
        createDuplicateFile("podcast-episode-raw.mp3", "/Users/demo/Music/Recordings/podcast-episode-raw.mp3", 2.5 * GB, "2024-02-08", Date.now() - 86400000 * 10, Date.now() - 86400000 * 21),
        createDuplicateFile("episode-12-original.mp3", "/Users/demo/Music/GarageBand/Exports/episode-12-original.mp3", 2.5 * GB, "2024-02-05", Date.now() - 86400000 * 13, Date.now() - 86400000 * 13),
        createDuplicateFile("audio-backup.mp3", "/Users/demo/Downloads/audio-backup.mp3", 2.5 * GB, "2024-01-28", Date.now() - 86400000 * 21, Date.now() - 86400000 * 10),
      ],
    },
  ];
  
  const total_duplicates = groups.reduce((sum, g) => sum + g.file_count, 0);
  const total_wasted_space = groups.reduce((sum, g) => sum + g.wasted_space, 0);
  
  return {
    groups,
    total_duplicates,
    total_wasted_space,
    total_groups: groups.length,
  };
}

// ============================================
// PROGRESS SIMULATION
// ============================================

// Realistic file names for each folder type
const DEMO_FILES_BY_FOLDER: Record<string, string[]> = {
  Documents: [
    "Q4 Financial Report.xlsx",
    "Project Proposal v2.docx",
    "Meeting Notes - Jan 2024.pdf",
    "Client Contract.pdf",
    "Budget Planning.xlsx",
    "Team Roadmap.pptx",
    "Invoice_2024_001.pdf",
    "README.md",
  ],
  Downloads: [
    "VSCode-darwin-universal.dmg",
    "installer.pkg",
    "archive.zip",
    "photo-export.jpg",
    "software-update.dmg",
    "document.pdf",
    "music-track.mp3",
    "backup.tar.gz",
  ],
  Pictures: [
    "IMG_4521.HEIC",
    "Screenshot 2024-01-15.png",
    "Family Vacation.jpg",
    "Profile Photo.png",
    "IMG_3892.JPG",
    "Photo Booth Library",
    "Wallpapers",
    "Camera Roll",
  ],
  Movies: [
    "Beach Day 4K.mov",
    "Birthday Party.mp4",
    "Screen Recording.mov",
    "Graduation Ceremony.mov",
    "Tutorial Video.mp4",
    "Documentary.mkv",
    "Home Video 2023.mov",
    "Timelapse.mp4",
  ],
  Music: [
    "Podcast Episode 12.mp3",
    "Voice Memo 001.m4a",
    "Favorite Playlist.m3u",
    "Recording Session.band",
    "Audio Mix.aiff",
    "Interview.mp3",
    "Album Cover.jpg",
    "Lyrics.txt",
  ],
  Library: [
    "com.apple.Safari",
    "Application Support",
    "Preferences",
    "com.google.Chrome",
    "Caches",
    "Logs",
    "Cookies",
    "Saved Application State",
  ],
  Desktop: [
    "Current Project",
    "Notes.txt",
    "TODO.md",
    "Untitled.sketch",
    "Quick Reference.pdf",
    "temp folder",
    "Screen Shot.png",
    "Presentation Draft.key",
  ],
  Developer: [
    "node_modules",
    "package.json",
    "src",
    ".git",
    "target",
    "Cargo.toml",
    "tsconfig.json",
    "dist",
  ],
};

const DEMO_FOLDERS = [
  "Documents",
  "Downloads",
  "Pictures",
  "Movies",
  "Music",
  "Library",
  "Desktop",
  "Developer",
];

export async function simulateDemoProgress(
  setProgress: (p: ScanProgress) => void,
  durationMs: number = 1500
): Promise<void> {
  const steps = 20;
  const interval = durationMs / steps;
  
  for (let i = 0; i <= steps; i++) {
    const percent = (i / steps) * 100;
    const folderIndex = Math.min(Math.floor((i / steps) * DEMO_FOLDERS.length), DEMO_FOLDERS.length - 1);
    const currentFolder = DEMO_FOLDERS[folderIndex];
    const filesScanned = Math.floor((i / steps) * 12847);
    const foldersScanned = Math.floor((i / steps) * 1523);
    const bytesScanned = Math.floor((i / steps) * 85 * GB);
    
    // Pick a realistic file name for the current folder
    const folderFiles = DEMO_FILES_BY_FOLDER[currentFolder] || ["file.dat"];
    const fileIndex = i % folderFiles.length;
    const currentFile = i < steps ? folderFiles[fileIndex] : null;
    
    setProgress({
      current_folder: `/Users/demo/${currentFolder}`,
      current_file: currentFile,
      folders_scanned: foldersScanned,
      files_scanned: filesScanned,
      bytes_scanned: bytesScanned,
      percent_complete: percent,
      estimated_seconds_remaining: i < steps ? Math.ceil((steps - i) * interval / 1000) : null,
    });
    
    if (i < steps) {
      await new Promise(resolve => setTimeout(resolve, interval));
    }
  }
}

// Simple delay helper for scan-everything phases
export function delay(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

// ============================================
// DEMO DELETE SIMULATION
// ============================================

import type { DeleteResult } from "./types";

/**
 * Simulate a delete operation for demo mode
 * Returns a fake DeleteResult after a short delay
 */
export async function simulateDemoDelete(
  paths: string[],
  estimatedSize: number,
  delayMs: number = 800
): Promise<DeleteResult> {
  // Simulate deletion time
  await delay(delayMs);
  
  // Return successful result (no failures in demo)
  return {
    deleted_count: paths.length,
    deleted_size: estimatedSize,
    failed: [],
  };
}
