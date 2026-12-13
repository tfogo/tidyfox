import { ComponentPreview } from '../components/ComponentPreview';
import { PropsTable } from '../components/PropsTable';
import { CodeBlock } from '../components/CodeBlock';
import { Button } from '../../lib/components/Button';

export function ButtonPage() {
  return (
    <div style={{ maxWidth: '960px' }}>
      <h1 style={{
        fontSize: 'var(--text-4xl)',
        fontWeight: 'var(--font-bold)',
        color: 'var(--text-primary)',
        marginBottom: '0.5rem',
      }}>Button</h1>
      <p style={{
        fontSize: 'var(--text-md)',
        color: 'var(--text-secondary)',
        lineHeight: 'var(--leading-relaxed)',
        marginBottom: '2rem',
      }}>
        Buttons trigger actions. Use the appropriate variant and size for the context.
      </p>

      <section style={{ marginBottom: '2.5rem' }}>
        <h2 style={{
          fontSize: 'var(--text-2xl)',
          fontWeight: 'var(--font-semibold)',
          color: 'var(--text-primary)',
          marginBottom: '1rem',
        }}>Variants</h2>
        <ComponentPreview>
          <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', alignItems: 'center' }}>
            <Button variant="primary">Primary</Button>
            <Button variant="secondary">Secondary</Button>
            <Button variant="danger">Danger</Button>
            <Button variant="ghost">Ghost</Button>
          </div>
        </ComponentPreview>
        <CodeBlock code={`<Button variant="primary">Primary</Button>
<Button variant="secondary">Secondary</Button>
<Button variant="danger">Danger</Button>
<Button variant="ghost">Ghost</Button>`} />
      </section>

      <section style={{ marginBottom: '2.5rem' }}>
        <h2 style={{
          fontSize: 'var(--text-2xl)',
          fontWeight: 'var(--font-semibold)',
          color: 'var(--text-primary)',
          marginBottom: '1rem',
        }}>Sizes</h2>
        <ComponentPreview>
          <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
            <Button size="sm">Small</Button>
            <Button size="md">Medium</Button>
            <Button size="lg">Large</Button>
          </div>
        </ComponentPreview>
        <CodeBlock code={`<Button size="sm">Small</Button>
<Button size="md">Medium</Button>
<Button size="lg">Large</Button>`} />
      </section>

      <section style={{ marginBottom: '2.5rem' }}>
        <h2 style={{
          fontSize: 'var(--text-2xl)',
          fontWeight: 'var(--font-semibold)',
          color: 'var(--text-primary)',
          marginBottom: '1rem',
        }}>States</h2>
        <ComponentPreview>
          <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
            <Button disabled>Disabled</Button>
            <Button loading>Loading</Button>
            <Button fullWidth>Full Width</Button>
          </div>
        </ComponentPreview>
        <CodeBlock code={`<Button disabled>Disabled</Button>
<Button loading>Loading</Button>
<Button fullWidth>Full Width</Button>`} />
      </section>

      <section style={{ marginBottom: '2.5rem' }}>
        <h2 style={{
          fontSize: 'var(--text-2xl)',
          fontWeight: 'var(--font-semibold)',
          color: 'var(--text-primary)',
          marginBottom: '1rem',
        }}>With Icon</h2>
        <ComponentPreview>
          <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
            <Button icon={<span>+</span>}>Add Item</Button>
            <Button variant="danger" icon={<span>&times;</span>}>Delete</Button>
          </div>
        </ComponentPreview>
        <CodeBlock code={`<Button icon={<PlusIcon />}>Add Item</Button>
<Button variant="danger" icon={<TrashIcon />}>Delete</Button>`} />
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
            { name: 'variant', type: "'primary' | 'secondary' | 'danger' | 'ghost'", default: "'primary'", description: 'Visual style of the button' },
            { name: 'size', type: "'sm' | 'md' | 'lg'", default: "'md'", description: 'Size of the button' },
            { name: 'icon', type: 'ReactNode', default: '—', description: 'Icon element displayed before the label' },
            { name: 'fullWidth', type: 'boolean', default: 'false', description: 'Whether the button takes full width' },
            { name: 'loading', type: 'boolean', default: 'false', description: 'Shows a spinner and disables the button' },
            { name: 'disabled', type: 'boolean', default: 'false', description: 'Disables the button' },
            { name: 'children', type: 'ReactNode', default: '—', description: 'Button label content' },
            { name: 'className', type: 'string', default: '—', description: 'Additional CSS class' },
          ]}
        />
      </section>
    </div>
  );
}
