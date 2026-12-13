import { Link } from 'react-router-dom'
import { TidyFoxLogo } from '@vulpes/index'
import '@vulpes/components/TidyFoxLogo/TidyFoxLogo.css'
import { DOWNLOAD_URL, REPO_URL } from '../../links'
import ActionLink from '../ui/ActionLink'

export default function Navbar() {
  return (
    <nav className="site-nav">
      <div className="nav-container">
        <Link to="/" className="nav-logo">
          <TidyFoxLogo size={28} />
          <span>TidyFox</span>
        </Link>
        <div className="nav-links">
          <a href="#features">Features</a>
          <a href="#faq">FAQ</a>
          <ActionLink href={DOWNLOAD_URL} size="sm">
            Download
          </ActionLink>
          <ActionLink href={REPO_URL} tone="secondary" size="sm">
            View on GitHub
          </ActionLink>
        </div>
      </div>
    </nav>
  )
}
