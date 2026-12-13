import { useEffect, useState, useRef, useMemo } from "react";
import { AlertTriangle, ChevronLeft, ChevronRight } from "lucide-react";
import { Checkbox, Modal, Button, Banner, EmptyState } from "@vulpes/index";
import { useListKeyboardNav } from "../hooks/useListKeyboardNav";
import { createLogger } from "../logger";

const log = createLogger("JunkScanner");

// macOS-style icons
const FolderIcon = () => (
  <img src="/icons/folder.png" alt="folder" className="macos-icon" />
);
const FileIcon = () => (
  <img src="/icons/file.png" alt="file" className="macos-icon" />
);
import type { JunkScanResult, DeleteResult, JunkCategory } from "../types";
import { formatBytes } from "../utils";
import "../styles/Explorer.css";
import "../styles/JunkScanner.css";


// Helper to calculate category selection state
function getCategorySelectionState(
  category: JunkCategory,
  selectedCategories: Set<string>,
  selectedItems: Set<string>
): { isFullySelected: boolean; isPartiallySelected: boolean; selectedCount: number } {
  if (selectedCategories.has(category.id)) {
    return { isFullySelected: true, isPartiallySelected: false, selectedCount: category.items.length };
  }
  
  const selectedCount = category.items.filter(item => selectedItems.has(item.path)).length;
  const totalCount = category.items.length;
  
  if (selectedCount === 0) {
    return { isFullySelected: false, isPartiallySelected: false, selectedCount: 0 };
  } else if (selectedCount === totalCount) {
    return { isFullySelected: true, isPartiallySelected: false, selectedCount };
  } else {
    return { isFullySelected: false, isPartiallySelected: true, selectedCount };
  }
}

interface JunkScannerPageProps {
  junkResult: JunkScanResult;
  selectedCategories: Set<string>;
  selectedItems: Set<string>;
  activeCategory: string | null;
  onToggleCategory: (categoryId: string) => void;
  onToggleItem: (itemPath: string) => void;
  onSetActiveCategory: (categoryId: string | null) => void;
  onDelete: () => void;
  onBack: () => void;
  onContinue?: () => void;
  error: string | null;
  deleteResult: DeleteResult | null;
  isDeleting: boolean;
}

export function JunkScannerPage({
  junkResult,
  selectedCategories,
  selectedItems,
  activeCategory,
  onToggleCategory,
  onToggleItem,
  onSetActiveCategory,
  onDelete,
  onBack,
  onContinue,
  error,
  deleteResult,
  isDeleting,
}: JunkScannerPageProps) {
  // Log page viewed
  useEffect(() => {
    log.info(`Junk Scanner page viewed - ${junkResult.categories.length} categories, ${junkResult.total_size} bytes total`);
  }, []);

  // Calculate selected size and file count from actual items
  // Count items from selected categories + individually selected items
  const { selectedSize, selectedFileCount } = (() => {
    const countedPaths = new Set<string>();
    let total = 0;
    let fileCount = 0;
    
    // Add items from selected categories
    junkResult.categories
      .filter(c => selectedCategories.has(c.id))
      .forEach(c => {
        c.items.forEach(item => {
          if (!countedPaths.has(item.path)) {
            total += item.size;
            fileCount += item.file_count;
            countedPaths.add(item.path);
          }
        });
      });
    
    // Add individually selected items (not already counted)
    junkResult.categories.forEach(c => {
      c.items.forEach(item => {
        if (selectedItems.has(item.path) && !countedPaths.has(item.path)) {
          total += item.size;
          fileCount += item.file_count;
          countedPaths.add(item.path);
        }
      });
    });
    
    return { selectedSize: total, selectedFileCount: fileCount };
  })();

  // State for at-risk category confirmation modal
  const [confirmCategoryId, setConfirmCategoryId] = useState<string | null>(null);
  const confirmCategory = confirmCategoryId 
    ? junkResult.categories.find(c => c.id === confirmCategoryId) 
    : null;

  // Handle category toggle with confirmation for at-risk categories
  const handleCategoryToggle = (categoryId: string) => {
    const category = junkResult.categories.find(c => c.id === categoryId);
    if (!category) return;
    
    log.debug(`Category toggle: ${categoryId}`);
    
    // If category is not safe and not currently selected, show confirmation
    const { isFullySelected, isPartiallySelected } = getCategorySelectionState(
      category, selectedCategories, selectedItems
    );
    
    if (!category.safe_to_delete && !isFullySelected && !isPartiallySelected) {
      log.debug(`Showing confirmation for at-risk category: ${categoryId}`);
      setConfirmCategoryId(categoryId);
    } else {
      onToggleCategory(categoryId);
    }
  };

  const confirmAtRiskSelection = () => {
    if (confirmCategoryId) {
      log.info(`At-risk category confirmed: ${confirmCategoryId}`);
      onToggleCategory(confirmCategoryId);
      setConfirmCategoryId(null);
    }
  };

  const activeCategoryData = junkResult.categories.find(c => c.id === activeCategory);

  const safeCategories = junkResult.categories.filter(c => c.safe_to_delete && c.items.length > 0);
  const reviewCategories = junkResult.categories.filter(c => !c.safe_to_delete && c.items.length > 0);
  const safeTotal = safeCategories.reduce((sum, c) => sum + c.size, 0);
  const reviewTotal = reviewCategories.reduce((sum, c) => sum + c.size, 0);

  const allCategories = useMemo(() => [...safeCategories, ...reviewCategories], [safeCategories, reviewCategories]);
  const rightColRef = useRef<HTMLDivElement>(null);
  const leftColRef = useRef<HTMLDivElement>(null);

  const initialCategoryIndex = activeCategory ? allCategories.findIndex(c => c.id === activeCategory) : null;

  const { containerProps: leftContainerProps, getRowProps: getLeftRowProps } = useListKeyboardNav({
    itemCount: allCategories.length,
    initialIndex: initialCategoryIndex !== null && initialCategoryIndex >= 0 ? initialCategoryIndex : null,
    capturePageKeys: true,
    onSelect: (index) => handleCategoryToggle(allCategories[index].id),
    onActivate: (index) => onSetActiveCategory(allCategories[index].id),
    onFocusChange: (index) => onSetActiveCategory(allCategories[index].id),
    onDrillIn: (index) => {
      onSetActiveCategory(allCategories[index].id);
      setTimeout(() => rightColRef.current?.focus(), 0);
    },
    onSelectAll: () => allCategories.forEach((c) => {
      const { isFullySelected } = getCategorySelectionState(c, selectedCategories, selectedItems);
      if (!isFullySelected) onToggleCategory(c.id);
    }),
    onDeselectAll: () => allCategories.forEach((c) => {
      const { isFullySelected, isPartiallySelected } = getCategorySelectionState(c, selectedCategories, selectedItems);
      if (isFullySelected || isPartiallySelected) onToggleCategory(c.id);
    }),
  });

  const rightItems = activeCategoryData?.items ?? [];
  const { containerProps: rightContainerProps, getRowProps: getRightRowProps } = useListKeyboardNav({
    itemCount: rightItems.length,
    onSelect: (index) => onToggleItem(rightItems[index].path),
    onDrillOut: () => leftColRef.current?.focus(),
    onSelectAll: () => rightItems.forEach((item) => { if (!selectedItems.has(item.path)) onToggleItem(item.path); }),
    onDeselectAll: () => rightItems.forEach((item) => { if (selectedItems.has(item.path)) onToggleItem(item.path); }),
  });

  return (
    <div className="explorer-page app junk-app">
      <header className="explorer-header">
        <button className="back-chevron" onClick={onBack} aria-label="Back"><ChevronLeft size={20} /></button>
        <div className="explorer-header-title">
          <span>Junk Files</span>
        </div>
        <div className="explorer-header-right">
          <div className="explorer-header-selection">
            <span className="explorer-header-selection-label">{selectedFileCount.toLocaleString()} files selected</span>
            <span className="explorer-header-selection-dot">•</span>
            <span className="explorer-header-selection-size">{formatBytes(selectedSize)}</span>
          </div>
          {onContinue ? (
            <Button variant="primary" size="sm" onClick={onContinue} className="explorer-btn-next">
              Next: Duplicates
              <ChevronRight size={14} />
            </Button>
          ) : (
            <Button
              variant="primary"
              size="sm"
              onClick={onDelete}
              disabled={isDeleting || selectedFileCount === 0}
              loading={isDeleting}
            >
              {isDeleting ? "Cleaning..." : `Clean ${formatBytes(selectedSize)}`}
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
              title={`Cleaned up ${formatBytes(deleteResult.deleted_size)} (${deleteResult.deleted_count} items)`}
            />
          )}
          {deleteResult.failed.length > 0 && (
            <Banner
              variant="error"
              title={`${deleteResult.failed.length} items couldn't be deleted (protected or in use)`}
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

      {/* Column Explorer */}
      <div className={`two-col-explorer junk-explorer ${activeCategory ? 'junk-explorer--detail' : 'junk-explorer--overview'}`}>
        {/* Categories Column */}
        <div className="explorer-col explorer-col-left junk-categories-column">
          <div className="explorer-col-header junk-column-header">
            {activeCategory ? (
              <button className="junk-back-link" onClick={() => onSetActiveCategory(null)}>
                <ChevronLeft size={14} /> All Categories
              </button>
            ) : (
              <h3>Categories</h3>
            )}
            <span className="junk-column-count">{junkResult.categories.length}</span>
          </div>
          <div className="explorer-col-content" ref={(el) => { leftColRef.current = el; leftContainerProps.ref.current = el; }} tabIndex={leftContainerProps.tabIndex} onKeyDown={leftContainerProps.onKeyDown} onFocus={leftContainerProps.onFocus}>
            {safeCategories.length > 0 && (
              <>
                <div className="junk-section-divider">
                  <span>{formatBytes(safeTotal)} auto-selected</span>
                </div>
                {safeCategories.map((category) => {
                  const globalIndex = allCategories.indexOf(category);
                  const rowProps = getLeftRowProps(globalIndex);
                  const { isFullySelected, isPartiallySelected } = getCategorySelectionState(
                    category, selectedCategories, selectedItems
                  );
                  return (
                    <div
                      key={category.id}
                      className={`explorer-row junk-category-row ${rowProps.className}`}
                      ref={rowProps.ref}
                      onClick={() => { rowProps.onClick(); onSetActiveCategory(category.id); }}
                    >
                      <div className="explorer-cell-checkbox" onClick={(e) => e.stopPropagation()}>
                        <Checkbox
                          checked={isFullySelected}
                          indeterminate={isPartiallySelected}
                          onChange={() => handleCategoryToggle(category.id)}
                          size="sm"
                        />
                      </div>
                      <div className="explorer-cell-icon junk-category-icon">{category.icon}</div>
                      <div className="explorer-cell-info junk-category-info">
                        <span className="explorer-cell-name junk-category-name">{category.name}</span>
                        <span className="junk-category-meta">
                          {formatBytes(category.size)} • {category.file_count.toLocaleString()} {category.file_count === 1 ? 'file' : 'files'}
                        </span>
                      </div>
                      <div className="explorer-cell-chevron">›</div>
                    </div>
                  );
                })}
              </>
            )}
            {reviewCategories.length > 0 && (
              <>
                <div className="junk-section-divider">
                  <span>{formatBytes(reviewTotal)} needs review</span>
                </div>
                {reviewCategories.map((category) => {
                  const globalIndex = allCategories.indexOf(category);
                  const rowProps = getLeftRowProps(globalIndex);
                  const { isFullySelected, isPartiallySelected } = getCategorySelectionState(
                    category, selectedCategories, selectedItems
                  );
                  return (
                    <div
                      key={category.id}
                      className={`explorer-row junk-category-row ${rowProps.className}`}
                      ref={rowProps.ref}
                      onClick={() => { rowProps.onClick(); onSetActiveCategory(category.id); }}
                    >
                      <div className="explorer-cell-checkbox" onClick={(e) => e.stopPropagation()}>
                        <Checkbox
                          checked={isFullySelected}
                          indeterminate={isPartiallySelected}
                          onChange={() => handleCategoryToggle(category.id)}
                          size="sm"
                        />
                      </div>
                      <div className="explorer-cell-icon junk-category-icon">{category.icon}</div>
                      <div className="explorer-cell-info junk-category-info">
                        <span className="explorer-cell-name junk-category-name">{category.name}</span>
                        <span className="junk-category-meta">
                          {formatBytes(category.size)} • {category.file_count.toLocaleString()} {category.file_count === 1 ? 'file' : 'files'}
                        </span>
                      </div>
                      <div className="explorer-cell-chevron">›</div>
                    </div>
                  );
                })}
              </>
            )}
          </div>
        </div>

        {/* Files Column */}
        <div className="explorer-col explorer-col-right junk-files-column">
          {activeCategoryData ? (
            <>
              <div className="explorer-col-header junk-column-header">
                <div className="junk-column-title">
                  <span className="junk-column-icon">{activeCategoryData.icon}</span>
                  <h3>{activeCategoryData.name}</h3>
                </div>
                <span className="junk-column-count">
                  {activeCategoryData.file_count.toLocaleString()} {activeCategoryData.file_count === 1 ? 'file' : 'files'} • {formatBytes(activeCategoryData.size)}
                </span>
              </div>
              <p className="junk-column-description">
                {!activeCategoryData.safe_to_delete && (
                  <><strong style={{ color: 'var(--warning)' }}>Review before removing: </strong></>
                )}
                {activeCategoryData.description}
              </p>
              <div className="explorer-col-content" ref={(el) => { rightColRef.current = el; rightContainerProps.ref.current = el; }} tabIndex={rightContainerProps.tabIndex} onKeyDown={rightContainerProps.onKeyDown} onFocus={rightContainerProps.onFocus}>
                {activeCategoryData.items.length === 0 ? (
                  <EmptyState icon={<span>📭</span>} title="No items found in this category" />
                ) : (
                  activeCategoryData.items.map((item, index) => {
                    const rowProps = getRightRowProps(index);
                    const isCategorySelected = selectedCategories.has(activeCategoryData.id);
                    const isItemSelected = selectedItems.has(item.path);

                    return (
                      <div
                        key={item.path}
                        className={`explorer-row junk-file-row ${rowProps.className}`}
                        ref={rowProps.ref}
                        onClick={() => { rowProps.onClick(); onToggleItem(item.path); }}
                      >
                        <div className="explorer-cell-checkbox" onClick={(e) => e.stopPropagation()}>
                          <Checkbox
                            checked={isCategorySelected || isItemSelected}
                            onChange={() => onToggleItem(item.path)}
                            size="sm"
                          />
                        </div>
                        <div className="explorer-cell-icon junk-file-icon">
                          {item.is_directory ? <FolderIcon /> : <FileIcon />}
                        </div>
                        <div className="explorer-cell-info">
                          <span className="explorer-cell-name" title={item.path}>{item.name}</span>
                          <span className="explorer-cell-path" title={item.path}>{item.path}</span>
                        </div>
                        <div className="explorer-cell-size">{formatBytes(item.size)}</div>
                      </div>
                    );
                  })
                )}
              </div>
            </>
          ) : (
            <EmptyState icon={<span>👈</span>} title="Select a category to view files" />
          )}
        </div>
      </div>

      {/* Confirmation Modal for At-Risk Categories */}
      <Modal
        open={!!confirmCategory}
        onClose={() => setConfirmCategoryId(null)}
        title="Review Required"
        actions={
          <>
            <Button variant="secondary" onClick={() => setConfirmCategoryId(null)}>Cancel</Button>
            <Button variant="danger" onClick={confirmAtRiskSelection}>I understand, select anyway</Button>
          </>
        }
      >
        {confirmCategory && (
          <>
            <p><strong>{confirmCategory.name}</strong> contains data that may be important.</p>
            <p style={{ marginTop: '0.5rem', color: 'var(--text-secondary)' }}>{confirmCategory.description}</p>
          </>
        )}
      </Modal>
    </div>
  );
}

export default JunkScannerPage;
