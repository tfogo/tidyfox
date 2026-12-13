import { TidyFoxLogo } from '@vulpes/index'
import '@vulpes/components/TidyFoxLogo/TidyFoxLogo.css'
import { REPO_URL } from '../../links'

export default function Footer() {
  return (
    <footer>
      <div className="footer-content">
        <div className="footer-brand">
          <TidyFoxLogo size={28} />
          <p>
            Made with{' '}
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="#e53e3e"
              stroke="none"
              style={{ verticalAlign: 'middle' }}
            >
              <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
            </svg>{' '}
            for Mac users
          </p>
        </div>
        <div className="footer-links">
          <a href={REPO_URL}>GitHub</a>
        </div>
      </div>
      <div className="footer-bottom">
        <p>
          &copy; 2026 Tim Fogarty. TidyFox is free and open source under the
          MIT License.
        </p>
      </div>
    </footer>
  )
}
