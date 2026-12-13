import { useState } from 'react';
import { Trash2, Archive, EyeOff, Download, Upload, RefreshCw } from 'lucide-react';
import { ComponentPreview } from '../components/ComponentPreview';
import { PropsTable } from '../components/PropsTable';
import { CodeBlock } from '../components/CodeBlock';
import { SplitButton } from '../../lib/components/SplitButton';

const basicItems = [
  { label: 'Delete', value: 'delete' },
  { label: 'Archive', value: 'archive' },
  { label: 'Hide', value: 'hide' },
];

const iconItems = [
  { label: 'Delete', value: 'delete', icon: <Trash2 size={14} /> },
  { label: 'Archive', value: 'archive', icon: <Archive size={14} /> },
  { label: 'Hide', value: 'hide', icon: <EyeOff size={14} /> },
];

const syncItems = [
  { label: 'Download', value: 'download', icon: <Download size={14} /> },
  { label: 'Upload', value: 'upload', icon: <Upload size={14} /> },
  { label: 'Sync', value: 'sync', icon: <RefreshCw size={14} /> },
];

export function SplitButtonPage() {
  const [basicValue, setBasicValue] = useState('delete');
  const [iconValue, setIconValue] = useState('delete');
  const [secondaryValue, setSecondaryValue] = useState('download');
  const [dangerValue, setDangerValue] = useState('delete');
  const [smValue, setSmValue] = useState('delete');
  const [lgValue, setLgValue] = useState('delete');
  const [scopeValue, setScopeValue] = useState('all');

  return (
    <div style={{ maxWidth: '960px' }}>
      <h1 style={{
        fontSize: 'var(--text-4xl)',
        fontWeight: 'var(--font-bold)',
        color: 'var(--text-primary)',
        marginBottom: '0.5rem',
      }}>SplitButton</h1>
      <p style={{
        fontSize: 'var(--text-md)',
        color: 'var(--text-secondary)',
        lineHeight: 'var(--leading-relaxed)',
        marginBottom: '2rem',
      }}>
        A primary action button with a dropdown chevron to change the action.
        Clicking the main area fires the action; the chevron opens a menu to select a different one.
      </p>

      <ComponentPreview title="Basic">
        <SplitButton
          items={basicItems}
          value={basicValue}
          onChange={setBasicValue}
          onClick={() => alert(`Action: ${basicValue}`)}
        />
      </ComponentPreview>

      <ComponentPreview title="With Icons">
        <SplitButton
          items={iconItems}
          value={iconValue}
          onChange={setIconValue}
          onClick={() => alert(`Action: ${iconValue}`)}
          icon={iconItems.find(i => i.value === iconValue)?.icon}
        />
      </ComponentPreview>

      <ComponentPreview title="Fixed Label">
        <SplitButton
          label="Clean"
          items={[
            { label: 'All Files', value: 'all' },
            { label: 'Caches Only', value: 'caches' },
            { label: 'Logs Only', value: 'logs' },
          ]}
          value={scopeValue}
          onChange={setScopeValue}
          onClick={() => alert(`Clean: ${scopeValue}`)}
        />
      </ComponentPreview>

      <ComponentPreview title="Fixed Label — Secondary">
        <SplitButton
          label="Export"
          items={syncItems}
          value={secondaryValue}
          onChange={setSecondaryValue}
          variant="secondary"
          onClick={() => alert(`Export via ${secondaryValue}`)}
        />
      </ComponentPreview>

      <ComponentPreview title="Variants">
        <div style={{ display: 'flex', gap: '1rem', alignItems: 'center', flexWrap: 'wrap' }}>
          <SplitButton
            items={iconItems}
            value={iconValue}
            onChange={setIconValue}
            variant="primary"
          />
          <SplitButton
            items={syncItems}
            value={secondaryValue}
            onChange={setSecondaryValue}
            variant="secondary"
          />
          <SplitButton
            items={iconItems}
            value={dangerValue}
            onChange={setDangerValue}
            variant="danger"
          />
        </div>
      </ComponentPreview>

      <ComponentPreview title="Sizes">
        <div style={{ display: 'flex', gap: '1rem', alignItems: 'center', flexWrap: 'wrap' }}>
          <SplitButton
            items={basicItems}
            value={smValue}
            onChange={setSmValue}
            size="sm"
          />
          <SplitButton
            items={basicItems}
            value={basicValue}
            onChange={setBasicValue}
            size="md"
          />
          <SplitButton
            items={basicItems}
            value={lgValue}
            onChange={setLgValue}
            size="lg"
          />
        </div>
      </ComponentPreview>

      <ComponentPreview title="Disabled">
        <SplitButton
          items={basicItems}
          value="delete"
          disabled
        />
      </ComponentPreview>

      <ComponentPreview title="Loading">
        <SplitButton
          items={basicItems}
          value="delete"
          loading
        />
      </ComponentPreview>

      <h2 style={{
        fontSize: 'var(--text-2xl)',
        fontWeight: 'var(--font-semibold)',
        color: 'var(--text-primary)',
        marginTop: '2.5rem',
        marginBottom: '1rem',
      }}>Usage</h2>
      <CodeBlock language="tsx" code={`import { SplitButton } from '@vulpes/components/SplitButton';

const items = [
  { label: 'Delete', value: 'delete', icon: <Trash2 size={14} /> },
  { label: 'Archive', value: 'archive', icon: <Archive size={14} /> },
];

<SplitButton
  items={items}
  value={selected}
  onChange={setSelected}
  onClick={() => handleAction(selected)}
  variant="danger"
/>`} />

      <h2 style={{
        fontSize: 'var(--text-2xl)',
        fontWeight: 'var(--font-semibold)',
        color: 'var(--text-primary)',
        marginTop: '2.5rem',
        marginBottom: '1rem',
      }}>Props</h2>
      <PropsTable props={[
        { name: 'items', type: '{ label, value, icon? }[]', description: 'Menu items to display' },
        { name: 'value', type: 'string', description: 'Currently selected item value' },
        { name: 'onChange', type: '(value: string) => void', description: 'Called when a dropdown item is selected' },
        { name: 'onClick', type: '() => void', description: 'Called when the main button is clicked' },
        { name: 'variant', type: "'primary' | 'secondary' | 'danger'", description: 'Visual style variant (default: primary)' },
        { name: 'size', type: "'sm' | 'md' | 'lg'", description: 'Button size (default: md)' },
        { name: 'icon', type: 'ReactNode', description: 'Icon shown in the main button' },
        { name: 'label', type: 'string', description: 'Fixed label for the action button; dropdown selection shows in the toggle instead' },
        { name: 'loading', type: 'boolean', description: 'Show loading spinner (default: false)' },
        { name: 'disabled', type: 'boolean', description: 'Disable the button (default: false)' },
        { name: 'className', type: 'string', description: 'Additional CSS class names' },
      ]} />
    </div>
  );
}
