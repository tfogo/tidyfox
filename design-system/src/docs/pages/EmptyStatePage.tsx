import { ComponentPreview } from '../components/ComponentPreview';
import { PropsTable } from '../components/PropsTable';
import { CodeBlock } from '../components/CodeBlock';
import { EmptyState } from '../../lib/components/EmptyState';

export function EmptyStatePage() {
  return (
    <div style={{ maxWidth: '960px' }}>
      <h1 style={{
        fontSize: 'var(--text-4xl)',
        fontWeight: 'var(--font-bold)',
        color: 'var(--text-primary)',
        marginBottom: '0.5rem',
      }}>EmptyState</h1>
      <p style={{
        fontSize: 'var(--text-md)',
        color: 'var(--text-secondary)',
        lineHeight: 'var(--leading-relaxed)',
        marginBottom: '2rem',
      }}>
        A centered placeholder shown when a list or view has no content. Includes
        an icon, title, and optional description to guide the user.
      </p>

      <section style={{ marginBottom: '2.5rem' }}>
        <h2 style={{
          fontSize: 'var(--text-2xl)',
          fontWeight: 'var(--font-semibold)',
          color: 'var(--text-primary)',
          marginBottom: '1rem',
        }}>Default</h2>
        <ComponentPreview>
          <EmptyState
            icon={<span>🧹</span>}
            title="No junk files found"
            description="Your system is clean. TidyFox didn't find any unnecessary files to remove."
          />
        </ComponentPreview>
        <CodeBlock
          language="tsx"
          code={`<EmptyState
  icon={<span>🧹</span>}
  title="No junk files found"
  description="Your system is clean. TidyFox didn't find any unnecessary files to remove."
/>`}
        />
      </section>

      <section style={{ marginBottom: '2.5rem' }}>
        <h2 style={{
          fontSize: 'var(--text-2xl)',
          fontWeight: 'var(--font-semibold)',
          color: 'var(--text-primary)',
          marginBottom: '1rem',
        }}>Without Description</h2>
        <ComponentPreview>
          <EmptyState
            icon={<span>📂</span>}
            title="No files to display"
          />
        </ComponentPreview>
        <CodeBlock
          language="tsx"
          code={`<EmptyState
  icon={<span>📂</span>}
  title="No files to display"
/>`}
        />
      </section>

      <section style={{ marginBottom: '2.5rem' }}>
        <h2 style={{
          fontSize: 'var(--text-2xl)',
          fontWeight: 'var(--font-semibold)',
          color: 'var(--text-primary)',
          marginBottom: '1rem',
        }}>Without Icon</h2>
        <ComponentPreview>
          <EmptyState
            title="No duplicates detected"
            description="All files in the scanned directories are unique."
          />
        </ComponentPreview>
        <CodeBlock
          language="tsx"
          code={`<EmptyState
  title="No duplicates detected"
  description="All files in the scanned directories are unique."
/>`}
        />
      </section>

      <section style={{ marginBottom: '2.5rem' }}>
        <h2 style={{
          fontSize: 'var(--text-2xl)',
          fontWeight: 'var(--font-semibold)',
          color: 'var(--text-primary)',
          marginBottom: '1rem',
        }}>Large Files Context</h2>
        <ComponentPreview>
          <EmptyState
            icon={<span>🎉</span>}
            title="No large files found"
            description="There are no files larger than the configured threshold on your disk."
          />
        </ComponentPreview>
      </section>

      <section>
        <h2 style={{
          fontSize: 'var(--text-2xl)',
          fontWeight: 'var(--font-semibold)',
          color: 'var(--text-primary)',
          marginBottom: '1rem',
        }}>Props</h2>
        <PropsTable
          props={[
            { name: 'icon', type: 'ReactNode', description: 'Large icon displayed above the title' },
            { name: 'title', type: 'string', description: 'Main heading text (required)' },
            { name: 'description', type: 'string', description: 'Supporting description text below the title' },
            { name: 'className', type: 'string', description: 'Additional CSS class names' },
          ]}
        />
      </section>
    </div>
  );
}
