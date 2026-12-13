import { ComponentPreview } from '../components/ComponentPreview';
import { PropsTable } from '../components/PropsTable';
import { CodeBlock } from '../components/CodeBlock';
import { Tooltip } from '../../lib/components/Tooltip';
import { Button } from '../../lib/components/Button';

export function TooltipPage() {
  return (
    <div style={{ maxWidth: '960px' }}>
      <h1 style={{
        fontSize: 'var(--text-4xl)',
        fontWeight: 'var(--font-bold)',
        color: 'var(--text-primary)',
        marginBottom: '0.5rem',
      }}>Tooltip</h1>
      <p style={{
        fontSize: 'var(--text-md)',
        color: 'var(--text-secondary)',
        lineHeight: 'var(--leading-relaxed)',
        marginBottom: '2rem',
      }}>
        A small popup that appears on hover to provide additional context.
        Supports four positions: top, bottom, left, and right.
      </p>

      <ComponentPreview title="Positions">
        <div style={{ display: 'flex', gap: '1.5rem', alignItems: 'center', justifyContent: 'center', padding: '2rem' }}>
          <Tooltip content="Top tooltip" position="top">
            <Button variant="secondary" size="sm">Top</Button>
          </Tooltip>
          <Tooltip content="Bottom tooltip" position="bottom">
            <Button variant="secondary" size="sm">Bottom</Button>
          </Tooltip>
          <Tooltip content="Left tooltip" position="left">
            <Button variant="secondary" size="sm">Left</Button>
          </Tooltip>
          <Tooltip content="Right tooltip" position="right">
            <Button variant="secondary" size="sm">Right</Button>
          </Tooltip>
        </div>
      </ComponentPreview>

      <ComponentPreview title="On Any Element">
        <div style={{ display: 'flex', gap: '1.5rem', alignItems: 'center', padding: '1rem' }}>
          <Tooltip content="Click to start a scan">
            <Button>Scan Now</Button>
          </Tooltip>
          <Tooltip content="3.2 GB of junk found">
            <span style={{ color: 'var(--text-secondary)', cursor: 'default' }}>Hover me</span>
          </Tooltip>
        </div>
      </ComponentPreview>

      <h2 style={{
        fontSize: 'var(--text-2xl)',
        fontWeight: 'var(--font-semibold)',
        color: 'var(--text-primary)',
        marginTop: '2.5rem',
        marginBottom: '1rem',
      }}>Usage</h2>
      <CodeBlock language="tsx" code={`import { Tooltip } from '@vulpes/components/Tooltip';

<Tooltip content="Additional information" position="top">
  <Button>Hover me</Button>
</Tooltip>`} />

      <h2 style={{
        fontSize: 'var(--text-2xl)',
        fontWeight: 'var(--font-semibold)',
        color: 'var(--text-primary)',
        marginTop: '2.5rem',
        marginBottom: '1rem',
      }}>Props</h2>
      <PropsTable props={[
        { name: 'content', type: 'string', description: 'Text to display in the tooltip' },
        { name: 'children', type: 'ReactNode', description: 'The element that triggers the tooltip on hover' },
        { name: 'position', type: "'top' | 'bottom' | 'left' | 'right'", default: "'top'", description: 'Where the tooltip appears relative to the trigger' },
      ]} />
    </div>
  );
}
