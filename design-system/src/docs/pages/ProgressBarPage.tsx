import { useState, useEffect } from 'react';
import { ComponentPreview } from '../components/ComponentPreview';
import { PropsTable } from '../components/PropsTable';
import { CodeBlock } from '../components/CodeBlock';
import { ProgressBar } from '../../lib/components/ProgressBar';

export function ProgressBarPage() {
  const [animatedValue, setAnimatedValue] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setAnimatedValue((v) => (v >= 100 ? 0 : v + 1));
    }, 50);
    return () => clearInterval(interval);
  }, []);

  return (
    <div style={{ maxWidth: '960px' }}>
      <h1 style={{
        fontSize: 'var(--text-4xl)',
        fontWeight: 'var(--font-bold)',
        color: 'var(--text-primary)',
        marginBottom: '0.5rem',
      }}>ProgressBar</h1>
      <p style={{
        fontSize: 'var(--text-md)',
        color: 'var(--text-secondary)',
        lineHeight: 'var(--leading-relaxed)',
        marginBottom: '2rem',
      }}>
        A horizontal bar that indicates progress of an operation. Supports determinate
        and indeterminate states, multiple sizes, and custom colors.
      </p>

      <ComponentPreview title="Determinate">
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          <div>
            <div style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)', marginBottom: '0.5rem' }}>25%</div>
            <ProgressBar value={25} />
          </div>
          <div>
            <div style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)', marginBottom: '0.5rem' }}>50%</div>
            <ProgressBar value={50} />
          </div>
          <div>
            <div style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)', marginBottom: '0.5rem' }}>75%</div>
            <ProgressBar value={75} />
          </div>
          <div>
            <div style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)', marginBottom: '0.5rem' }}>100%</div>
            <ProgressBar value={100} />
          </div>
        </div>
      </ComponentPreview>

      <ComponentPreview title="Animated">
        <div>
          <div style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)', marginBottom: '0.5rem' }}>{animatedValue}%</div>
          <ProgressBar value={animatedValue} />
        </div>
      </ComponentPreview>

      <ComponentPreview title="Indeterminate">
        <ProgressBar indeterminate />
      </ComponentPreview>

      <ComponentPreview title="Sizes">
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          <div>
            <div style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)', marginBottom: '0.5rem' }}>Small (4px)</div>
            <ProgressBar value={60} size="sm" />
          </div>
          <div>
            <div style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)', marginBottom: '0.5rem' }}>Medium (8px) - default</div>
            <ProgressBar value={60} size="md" />
          </div>
          <div>
            <div style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)', marginBottom: '0.5rem' }}>Large (12px)</div>
            <ProgressBar value={60} size="lg" />
          </div>
        </div>
      </ComponentPreview>

      <ComponentPreview title="Custom Colors">
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          <ProgressBar value={80} color="var(--success)" />
          <ProgressBar value={45} color="var(--warning)" />
          <ProgressBar value={30} color="var(--destructive)" />
        </div>
      </ComponentPreview>

      <h2 style={{
        fontSize: 'var(--text-2xl)',
        fontWeight: 'var(--font-semibold)',
        color: 'var(--text-primary)',
        marginTop: '2.5rem',
        marginBottom: '1rem',
      }}>Usage</h2>
      <CodeBlock language="tsx" code={`import { ProgressBar } from '@vulpes/components/ProgressBar';

<ProgressBar value={75} />
<ProgressBar indeterminate />
<ProgressBar value={60} size="lg" color="var(--success)" />`} />

      <h2 style={{
        fontSize: 'var(--text-2xl)',
        fontWeight: 'var(--font-semibold)',
        color: 'var(--text-primary)',
        marginTop: '2.5rem',
        marginBottom: '1rem',
      }}>Props</h2>
      <PropsTable props={[
        { name: 'value', type: 'number', default: '0', description: 'Progress value from 0 to 100' },
        { name: 'indeterminate', type: 'boolean', default: 'false', description: 'Show an animated indeterminate state' },
        { name: 'color', type: 'string', default: 'var(--accent)', description: 'Fill color (any CSS color value)' },
        { name: 'size', type: "'sm' | 'md' | 'lg'", default: "'md'", description: 'Bar height: sm (4px), md (8px), lg (12px)' },
      ]} />
    </div>
  );
}
