import type { ReactNode } from 'react'

interface MacWindowProps {
  children: ReactNode
  className?: string
}

// A dark macOS-style window (title bar with the three window controls) around an app preview.
export default function MacWindow({ children, className }: MacWindowProps) {
  return (
    <div className={className ? `mac-window ${className}` : 'mac-window'}>
      <div className="mac-window__titlebar" aria-hidden="true">
        <span className="mac-window__control mac-window__control--close" />
        <span className="mac-window__control mac-window__control--minimize" />
        <span className="mac-window__control mac-window__control--zoom" />
      </div>
      <div className="mac-window__body">{children}</div>
    </div>
  )
}
