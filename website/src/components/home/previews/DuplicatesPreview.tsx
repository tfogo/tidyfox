import { useMemo, useState, useCallback } from 'react'
import { DuplicatesPage } from '@app/components/DuplicatesPage'
import { getDemoDuplicateScanResult } from '@app/demoData'

type SelectableStrategy = 'all' | 'newest' | 'oldest'

export default function DuplicatesPreview() {
  const duplicatesResult = useMemo(() => getDemoDuplicateScanResult(), [])

  const [selectedDuplicates, setSelectedDuplicates] = useState<Set<string>>(new Set())
  const [activeGroup, setActiveGroup] = useState<string | null>(
    duplicatesResult.groups[0]?.id ?? null,
  )

  const onToggleDuplicate = useCallback((path: string) => {
    setSelectedDuplicates((prev) => {
      const next = new Set(prev)
      if (next.has(path)) next.delete(path)
      else next.add(path)
      return next
    })
  }, [])

  const applyStrategy = useCallback(
    (groups: typeof duplicatesResult.groups, strategy: SelectableStrategy) => {
      setSelectedDuplicates((prev) => {
        const next = new Set(prev)
        for (const group of groups) {
          const sorted = [...group.files].sort(
            (a, b) => a.date_added_timestamp - b.date_added_timestamp,
          )
          if (strategy === 'all') {
            for (const f of sorted) next.delete(f.path)
          } else if (strategy === 'newest') {
            // Keep newest = select all except newest for deletion
            for (let i = 0; i < sorted.length - 1; i++) next.add(sorted[i].path)
            next.delete(sorted[sorted.length - 1].path)
          } else if (strategy === 'oldest') {
            // Keep oldest = select all except oldest for deletion
            next.delete(sorted[0].path)
            for (let i = 1; i < sorted.length; i++) next.add(sorted[i].path)
          }
        }
        return next
      })
    },
    [],
  )

  const onSelectAllByStrategy = useCallback(
    (strategy: SelectableStrategy) => applyStrategy(duplicatesResult.groups, strategy),
    [duplicatesResult.groups, applyStrategy],
  )

  const onSelectGroupByStrategy = useCallback(
    (groupId: string, strategy: SelectableStrategy) => {
      const group = duplicatesResult.groups.find((g) => g.id === groupId)
      if (group) applyStrategy([group], strategy)
    },
    [duplicatesResult.groups, applyStrategy],
  )

  return (
    <div className="app-preview-embed">
      <DuplicatesPage
        duplicatesResult={duplicatesResult}
        selectedDuplicates={selectedDuplicates}
        activeGroup={activeGroup}
        onToggleDuplicate={onToggleDuplicate}
        onSetActiveGroup={setActiveGroup}
        onSelectAllByStrategy={onSelectAllByStrategy}
        onSelectGroupByStrategy={onSelectGroupByStrategy}
        onBack={() => {}}
        onContinue={() => {}}
        error={null}
        deleteResult={null}
      />
    </div>
  )
}
