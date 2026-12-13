import { useMemo } from 'react'
import { Treemap } from '@app/components/Treemap'
import { getDemoDiskExplorerResult } from '@app/demoData'

const ignore = () => {}

// The hero's background: the demo disk drawn twice by the app's own Treemap.
// The "dim" copy is greyed out; the "lit" copy keeps its colours but only
// shows through a soft circle that follows the pointer (see hero.css).
export default function HeroBackdrop() {
  const disk = useMemo(() => getDemoDiskExplorerResult().root, [])

  return (
    <div className="hero-backdrop" aria-hidden="true">
      {(['dim', 'lit'] as const).map((layer) => (
        <div key={layer} className={`hero-backdrop__map hero-backdrop__map--${layer}`}>
          <Treemap
            root={disk}
            selectedPath={disk.path}
            onNodeClick={ignore}
            onNodeHover={ignore}
            onNodeUnhover={ignore}
          />
        </div>
      ))}
    </div>
  )
}
