import type { ReactNode } from 'react';
import { Header } from './Header';
import { Sidebar } from './Sidebar';
import './DocsLayout.css';

interface DocsLayoutProps {
  children: ReactNode;
  currentPage: string;
  onNavigate: (page: string) => void;
}

export function DocsLayout({ children, currentPage, onNavigate }: DocsLayoutProps) {
  return (
    <div className="docs-layout">
      <Header />
      <Sidebar currentPage={currentPage} onNavigate={onNavigate} />
      <main className="docs-layout__content">
        {children}
      </main>
    </div>
  );
}
