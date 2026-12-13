import { useState } from 'react';
import { ComponentPreview } from '../components/ComponentPreview';
import { PropsTable } from '../components/PropsTable';
import { CodeBlock } from '../components/CodeBlock';
import { Toggle } from '../../lib/components/Toggle';

export function TogglePage() {
  const [enabled, setEnabled] = useState(false);

  return (
    <div style={{ maxWidth: '960px' }}>
      <h1 style={{
        fontSize: 'var(--text-4xl)',
        fontWeight: 'var(--font-bold)',
        color: 'var(--text-primary)',
        marginBottom: '0.5rem',
      }}>Toggle</h1>
      <p style={{
        fontSize: 'var(--text-md)',
        color: 'var(--text-secondary)',
        lineHeight: 'var(--leading-relaxed)',
        marginBottom: '2rem',
      }}>
        A toggle switch for binary on/off states. Based on the Settings toggle pattern.
      </p>

      <section style={{ marginBottom: '2.5rem' }}>
        <h2 style={{
          fontSize: 'var(--text-2xl)',
          fontWeight: 'var(--font-semibold)',
          color: 'var(--text-primary)',
          marginBottom: '1rem',
        }}>Interactive</h2>
        <ComponentPreview>
          <Toggle
            checked={enabled}
            onChange={setEnabled}
            label="Enable feature"
          />
        </ComponentPreview>
        <CodeBlock code={`const [enabled, setEnabled] = useState(false);

<Toggle
  checked={enabled}
  onChange={setEnabled}
  label="Enable feature"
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
            <Toggle label="Off" />
            <Toggle checked label="On" />
            <Toggle disabled label="Disabled" />
            <Toggle checked disabled label="Disabled On" />
          </div>
        </ComponentPreview>
        <CodeBlock code={`<Toggle label="Off" />
<Toggle checked label="On" />
<Toggle disabled label="Disabled" />
<Toggle checked disabled label="Disabled On" />`} />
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
            { name: 'checked', type: 'boolean', default: 'false', description: 'Whether the toggle is on' },
            { name: 'onChange', type: '(checked: boolean) => void', default: '—', description: 'Called when the toggle value changes' },
            { name: 'disabled', type: 'boolean', default: 'false', description: 'Disables the toggle' },
            { name: 'label', type: 'string', default: '—', description: 'Label text displayed next to the toggle' },
            { name: 'className', type: 'string', default: '—', description: 'Additional CSS class' },
          ]}
        />
      </section>
    </div>
  );
}
