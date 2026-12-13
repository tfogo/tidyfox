import { ComponentPreview } from '../components/ComponentPreview';
import { PropsTable } from '../components/PropsTable';
import { CodeBlock } from '../components/CodeBlock';
import { Breadcrumb } from '../../lib/components/Breadcrumb';

export function BreadcrumbPage() {
  return (
    <div style={{ maxWidth: '960px' }}>
      <h1 style={{
        fontSize: 'var(--text-4xl)',
        fontWeight: 'var(--font-bold)',
        color: 'var(--text-primary)',
        marginBottom: '0.5rem',
      }}>Breadcrumb</h1>
      <p style={{
        fontSize: 'var(--text-md)',
        color: 'var(--text-secondary)',
        lineHeight: 'var(--leading-relaxed)',
        marginBottom: '2rem',
      }}>
        A navigation trail showing the current location within a hierarchy. The last item
        is displayed as the active (non-clickable) item.
      </p>

      <ComponentPreview title="Basic Breadcrumb">
        <Breadcrumb items={[
          { label: 'Home', onClick: () => {} },
          { label: 'Disk Explorer', onClick: () => {} },
          { label: 'Applications' },
        ]} />
      </ComponentPreview>

      <ComponentPreview title="Deep Path">
        <Breadcrumb items={[
          { label: 'Macintosh HD', onClick: () => {} },
          { label: 'Users', onClick: () => {} },
          { label: 'username', onClick: () => {} },
          { label: 'Library', onClick: () => {} },
          { label: 'Caches' },
        ]} />
      </ComponentPreview>

      <ComponentPreview title="Single Item">
        <Breadcrumb items={[
          { label: 'Home' },
        ]} />
      </ComponentPreview>

      <h2 style={{
        fontSize: 'var(--text-2xl)',
        fontWeight: 'var(--font-semibold)',
        color: 'var(--text-primary)',
        marginTop: '2.5rem',
        marginBottom: '1rem',
      }}>Usage</h2>
      <CodeBlock language="tsx" code={`import { Breadcrumb } from '@vulpes/components/Breadcrumb';

<Breadcrumb items={[
  { label: 'Home', onClick: () => navigate('/') },
  { label: 'Disk Explorer', onClick: () => navigate('/explorer') },
  { label: 'Applications' },
]} />`} />

      <h2 style={{
        fontSize: 'var(--text-2xl)',
        fontWeight: 'var(--font-semibold)',
        color: 'var(--text-primary)',
        marginTop: '2.5rem',
        marginBottom: '1rem',
      }}>Props</h2>
      <PropsTable props={[
        { name: 'items', type: '{ label: string, onClick?: () => void }[]', description: 'Array of breadcrumb segments. The last item is always the active item and is not clickable.' },
      ]} />
    </div>
  );
}
