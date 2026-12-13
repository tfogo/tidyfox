import { useState } from 'react';
import {
  Trash2,
  HardDrive,
  Search,
  Copy,
  FileText,
  Folder,
  Settings,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Check,
  X,
  AlertTriangle,
  Info,
  ArrowRight,
  RefreshCw,
  Eye,
  Download,
  Sparkles,
  Shield,
  Lock,
  Monitor,
  Sun,
  Moon,
  Plus,
  Minus,
  MoreHorizontal,
  ExternalLink,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { CodeBlock } from '../components/CodeBlock';

interface IconEntry {
  name: string;
  component: LucideIcon;
}

const icons: IconEntry[] = [
  { name: 'Trash2', component: Trash2 },
  { name: 'HardDrive', component: HardDrive },
  { name: 'Search', component: Search },
  { name: 'Copy', component: Copy },
  { name: 'FileText', component: FileText },
  { name: 'Folder', component: Folder },
  { name: 'Settings', component: Settings },
  { name: 'ChevronLeft', component: ChevronLeft },
  { name: 'ChevronRight', component: ChevronRight },
  { name: 'ChevronDown', component: ChevronDown },
  { name: 'Check', component: Check },
  { name: 'X', component: X },
  { name: 'AlertTriangle', component: AlertTriangle },
  { name: 'Info', component: Info },
  { name: 'ArrowRight', component: ArrowRight },
  { name: 'RefreshCw', component: RefreshCw },
  { name: 'Eye', component: Eye },
  { name: 'Download', component: Download },
  { name: 'Sparkles', component: Sparkles },
  { name: 'Shield', component: Shield },
  { name: 'Lock', component: Lock },
  { name: 'Monitor', component: Monitor },
  { name: 'Sun', component: Sun },
  { name: 'Moon', component: Moon },
  { name: 'Plus', component: Plus },
  { name: 'Minus', component: Minus },
  { name: 'MoreHorizontal', component: MoreHorizontal },
  { name: 'ExternalLink', component: ExternalLink },
];

export function IconsPage() {
  const [search, setSearch] = useState('');

  const filtered = icons.filter((icon) =>
    icon.name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div style={{ maxWidth: '960px' }}>
      <h1 style={{
        fontSize: 'var(--text-4xl)',
        fontWeight: 'var(--font-bold)',
        color: 'var(--text-primary)',
        marginBottom: '0.5rem',
      }}>Icons</h1>
      <p style={{
        fontSize: 'var(--text-md)',
        color: 'var(--text-secondary)',
        lineHeight: 'var(--leading-relaxed)',
        marginBottom: '2rem',
      }}>
        Vulpes uses <a
          href="https://lucide.dev"
          target="_blank"
          rel="noopener noreferrer"
          style={{ color: 'var(--accent)', textDecoration: 'none' }}
        >Lucide React</a> for iconography. Icons are rendered as inline SVGs at
        a default size of 16px with 1.5px stroke width to match the UI density.
      </p>

      {/* Search */}
      <div style={{ marginBottom: '1.5rem' }}>
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '0.5rem',
          padding: '0.5rem 0.75rem',
          background: 'var(--bg-secondary)',
          border: '1px solid var(--border)',
          borderRadius: 'var(--radius)',
          maxWidth: '320px',
        }}>
          <Search size={14} style={{ color: 'var(--text-muted)', flexShrink: 0 }} />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search icons..."
            style={{
              background: 'transparent',
              border: 'none',
              outline: 'none',
              color: 'var(--text-primary)',
              fontSize: 'var(--text-sm)',
              fontFamily: 'var(--font-sans)',
              width: '100%',
            }}
          />
          {search && (
            <button
              onClick={() => setSearch('')}
              style={{
                background: 'none',
                border: 'none',
                cursor: 'pointer',
                padding: 0,
                display: 'flex',
                color: 'var(--text-muted)',
              }}
            >
              <X size={14} />
            </button>
          )}
        </div>
        <div style={{
          fontSize: 'var(--text-xs)',
          color: 'var(--text-muted)',
          marginTop: '0.5rem',
        }}>
          Showing {filtered.length} of {icons.length} icons
        </div>
      </div>

      {/* Icon Grid */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fill, minmax(120px, 1fr))',
        gap: '0.5rem',
        marginBottom: '3rem',
      }}>
        {filtered.map(({ name, component: Icon }) => (
          <div
            key={name}
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '0.5rem',
              padding: '1rem 0.5rem',
              background: 'var(--bg-secondary)',
              border: '1px solid var(--border)',
              borderRadius: 'var(--radius)',
              cursor: 'default',
              transition: 'border-color var(--transition-fast)',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.borderColor = 'var(--border-medium)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.borderColor = 'var(--border)';
            }}
          >
            <Icon size={20} strokeWidth={1.5} style={{ color: 'var(--text-primary)' }} />
            <span style={{
              fontSize: 'var(--text-xs)',
              color: 'var(--text-muted)',
              fontFamily: 'var(--font-mono)',
              textAlign: 'center',
              wordBreak: 'break-all',
            }}>{name}</span>
          </div>
        ))}
      </div>

      {filtered.length === 0 && (
        <div style={{
          textAlign: 'center',
          padding: '3rem 1rem',
          color: 'var(--text-muted)',
          fontSize: 'var(--text-sm)',
        }}>
          No icons match "{search}"
        </div>
      )}

      {/* Usage */}
      <h2 style={{
        fontSize: 'var(--text-2xl)',
        fontWeight: 'var(--font-semibold)',
        color: 'var(--text-primary)',
        marginBottom: '1rem',
        paddingBottom: '0.5rem',
        borderBottom: '1px solid var(--border)',
      }}>Usage</h2>

      <CodeBlock language="tsx">{`import { Trash2, HardDrive } from 'lucide-react';

// Default size (16px) with standard stroke
<Trash2 size={16} strokeWidth={1.5} />

// Larger icon
<HardDrive size={24} strokeWidth={1.5} />

// With color token
<Trash2
  size={16}
  strokeWidth={1.5}
  style={{ color: 'var(--destructive)' }}
/>`}</CodeBlock>

      <div style={{
        marginTop: '1.5rem',
        padding: '1rem 1.25rem',
        background: 'var(--accent-subtle)',
        borderRadius: 'var(--radius)',
        border: '1px solid var(--border)',
        fontSize: 'var(--text-sm)',
        color: 'var(--text-secondary)',
        lineHeight: 'var(--leading-relaxed)',
      }}>
        <strong style={{ color: 'var(--text-primary)' }}>Guidelines:</strong>{' '}
        Use 16px icons for inline UI elements (buttons, list items). Use 20-24px for
        standalone icons or empty states. Always set <code style={{
          fontFamily: 'var(--font-mono)',
          fontSize: 'var(--text-xs)',
        }}>strokeWidth={'{1.5}'}</code> for
        visual consistency across the app.
      </div>
    </div>
  );
}
