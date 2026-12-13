import { Checkbox, Badge } from '@vulpes/index'

const noop = () => {}

const gridOverride = { gridTemplateColumns: '45px 1fr 90px' } as const

export default function DuplicatesMobilePreview() {
  return (
    <div className="app-preview-embed">
      <div className="duplicates-column-header">
        <div className="duplicates-column-title">
          <h3>IMG_5189.jpg</h3>
        </div>
        <div className="duplicates-column-stats">
          <span className="duplicates-file-size-badge">4.2 MB</span>
          <span className="duplicates-column-count">2 copies</span>
        </div>
      </div>
      <div className="explorer-table-header duplicates-files-header" style={gridOverride}>
        <div className="duplicates-files-header-checkbox">Delete</div>
        <div className="duplicates-files-header-info">File</div>
        <div className="duplicates-files-header-date">Date Added</div>
      </div>
      <div className="explorer-row duplicates-file-row oldest" style={gridOverride}>
        <div className="explorer-cell-checkbox">
          <Checkbox checked onChange={noop} size="sm" />
        </div>
        <div className="explorer-cell-info duplicates-file-info">
          <div className="explorer-cell-name duplicates-file-name">
            <span className="explorer-cell-name-text">IMG_5189.jpg</span>
            <Badge variant="accent" size="sm">Oldest</Badge>
          </div>
          <span className="explorer-cell-path duplicates-file-path">/Users/demo/Pictures/Photos Library.photoslibrary/originals/IMG_5189.jpg</span>
        </div>
        <div className="explorer-cell-date">2026-02-08</div>
      </div>
      <div className="explorer-row duplicates-file-row newest" style={gridOverride}>
        <div className="explorer-cell-checkbox">
          <Checkbox checked={false} onChange={noop} size="sm" />
        </div>
        <div className="explorer-cell-info duplicates-file-info">
          <div className="explorer-cell-name duplicates-file-name">
            <span className="explorer-cell-name-text">IMG_5189(1).jpg</span>
            <Badge variant="success" size="sm">Newest</Badge>
          </div>
          <span className="explorer-cell-path duplicates-file-path">/Users/demo/Desktop/IMG_5189(1).jpg</span>
        </div>
        <div className="explorer-cell-date">2026-03-15</div>
      </div>
    </div>
  )
}
