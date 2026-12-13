import { useMemo, useState, useCallback } from 'react'
import { LargeFilesPage } from '@app/components/LargeFilesPage'
import { getDemoLargeFilesResult } from '@app/demoData'

export default function LargeFilesPreview() {
  const largeFilesResult = useMemo(() => getDemoLargeFilesResult(), [])

  // Pre-select first 3 files
  const [selectedFiles, setSelectedFiles] = useState<Set<string>>(() => {
    const paths = new Set<string>()
    for (let i = 0; i < Math.min(3, largeFilesResult.files.length); i++) {
      paths.add(largeFilesResult.files[i].path)
    }
    return paths
  })

  const onToggleFile = useCallback((path: string) => {
    setSelectedFiles((prev) => {
      const next = new Set(prev)
      if (next.has(path)) next.delete(path)
      else next.add(path)
      return next
    })
  }, [])

  return (
    <div className="app-preview-embed">
      <LargeFilesPage
        largeFilesResult={largeFilesResult}
        selectedFiles={selectedFiles}
        onToggleFile={onToggleFile}
        onBack={() => {}}
        onContinue={() => {}}
        error={null}
        deleteResult={null}
      />
    </div>
  )
}
