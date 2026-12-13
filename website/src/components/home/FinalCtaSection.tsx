import { DOWNLOAD_URL, REPO_URL } from '../../links'
import ActionLink from '../ui/ActionLink'

export default function FinalCtaSection() {
  return (
    <section className="final-cta site-section">
      <div className="container">
        <h2>Ready to Reclaim Your Disk Space?</h2>
        <p>Download TidyFox. It's free and open source.</p>
        <div className="cta-buttons">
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
