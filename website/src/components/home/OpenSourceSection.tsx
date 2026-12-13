import { DOWNLOAD_URL, RELEASES_URL, REPO_URL } from '../../links'
import ActionLink from '../ui/ActionLink'

export default function OpenSourceSection() {
  return (
    <section id="open-source" className="open-source site-section">
      <div className="container">
        <div className="section-header">
          <h2>Free and open source</h2>
        </div>
        <div className="open-source-card">
          <p>
            TidyFox is free under the MIT License, and the source code is on
            GitHub. No account, no license key, and it never connects to the
            internet.
          </p>
          <p className="open-source-warning">
            Clean and Delete remove the selected items permanently; they are
            not moved to the Trash. Keep a backup.
          </p>
          <div className="cta-buttons">
            <ActionLink href={DOWNLOAD_URL} size="lg">
              Download
            </ActionLink>
            <ActionLink href={REPO_URL} tone="secondary" size="lg">
              View on GitHub
            </ActionLink>
          </div>
          <p className="open-source-releases">
            <a href={RELEASES_URL}>All versions and checksums</a>
          </p>
        </div>
      </div>
    </section>
  )
}
