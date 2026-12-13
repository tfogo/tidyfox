/**
 * Breadcrumb types and utilities.
 */

import { createLogger } from "../logger";

const log = createLogger("Breadcrumbs");

export interface BreadcrumbItem {
  name: string;
  path: string;
}

export interface DiskExplorerRootInfo {
  name: string;
  path: string;
}

/**
 * Get the parent path of a given path.
 * Used when clicking the current level to zoom out.
 * Won't go above the root path.
 */
export function getParentPath(path: string, rootPath: string): string {
  log.debug(`getParentPath - path: ${path}, rootPath: ${rootPath}`);
  
  // If already at root or empty, stay at root
  if (path === rootPath || !path) {
    log.debug('Already at root, returning rootPath');
    return rootPath;
  }
  
  // Get parent by removing last segment
  const lastSlash = path.lastIndexOf('/');
  if (lastSlash <= 0) {
    log.debug('No parent found, returning rootPath');
    return rootPath;
  }
  
  const parent = path.substring(0, lastSlash);
  log.debug(`Computed parent: ${parent}`);
  
  // Don't go above root
  const result = parent.length >= rootPath.length ? parent : rootPath;
  log.debug(`Final result: ${result}`);
  return result;
}

/**
 * Build breadcrumbs from a selected path.
 * 
 * Creates a trail from the root to the selected path.
 */
export function buildBreadcrumbs(
  selectedPath: string,
  rootInfo: DiskExplorerRootInfo | null
): BreadcrumbItem[] {
  log.debug(`buildBreadcrumbs - selectedPath: ${selectedPath}`);
  
  if (!rootInfo) {
    log.debug('No rootInfo, returning Home');
    return [{ name: "Home", path: "" }];
  }

  const rootPath = rootInfo.path;
  const crumbs: BreadcrumbItem[] = [{ name: rootInfo.name, path: rootPath }];

  // If selectedPath is empty or same as root, just return root
  if (!selectedPath || selectedPath === rootPath) {
    log.debug('selectedPath empty or equals root, returning just root');
    return crumbs;
  }

  // Get the relative path after root
  const relativePath = selectedPath.startsWith(rootPath)
    ? selectedPath.slice(rootPath.length)
    : selectedPath;
  log.debug(`relativePath: ${relativePath}`);

  // Split into segments and build incrementally
  const segments = relativePath.split("/").filter(Boolean);
  log.debug(`segments: ${segments.join(', ')}`);
  
  let currentPath = rootPath;

  for (const segment of segments) {
    currentPath = currentPath === "/" 
      ? "/" + segment 
      : currentPath + "/" + segment;
    crumbs.push({ name: segment, path: currentPath });
  }

  log.debug(`Final crumbs: ${crumbs.map(c => c.name).join(' > ')}`);
  return crumbs;
}
