import { useMemo, useState, useCallback } from 'react'
import { JunkScannerPage } from '@app/components/JunkScannerPage'
import { getDemoJunkScanResult } from '@app/demoData'

export default function JunkPreview() {
  const junkResult = useMemo(() => getDemoJunkScanResult(), [])

  // Pre-select all safe categories
  const [selectedCategories, setSelectedCategories] = useState<Set<string>>(() => {
    const safe = new Set<string>()
    for (const cat of junkResult.categories) {
      if (cat.safe_to_delete && cat.items.length > 0) safe.add(cat.id)
    }
    return safe
  })
  const [selectedItems, setSelectedItems] = useState<Set<string>>(new Set())
  const [activeCategory, setActiveCategory] = useState<string | null>(
    junkResult.categories[0]?.id ?? null,
  )

  const onToggleCategory = useCallback((id: string) => {
    setSelectedCategories((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }, [])

  const onToggleItem = useCallback((path: string) => {
    setSelectedItems((prev) => {
      const next = new Set(prev)
      if (next.has(path)) next.delete(path)
      else next.add(path)
      return next
    })
  }, [])

  return (
    <div className="app-preview-embed">
      <JunkScannerPage
        junkResult={junkResult}
        selectedCategories={selectedCategories}
        selectedItems={selectedItems}
        activeCategory={activeCategory}
        onToggleCategory={onToggleCategory}
        onToggleItem={onToggleItem}
        onSetActiveCategory={setActiveCategory}
        onDelete={() => {}}
        onBack={() => {}}
        onContinue={() => {}}
        error={null}
        deleteResult={null}
        isDeleting={false}
      />
    </div>
  )
}
