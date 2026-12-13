import { useState } from 'react';
import { ComponentPreview } from '../components/ComponentPreview';
import { PropsTable } from '../components/PropsTable';
import { CodeBlock } from '../components/CodeBlock';
import { Banner } from '../../lib/components/Banner';

export function BannerPage() {
  const [showDismissible, setShowDismissible] = useState(true);

  return (
    <div style={{ maxWidth: '960px' }}>
      <h1 style={{
        fontSize: 'var(--text-4xl)',
        fontWeight: 'var(--font-bold)',
        color: 'var(--text-primary)',
        marginBottom: '0.5rem',
      }}>Banner</h1>
      <p style={{
        fontSize: 'var(--text-md)',
        color: 'var(--text-secondary)',
        lineHeight: 'var(--leading-relaxed)',
        marginBottom: '2rem',
      }}>
        Contextual messages that inform users about status, outcomes, or important information.
        Available in success, warning, error, and info variants.
      </p>

      <ComponentPreview title="Variants">
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          <Banner variant="success" title="Scan complete" details="12 junk files found totaling 2.3 GB" />
          <Banner variant="warning" title="Low disk space" details="Less than 5 GB remaining on Macintosh HD" />
          <Banner variant="error" title="Scan failed" details="Could not access /Library directory" />
          <Banner variant="info" title="Tip" details="Enable Full Disk Access for a more thorough scan" />
        </div>
      </ComponentPreview>

      <ComponentPreview title="Title Only">
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          <Banner variant="success" title="Files deleted successfully" />
          <Banner variant="info" title="Update available" />
        </div>
      </ComponentPreview>

      <ComponentPreview title="Dismissible">
        {showDismissible ? (
          <Banner
            variant="info"
            title="New feature available"
            details="Try the new disk explorer for a visual breakdown of your storage."
            dismissible
            onDismiss={() => setShowDismissible(false)}
          />
        ) : (
          <button
            style={{
              background: 'none',
              border: '1px solid var(--border)',
              borderRadius: 'var(--radius)',
              color: 'var(--text-secondary)',
              padding: '0.5rem 1rem',
              cursor: 'pointer',
              fontFamily: 'inherit',
            }}
            onClick={() => setShowDismissible(true)}
          >
            Show banner again
          </button>
        )}
      </ComponentPreview>

      <h2 style={{
        fontSize: 'var(--text-2xl)',
        fontWeight: 'var(--font-semibold)',
        color: 'var(--text-primary)',
        marginTop: '2.5rem',
        marginBottom: '1rem',
      }}>Usage</h2>
      <CodeBlock language="tsx" code={`import { Banner } from '@vulpes/components/Banner';

<Banner
  variant="success"
  title="Scan complete"
  details="12 junk files found totaling 2.3 GB"
/>

<Banner
  variant="warning"
  title="Low disk space"
  dismissible
  onDismiss={() => setVisible(false)}
/>`} />

      <h2 style={{
        fontSize: 'var(--text-2xl)',
        fontWeight: 'var(--font-semibold)',
        color: 'var(--text-primary)',
        marginTop: '2.5rem',
        marginBottom: '1rem',
      }}>Props</h2>
      <PropsTable props={[
        { name: 'variant', type: "'success' | 'warning' | 'error' | 'info'", description: 'Visual style and icon of the banner' },
        { name: 'title', type: 'string', description: 'Primary message text' },
        { name: 'details', type: 'string', description: 'Optional secondary description' },
        { name: 'dismissible', type: 'boolean', default: 'false', description: 'Show a dismiss button' },
        { name: 'onDismiss', type: '() => void', description: 'Called when dismiss button is clicked' },
        { name: 'children', type: 'ReactNode', description: 'Custom content instead of details' },
      ]} />
    </div>
  );
}
