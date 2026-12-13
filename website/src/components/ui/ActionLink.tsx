import type { AnchorHTMLAttributes } from 'react'
import '@vulpes/components/Button/Button.css'

// A link that looks like a Vulpes <Button>. Used for the Download and GitHub calls to action.
interface ActionLinkProps extends AnchorHTMLAttributes<HTMLAnchorElement> {
  tone?: 'primary' | 'secondary'
  size?: 'sm' | 'md' | 'lg'
}

export default function ActionLink({ tone = 'primary', size = 'md', className, children, ...anchorProps }: ActionLinkProps) {
  let classes = `action-link vulpes-button vulpes-button--${tone} vulpes-button--${size}`
  if (className) classes += ` ${className}`

  return (
    <a {...anchorProps} className={classes}>
      <span className="vulpes-button__label">{children}</span>
    </a>
  )
}
