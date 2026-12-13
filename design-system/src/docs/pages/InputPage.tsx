import { ComponentPreview } from '../components/ComponentPreview';
import { PropsTable } from '../components/PropsTable';
import { CodeBlock } from '../components/CodeBlock';
import { Input } from '../../lib/components/Input';

export function InputPage() {
  return (
    <div style={{ maxWidth: '960px' }}>
      <h1 style={{
        fontSize: 'var(--text-4xl)',
        fontWeight: 'var(--font-bold)',
        color: 'var(--text-primary)',
        marginBottom: '0.5rem',
      }}>Input</h1>
      <p style={{
        fontSize: 'var(--text-md)',
        color: 'var(--text-secondary)',
        lineHeight: 'var(--leading-relaxed)',
        marginBottom: '2rem',
      }}>
        A styled text input field with size and monospace variants.
      </p>

      <section style={{ marginBottom: '2.5rem' }}>
        <h2 style={{
          fontSize: 'var(--text-2xl)',
          fontWeight: 'var(--font-semibold)',
          color: 'var(--text-primary)',
          marginBottom: '1rem',
        }}>Default</h2>
        <ComponentPreview>
          <div style={{ maxWidth: '320px' }}>
            <Input placeholder="Enter text..." />
          </div>
        </ComponentPreview>
        <CodeBlock code={`<Input placeholder="Enter text..." />`} />
      </section>

      <section style={{ marginBottom: '2.5rem' }}>
        <h2 style={{
          fontSize: 'var(--text-2xl)',
          fontWeight: 'var(--font-semibold)',
          color: 'var(--text-primary)',
          marginBottom: '1rem',
        }}>Sizes</h2>
        <ComponentPreview>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', maxWidth: '320px' }}>
            <Input size="sm" placeholder="Small input" />
            <Input size="md" placeholder="Medium input" />
          </div>
        </ComponentPreview>
        <CodeBlock code={`<Input size="sm" placeholder="Small input" />
<Input size="md" placeholder="Medium input" />`} />
      </section>

      <section style={{ marginBottom: '2.5rem' }}>
        <h2 style={{
          fontSize: 'var(--text-2xl)',
          fontWeight: 'var(--font-semibold)',
          color: 'var(--text-primary)',
          marginBottom: '1rem',
        }}>Monospace</h2>
        <ComponentPreview>
          <div style={{ maxWidth: '320px' }}>
            <Input mono placeholder="XXXX-XXXX-XXXX" />
          </div>
        </ComponentPreview>
        <CodeBlock code={`<Input mono placeholder="XXXX-XXXX-XXXX" />`} />
      </section>

      <section style={{ marginBottom: '2.5rem' }}>
        <h2 style={{
          fontSize: 'var(--text-2xl)',
          fontWeight: 'var(--font-semibold)',
          color: 'var(--text-primary)',
          marginBottom: '1rem',
        }}>Disabled</h2>
        <ComponentPreview>
          <div style={{ maxWidth: '320px' }}>
            <Input disabled value="Can't edit this" />
          </div>
        </ComponentPreview>
        <CodeBlock code={`<Input disabled value="Can't edit this" />`} />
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
            { name: 'size', type: "'sm' | 'md'", default: "'md'", description: 'Size of the input' },
            { name: 'mono', type: 'boolean', default: 'false', description: 'Use monospace font' },
            { name: 'disabled', type: 'boolean', default: 'false', description: 'Disables the input' },
            { name: 'placeholder', type: 'string', default: '—', description: 'Placeholder text' },
            { name: 'value', type: 'string', default: '—', description: 'Controlled input value' },
            { name: 'onChange', type: 'ChangeEventHandler', default: '—', description: 'Called when the input value changes' },
            { name: 'type', type: 'string', default: "'text'", description: 'HTML input type' },
            { name: 'className', type: 'string', default: '—', description: 'Additional CSS class' },
          ]}
        />
      </section>
    </div>
  );
}
