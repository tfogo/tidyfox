import { useState } from 'react';
import { HardDrive, Usb, Cloud } from 'lucide-react';
import { ComponentPreview } from '../components/ComponentPreview';
import { PropsTable } from '../components/PropsTable';
import { CodeBlock } from '../components/CodeBlock';
import { Dropdown } from '../../lib/components/Dropdown';

const basicItems = [
  { label: 'Option A', value: 'a' },
  { label: 'Option B', value: 'b' },
  { label: 'Option C', value: 'c' },
];

const diskItems = [
  { label: 'Macintosh HD', value: 'main', icon: <HardDrive size={16} /> },
  { label: 'External Drive', value: 'external', icon: <Usb size={16} /> },
  { label: 'iCloud Drive', value: 'icloud', icon: <Cloud size={16} /> },
];

export function DropdownPage() {
  const [basicValue, setBasicValue] = useState('a');
  const [diskValue, setDiskValue] = useState('main');

  return (
    <div style={{ maxWidth: '960px' }}>
      <h1 style={{
        fontSize: 'var(--text-4xl)',
        fontWeight: 'var(--font-bold)',
        color: 'var(--text-primary)',
        marginBottom: '0.5rem',
      }}>Dropdown</h1>
      <p style={{
        fontSize: 'var(--text-md)',
        color: 'var(--text-secondary)',
        lineHeight: 'var(--leading-relaxed)',
        marginBottom: '2rem',
      }}>
        A selectable menu that appears below a trigger button. Supports icons, selected state
        highlighting, and closes on outside click.
      </p>

      <ComponentPreview title="Basic Dropdown">
        <Dropdown
          items={basicItems}
          value={basicValue}
          onChange={setBasicValue}
        />
      </ComponentPreview>

      <ComponentPreview title="With Icons">
        <Dropdown
          items={diskItems}
          value={diskValue}
          onChange={setDiskValue}
        />
      </ComponentPreview>

      <h2 style={{
        fontSize: 'var(--text-2xl)',
        fontWeight: 'var(--font-semibold)',
        color: 'var(--text-primary)',
        marginTop: '2.5rem',
        marginBottom: '1rem',
      }}>Usage</h2>
      <CodeBlock language="tsx" code={`import { Dropdown } from '@vulpes/components/Dropdown';

const items = [
  { label: 'Macintosh HD', value: 'main', icon: <HardDrive size={16} /> },
  { label: 'External Drive', value: 'ext', icon: <Usb size={16} /> },
];

<Dropdown
  items={items}
  value={selected}
  onChange={setSelected}
/>`} />

      <h2 style={{
        fontSize: 'var(--text-2xl)',
        fontWeight: 'var(--font-semibold)',
        color: 'var(--text-primary)',
        marginTop: '2.5rem',
        marginBottom: '1rem',
      }}>Props</h2>
      <PropsTable props={[
        { name: 'trigger', type: 'ReactNode', description: 'Custom trigger element (uses default button if omitted)' },
        { name: 'items', type: '{ label, value, icon? }[]', description: 'Menu items to display' },
        { name: 'value', type: 'string', description: 'Currently selected value' },
        { name: 'onChange', type: '(value: string) => void', description: 'Called when an item is selected' },
      ]} />
    </div>
  );
}
