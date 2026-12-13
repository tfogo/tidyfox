import { Checkbox } from '@vulpes/index'

const CATEGORIES = [
  { icon: '🗄️', name: 'User Cache Files', size: '13.1 GB', count: '9,912 files' },
  { icon: '🔨', name: 'Xcode Developer Data', size: '10.9 GB', count: '6,500 files' },
  { icon: '🗑️', name: 'Trash', size: '7.9 GB', count: '281 files' },
  { icon: '🐳', name: 'Docker', size: '13.1 GB', count: '20 files' },
]

const noop = () => {}

export default function JunkMobilePreview() {
  return (
    <div className="app-preview-embed">
      {CATEGORIES.map((cat) => (
        <div key={cat.name} className="explorer-row junk-category-row">
          <div className="explorer-cell-checkbox">
            <Checkbox checked onChange={noop} size="sm" />
          </div>
          <div className="explorer-cell-icon junk-category-icon">{cat.icon}</div>
          <div className="explorer-cell-info junk-category-info">
            <span className="explorer-cell-name junk-category-name">{cat.name}</span>
            <span className="junk-category-meta">
              {cat.size} • {cat.count}
            </span>
          </div>
          <div className="explorer-cell-chevron">›</div>
        </div>
      ))}
    </div>
  )
}
