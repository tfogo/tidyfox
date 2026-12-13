import { useState } from 'react';
import { ComponentPreview } from '../components/ComponentPreview';
import { PropsTable } from '../components/PropsTable';
import { CodeBlock } from '../components/CodeBlock';
import { Select } from '../../lib/components/Select';

const sampleOptions = [
  { label: 'Option 1', value: '1' },
  { label: 'Option 2', value: '2' },
  { label: 'Option 3', value: '3' },
];

export function SelectPage() {
  const [value, setValue] = useState('1');

  return (
    <div style={{ maxWidth: '960px' }}>
      <h1 style={{
        fontSize: 'var(--text-4xl)',
        fontWeight: 'var(--font-bold)',
        color: 'var(--text-primary)',
        marginBottom: '0.5rem',
      }}>Select</h1>
      <p style={{
        fontSize: 'var(--text-md)',
        color: 'var(--text-secondary)',
        lineHeight: 'var(--leading-relaxed)',
        marginBottom: '2rem',
      }}>
        A styled native select dropdown with a custom chevron icon. Matches the
        Settings page select pattern.
      </p>

      <section style={{ marginBottom: '2.5rem' }}>
        <h2 style={{
          fontSize: 'var(--text-2xl)',
          fontWeight: 'var(--font-semibold)',
          color: 'var(--text-primary)',
          marginBottom: '1rem',
        }}>Interactive</h2>
        <ComponentPreview>
          <div style={{ maxWidth: '240px' }}>
            <Select
              options={sampleOptions}
              value={value}
              onChange={setValue}
            />
          </div>
        </ComponentPreview>
        <CodeBlock code={`const [value, setValue] = useState('1');

<Select
  options={[
    { label: 'Option 1', value: '1' },
    { label: 'Option 2', value: '2' },
    { label: 'Option 3', value: '3' },
  ]}
  value={value}
  onChange={setValue}
/>`} />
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
            { name: 'options', type: '{ label: string; value: string }[]', default: '—', description: 'Array of options to display' },
            { name: 'value', type: 'string', default: '—', description: 'Currently selected value' },
            { name: 'onChange', type: '(value: string) => void', default: '—', description: 'Called when the selection changes' },
            { name: 'className', type: 'string', default: '—', description: 'Additional CSS class' },
          ]}
        />
      </section>
    </div>
  );
}
