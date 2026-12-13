import { useState } from 'react';
import { ComponentPreview } from '../components/ComponentPreview';
import { PropsTable } from '../components/PropsTable';
import { CodeBlock } from '../components/CodeBlock';
import { Modal } from '../../lib/components/Modal';
import { Button } from '../../lib/components/Button';

export function ModalPage() {
  const [open, setOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  return (
    <div style={{ maxWidth: '960px' }}>
      <h1 style={{
        fontSize: 'var(--text-4xl)',
        fontWeight: 'var(--font-bold)',
        color: 'var(--text-primary)',
        marginBottom: '0.5rem',
      }}>Modal</h1>
      <p style={{
        fontSize: 'var(--text-md)',
        color: 'var(--text-secondary)',
        lineHeight: 'var(--leading-relaxed)',
        marginBottom: '2rem',
      }}>
        A dialog overlay that focuses the user's attention on a specific task or message.
        Closes on overlay click or Escape key.
      </p>

      <ComponentPreview title="Basic Modal">
        <Button onClick={() => setOpen(true)}>Open Modal</Button>
        <Modal
          open={open}
          onClose={() => setOpen(false)}
          title="Modal Title"
        >
          <p>This is a basic modal with just content and no action buttons.</p>
        </Modal>
      </ComponentPreview>

      <ComponentPreview title="Confirmation Modal">
        <Button variant="danger" onClick={() => setConfirmOpen(true)}>Delete Item</Button>
        <Modal
          open={confirmOpen}
          onClose={() => setConfirmOpen(false)}
          title="Delete Item?"
          actions={
            <>
              <Button variant="secondary" onClick={() => setConfirmOpen(false)}>Cancel</Button>
              <Button variant="danger" onClick={() => setConfirmOpen(false)}>Delete</Button>
            </>
          }
        >
          <p>Are you sure you want to delete this item? This action cannot be undone.</p>
        </Modal>
      </ComponentPreview>

      <h2 style={{
        fontSize: 'var(--text-2xl)',
        fontWeight: 'var(--font-semibold)',
        color: 'var(--text-primary)',
        marginTop: '2.5rem',
        marginBottom: '1rem',
      }}>Usage</h2>
      <CodeBlock language="tsx" code={`import { Modal } from '@vulpes/components/Modal';
import { Button } from '@vulpes/components/Button';

function MyComponent() {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button onClick={() => setOpen(true)}>Open</Button>
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Confirm Action"
        actions={
          <>
            <Button variant="secondary" onClick={() => setOpen(false)}>Cancel</Button>
            <Button onClick={() => setOpen(false)}>Confirm</Button>
          </>
        }
      >
        <p>Are you sure?</p>
      </Modal>
    </>
  );
}`} />

      <h2 style={{
        fontSize: 'var(--text-2xl)',
        fontWeight: 'var(--font-semibold)',
        color: 'var(--text-primary)',
        marginTop: '2.5rem',
        marginBottom: '1rem',
      }}>Props</h2>
      <PropsTable props={[
        { name: 'open', type: 'boolean', description: 'Whether the modal is visible' },
        { name: 'onClose', type: '() => void', description: 'Called when the modal should close (overlay click, Escape key)' },
        { name: 'title', type: 'string', description: 'Modal heading text' },
        { name: 'children', type: 'ReactNode', description: 'Modal body content' },
        { name: 'actions', type: 'ReactNode', description: 'Footer action buttons' },
      ]} />
    </div>
  );
}
