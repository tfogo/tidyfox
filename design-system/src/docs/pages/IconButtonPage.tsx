import { ComponentPreview } from '../components/ComponentPreview';
import { PropsTable } from '../components/PropsTable';
import { CodeBlock } from '../components/CodeBlock';
import { IconButton } from '../../lib/components/IconButton';

export function IconButtonPage() {
  return (
    <div style={{ maxWidth: '960px' }}>
      <h1 style={{
        fontSize: 'var(--text-4xl)',
        fontWeight: 'var(--font-bold)',
        color: 'var(--text-primary)',
        marginBottom: '0.5rem',
      }}>IconButton</h1>
      <p style={{
        fontSize: 'var(--text-md)',
        color: 'var(--text-secondary)',
        lineHeight: 'var(--leading-relaxed)',
        marginBottom: '2rem',
      }}>
        A compact button that displays only an icon. Supports multiple sizes and
        variants, with a native tooltip via the title attribute. Ideal for toolbars,
        row actions, and settings controls.
      </p>

      <section style={{ marginBottom: '2.5rem' }}>
        <h2 style={{
          fontSize: 'var(--text-2xl)',
          fontWeight: 'var(--font-semibold)',
          color: 'var(--text-primary)',
          marginBottom: '1rem',
        }}>Variants</h2>
        <ComponentPreview>
          <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
            <IconButton icon={<span>⚙️</span>} tooltip="Settings" variant="default" />
            <IconButton icon={<span>⚙️</span>} tooltip="Settings" variant="ghost" />
          </div>
        </ComponentPreview>
        <CodeBlock
          language="tsx"
          code={`<IconButton icon={<span>⚙️</span>} tooltip="Settings" variant="default" />
<IconButton icon={<span>⚙️</span>} tooltip="Settings" variant="ghost" />`}
        />
      </section>

      <section style={{ marginBottom: '2.5rem' }}>
        <h2 style={{
          fontSize: 'var(--text-2xl)',
          fontWeight: 'var(--font-semibold)',
          color: 'var(--text-primary)',
          marginBottom: '1rem',
        }}>Sizes</h2>
        <ComponentPreview>
          <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
            <IconButton icon={<span>✕</span>} tooltip="Close" size="sm" />
            <IconButton icon={<span>✕</span>} tooltip="Close" size="md" />
            <IconButton icon={<span>✕</span>} tooltip="Close" size="lg" />
          </div>
        </ComponentPreview>
        <CodeBlock
          language="tsx"
          code={`<IconButton icon={<span>✕</span>} tooltip="Close" size="sm" />
<IconButton icon={<span>✕</span>} tooltip="Close" size="md" />
<IconButton icon={<span>✕</span>} tooltip="Close" size="lg" />`}
        />
      </section>

      <section style={{ marginBottom: '2.5rem' }}>
        <h2 style={{
          fontSize: 'var(--text-2xl)',
          fontWeight: 'var(--font-semibold)',
          color: 'var(--text-primary)',
          marginBottom: '1rem',
        }}>Disabled</h2>
        <ComponentPreview>
          <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
            <IconButton icon={<span>🗑️</span>} tooltip="Delete" disabled />
            <IconButton icon={<span>🗑️</span>} tooltip="Delete" variant="ghost" disabled />
          </div>
        </ComponentPreview>
        <CodeBlock
          language="tsx"
          code={`<IconButton icon={<span>🗑️</span>} tooltip="Delete" disabled />
<IconButton icon={<span>🗑️</span>} tooltip="Delete" variant="ghost" disabled />`}
        />
      </section>

      <section style={{ marginBottom: '2.5rem' }}>
        <h2 style={{
          fontSize: 'var(--text-2xl)',
          fontWeight: 'var(--font-semibold)',
          color: 'var(--text-primary)',
          marginBottom: '1rem',
        }}>Ghost in Toolbar</h2>
        <ComponentPreview>
          <div style={{
            display: 'flex',
            gap: '0.25rem',
            padding: '0.5rem',
            background: 'var(--bg-secondary)',
            borderRadius: 'var(--radius)',
            width: 'fit-content',
          }}>
            <IconButton icon={<span>📋</span>} tooltip="Copy" size="sm" variant="ghost" />
            <IconButton icon={<span>📁</span>} tooltip="Open" size="sm" variant="ghost" />
            <IconButton icon={<span>🔍</span>} tooltip="Search" size="sm" variant="ghost" />
            <IconButton icon={<span>✕</span>} tooltip="Close" size="sm" variant="ghost" />
          </div>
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
            { name: 'icon', type: 'ReactNode', description: 'Icon element to display (required)' },
            { name: 'onClick', type: '() => void', description: 'Click handler' },
            { name: 'tooltip', type: 'string', description: 'Tooltip text (uses native title attribute)' },
            { name: 'size', type: "'sm' | 'md' | 'lg'", default: "'md'", description: 'Button size (28px, 36px, 44px)' },
            { name: 'variant', type: "'default' | 'ghost'", default: "'default'", description: 'Visual variant. Default has a border, ghost is borderless.' },
            { name: 'disabled', type: 'boolean', default: 'false', description: 'Disable the button' },
            { name: 'className', type: 'string', description: 'Additional CSS class names' },
          ]}
        />
      </section>
    </div>
  );
}
