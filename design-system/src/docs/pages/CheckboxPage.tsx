import { useState } from 'react';
import { ComponentPreview } from '../components/ComponentPreview';
import { PropsTable } from '../components/PropsTable';
import { CodeBlock } from '../components/CodeBlock';
import { Checkbox } from '../../lib/components/Checkbox';

export function CheckboxPage() {
  const [checked, setChecked] = useState(false);
  const [indeterminate] = useState(true);

  return (
    <div style={{ maxWidth: '960px' }}>
      <h1 style={{
        fontSize: 'var(--text-4xl)',
        fontWeight: 'var(--font-bold)',
        color: 'var(--text-primary)',
        marginBottom: '0.5rem',
      }}>Checkbox</h1>
      <p style={{
        fontSize: 'var(--text-md)',
        color: 'var(--text-secondary)',
        lineHeight: 'var(--leading-relaxed)',
        marginBottom: '2rem',
      }}>
        A custom-styled checkbox with support for checked, unchecked, and indeterminate states.
      </p>

      <section style={{ marginBottom: '2.5rem' }}>
        <h2 style={{
          fontSize: 'var(--text-2xl)',
          fontWeight: 'var(--font-semibold)',
          color: 'var(--text-primary)',
          marginBottom: '1rem',
        }}>Interactive</h2>
        <ComponentPreview>
          <Checkbox
            checked={checked}
            onChange={setChecked}
            label="Toggle me"
          />
        </ComponentPreview>
        <CodeBlock code={`const [checked, setChecked] = useState(false);

<Checkbox
  checked={checked}
  onChange={setChecked}
  label="Toggle me"
/>`} />
      </section>

      <section style={{ marginBottom: '2.5rem' }}>
        <h2 style={{
          fontSize: 'var(--text-2xl)',
          fontWeight: 'var(--font-semibold)',
          color: 'var(--text-primary)',
          marginBottom: '1rem',
        }}>States</h2>
        <ComponentPreview>
          <div style={{ display: 'flex', gap: '1.5rem', alignItems: 'center' }}>
            <Checkbox label="Unchecked" />
            <Checkbox checked label="Checked" />
            <Checkbox indeterminate={indeterminate} label="Indeterminate" />
          </div>
        </ComponentPreview>
        <CodeBlock code={`<Checkbox label="Unchecked" />
<Checkbox checked label="Checked" />
<Checkbox indeterminate label="Indeterminate" />`} />
      </section>

      <section style={{ marginBottom: '2.5rem' }}>
        <h2 style={{
          fontSize: 'var(--text-2xl)',
          fontWeight: 'var(--font-semibold)',
          color: 'var(--text-primary)',
          marginBottom: '1rem',
        }}>Sizes</h2>
        <ComponentPreview>
          <div style={{ display: 'flex', gap: '1.5rem', alignItems: 'center' }}>
            <Checkbox size="sm" checked label="Small" />
            <Checkbox size="md" checked label="Medium" />
          </div>
        </ComponentPreview>
        <CodeBlock code={`<Checkbox size="sm" checked label="Small" />
<Checkbox size="md" checked label="Medium" />`} />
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
            { name: 'checked', type: 'boolean', default: 'false', description: 'Whether the checkbox is checked' },
            { name: 'indeterminate', type: 'boolean', default: 'false', description: 'Shows a dash instead of a checkmark' },
            { name: 'onChange', type: '(checked: boolean) => void', default: '—', description: 'Called when the checkbox value changes' },
            { name: 'size', type: "'sm' | 'md'", default: "'md'", description: 'Size of the checkbox' },
            { name: 'label', type: 'string', default: '—', description: 'Label text displayed next to the checkbox' },
            { name: 'className', type: 'string', default: '—', description: 'Additional CSS class' },
          ]}
        />
      </section>
    </div>
  );
}
