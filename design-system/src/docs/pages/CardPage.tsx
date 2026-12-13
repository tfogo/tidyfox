import { ComponentPreview } from '../components/ComponentPreview';
import { PropsTable } from '../components/PropsTable';
import { CodeBlock } from '../components/CodeBlock';
import { Card } from '../../lib/components/Card';

export function CardPage() {
  return (
    <div style={{ maxWidth: '960px' }}>
      <h1 style={{
        fontSize: 'var(--text-4xl)',
        fontWeight: 'var(--font-bold)',
        color: 'var(--text-primary)',
        marginBottom: '0.5rem',
      }}>Card</h1>
      <p style={{
        fontSize: 'var(--text-md)',
        color: 'var(--text-secondary)',
        lineHeight: 'var(--leading-relaxed)',
        marginBottom: '2rem',
      }}>
        Cards are surface containers that group related content. Use variants to convey
        hierarchy and interactivity.
      </p>

      <section style={{ marginBottom: '2.5rem' }}>
        <h2 style={{
          fontSize: 'var(--text-2xl)',
          fontWeight: 'var(--font-semibold)',
          color: 'var(--text-primary)',
          marginBottom: '1rem',
        }}>Variants</h2>
        <ComponentPreview>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <Card variant="default">
              <p style={{ color: 'var(--text-primary)', margin: 0 }}>Default card</p>
            </Card>
            <Card variant="elevated">
              <p style={{ color: 'var(--text-primary)', margin: 0 }}>Elevated card with shadow</p>
            </Card>
            <Card variant="interactive">
              <p style={{ color: 'var(--text-primary)', margin: 0 }}>Interactive card — hover me</p>
            </Card>
          </div>
        </ComponentPreview>
        <CodeBlock code={`<Card variant="default">Default card</Card>
<Card variant="elevated">Elevated card with shadow</Card>
<Card variant="interactive">Interactive card</Card>`} />
      </section>

      <section style={{ marginBottom: '2.5rem' }}>
        <h2 style={{
          fontSize: 'var(--text-2xl)',
          fontWeight: 'var(--font-semibold)',
          color: 'var(--text-primary)',
          marginBottom: '1rem',
        }}>Padding</h2>
        <ComponentPreview>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <Card padding="none">
              <div style={{ padding: '0.5rem', color: 'var(--text-primary)' }}>No padding (custom inner padding)</div>
            </Card>
            <Card padding="sm">
              <p style={{ color: 'var(--text-primary)', margin: 0 }}>Small padding</p>
            </Card>
            <Card padding="md">
              <p style={{ color: 'var(--text-primary)', margin: 0 }}>Medium padding (default)</p>
            </Card>
            <Card padding="lg">
              <p style={{ color: 'var(--text-primary)', margin: 0 }}>Large padding</p>
            </Card>
          </div>
        </ComponentPreview>
        <CodeBlock code={`<Card padding="sm">Small</Card>
<Card padding="md">Medium</Card>
<Card padding="lg">Large</Card>
<Card padding="none">None</Card>`} />
      </section>

      <section style={{ marginBottom: '2.5rem' }}>
        <h2 style={{
          fontSize: 'var(--text-2xl)',
          fontWeight: 'var(--font-semibold)',
          color: 'var(--text-primary)',
          marginBottom: '1rem',
        }}>No Border</h2>
        <ComponentPreview>
          <Card noBorder>
            <p style={{ color: 'var(--text-primary)', margin: 0 }}>Card without a visible border</p>
          </Card>
        </ComponentPreview>
        <CodeBlock code={`<Card noBorder>No border card</Card>`} />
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
            { name: 'variant', type: "'default' | 'elevated' | 'interactive'", default: "'default'", description: 'Visual style of the card' },
            { name: 'padding', type: "'sm' | 'md' | 'lg' | 'none'", default: "'md'", description: 'Inner padding' },
            { name: 'noBorder', type: 'boolean', default: 'false', description: 'Removes the border' },
            { name: 'children', type: 'ReactNode', default: '—', description: 'Card content' },
            { name: 'className', type: 'string', default: '—', description: 'Additional CSS class' },
          ]}
        />
      </section>
    </div>
  );
}
