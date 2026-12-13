import { Checkbox } from '@vulpes/index'

const FILES = [
  { icon: '💿', name: 'Xcode_15.dmg', path: '/Users/demo/Downloads/Software/installers/Xcode_15.dmg', size: '12.5 GB' },
  { icon: '🎬', name: 'beach-day.mov', path: '/Users/demo/Movies/Home Videos/Family Vacation 2024/beach-day.mov', size: '4.2 GB' },
  { icon: '🎬', name: 'hiking-trip.mov', path: '/Users/demo/Movies/Home Videos/Family Vacation 2024/hiking-trip.mov', size: '3.8 GB' },
]

const noop = () => {}

const gridOverride = { gridTemplateColumns: '45px 32px 1fr 70px' } as const

export default function LargeFilesMobilePreview() {
  return (
    <div className="app-preview-embed">
      <div className="explorer-table-header large-files-header" style={gridOverride}>
        <div className="large-files-header-checkbox">Delete</div>
        <div className="large-files-header-icon"></div>
        <div className="large-files-header-info">File</div>
        <div className="large-files-header-size">Size</div>
      </div>
      {FILES.map((file) => (
        <div key={file.name} className="explorer-row large-file-row selected" style={gridOverride}>
          <div className="explorer-cell-checkbox">
            <Checkbox checked onChange={noop} size="sm" />
          </div>
          <div className="explorer-cell-icon large-file-icon">{file.icon}</div>
          <div className="explorer-cell-info">
            <span className="explorer-cell-name">{file.name}</span>
            <span className="explorer-cell-path large-file-path">{file.path}</span>
          </div>
          <div className="large-file-size">{file.size}</div>
        </div>
      ))}
    </div>
  )
}
