import { useRef, useState, type ComponentType, type KeyboardEvent } from 'react'
import DiskExplorerPreview from './previews/DiskExplorerPreview'
import JunkPreview from './previews/JunkPreview'
import DuplicatesPreview from './previews/DuplicatesPreview'
import LargeFilesPreview from './previews/LargeFilesPreview'
import DiskExplorerMobilePreview from './previews/DiskExplorerMobilePreview'
import DiskExplorerCleanupMobilePreview from './previews/DiskExplorerCleanupMobilePreview'
import JunkMobilePreview from './previews/JunkMobilePreview'
import DuplicatesMobilePreview from './previews/DuplicatesMobilePreview'
import LargeFilesMobilePreview from './previews/LargeFilesMobilePreview'
import MacWindow from './MacWindow'

type Screen = 'disk-explorer' | 'junk' | 'duplicates' | 'large-files'

interface Feature {
  id: string
  name: string
  summary: string
  // Which app screen the desktop window shows for this feature
  screen: Screen
  // Phone-sized preview for the stacked mobile layout
  Mobile: ComponentType
}

const FEATURES: Feature[] = [
  {
    id: 'disk-explorer',
    name: 'Disk Explorer',
    summary:
      'Visualize your storage as an interactive treemap to see what’s taking up the most space on your Mac.',
    screen: 'disk-explorer',
    Mobile: DiskExplorerMobilePreview,
  },
  {
    id: 'select-delete',
    name: 'Select & Delete',
    summary:
      'Click any block to explore deeper. Select all the files you want to delete to clean up your disk easily.',
    screen: 'disk-explorer',
    Mobile: DiskExplorerCleanupMobilePreview,
  },
  {
    id: 'junk',
    name: 'Junk Files',
    summary:
      'Find app caches, Xcode build data, Docker images, unused installers, and more — with a clear view of what’s safe to remove.',
    screen: 'junk',
    Mobile: JunkMobilePreview,
  },
  {
    id: 'duplicates',
    name: 'Duplicates',
    summary:
      'Downloaded the same file twice? Copied photos between folders? TidyFox finds exact duplicates no matter where they’re hiding.',
    screen: 'duplicates',
    Mobile: DuplicatesMobilePreview,
  },
  {
    id: 'large-files',
    name: 'Large Files',
    summary:
      'Old installers, forgotten downloads, huge videos you already watched. See your largest files ranked by size and reclaim space fast.',
    screen: 'large-files',
    Mobile: LargeFilesMobilePreview,
  },
]

const SCREENS: Screen[] = ['disk-explorer', 'junk', 'duplicates', 'large-files']

const PANEL_ID = 'feature-tour-panel'
const tabId = (feature: Feature) => `feature-tour-tab-${feature.id}`

function ScreenPreview({ screen, marking }: { screen: Screen; marking: boolean }) {
  switch (screen) {
    case 'disk-explorer':
      return <DiskExplorerPreview showDeletion={marking} />
    case 'junk':
      return <JunkPreview />
    case 'duplicates':
      return <DuplicatesPreview />
    case 'large-files':
      return <LargeFilesPreview />
  }
}

// Desktop: a row of tabs above a window that shows the live app preview for the chosen tab.
// Narrow screens: every feature stacked, each with its phone-sized preview.
export default function FeatureTour() {
  const [selected, setSelected] = useState(0)
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([])
  const feature = FEATURES[selected]

  function choose(index: number, moveFocus: boolean) {
    const wrapped = (index + FEATURES.length) % FEATURES.length
    setSelected(wrapped)
    if (moveFocus) tabRefs.current[wrapped]?.focus()
  }

  // Arrow keys, Home and End move between tabs (WAI-ARIA tabs pattern)
  function handleTabKeys(event: KeyboardEvent<HTMLButtonElement>) {
    const targets: Record<string, number> = {
      ArrowRight: selected + 1,
      ArrowLeft: selected - 1,
      Home: 0,
      End: FEATURES.length - 1,
    }
    if (targets[event.key] === undefined) return
    event.preventDefault()
    choose(targets[event.key], true)
  }

  return (
    <section id="features" className="feature-tour site-section">
      <div className="container">
        <h2 className="visually-hidden">Features</h2>

        <div className="feature-tour__desktop">
          <div className="feature-tour__tabs" role="tablist" aria-label="TidyFox features">
            {FEATURES.map((item, index) => (
              <button
                key={item.id}
                ref={(element) => {
                  tabRefs.current[index] = element
                }}
                id={tabId(item)}
                type="button"
                role="tab"
                className="feature-tour__tab"
                aria-selected={index === selected}
                aria-controls={PANEL_ID}
                tabIndex={index === selected ? 0 : -1}
                onClick={() => choose(index, false)}
                onKeyDown={handleTabKeys}
              >
                {item.name}
              </button>
            ))}
          </div>

          <div id={PANEL_ID} role="tabpanel" aria-labelledby={tabId(feature)}>
            <p className="feature-tour__summary">{feature.summary}</p>
            <MacWindow className="feature-tour__window">
              <div className="feature-tour__stage">
                {SCREENS.map((screen) => {
                  const shown = screen === feature.screen
                  return (
                    <div
                      key={screen}
                      className="feature-tour__screen"
                      data-shown={shown || undefined}
                      inert={!shown}
                    >
                      <ScreenPreview screen={screen} marking={feature.id === 'select-delete'} />
                    </div>
                  )
                })}
              </div>
            </MacWindow>
          </div>
        </div>

        <div className="feature-tour__stack">
          {FEATURES.map(({ id, name, summary, Mobile }) => (
            <article key={id} className="feature-tour__card">
              <h3>{name}</h3>
              <p>{summary}</p>
              <div className="feature-tour__phone">
                <Mobile />
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}
