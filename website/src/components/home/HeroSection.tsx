import type { PointerEvent } from 'react'
import { DOWNLOAD_URL, REPO_URL } from '../../links'
import ActionLink from '../ui/ActionLink'
import HeroBackdrop from './HeroBackdrop'

// Move the backdrop's spotlight to the mouse pointer (touch and pen don't get one).
function followPointer(event: PointerEvent<HTMLElement>) {
  if (event.pointerType !== 'mouse') return
  const hero = event.currentTarget
  const bounds = hero.getBoundingClientRect()
  hero.style.setProperty('--spot-x', `${Math.round(event.clientX - bounds.left)}px`)
  hero.style.setProperty('--spot-y', `${Math.round(event.clientY - bounds.top)}px`)
  hero.dataset.spotlight = 'on'
}

function hideSpotlight(event: PointerEvent<HTMLElement>) {
  delete event.currentTarget.dataset.spotlight
}

export default function HeroSection() {
  return (
    <section className="hero site-section" onPointerMove={followPointer} onPointerLeave={hideSpotlight}>
      <HeroBackdrop />
      <div className="hero-content">
        <h1>Reclaim your disk space</h1>
        <p className="hero-lede">
          Map your entire disk, find junk files, spot duplicates, and reclaim
          gigabytes. Free and open source. No account, no license key, no
          analytics.
        </p>
        <div className="hero-actions">
          <ActionLink href={DOWNLOAD_URL} size="lg">
            Download
          </ActionLink>
          <ActionLink href={REPO_URL} tone="secondary" size="lg">
            View on GitHub
          </ActionLink>
        </div>
      </div>
    </section>
  )
}
