import { useState } from 'react';
import { ComponentPreview } from '../components/ComponentPreview';
import { PropsTable } from '../components/PropsTable';
import { CodeBlock } from '../components/CodeBlock';
import { FileRow } from '../../lib/components/FileRow';
import { IconButton } from '../../lib/components/IconButton';

export function FileRowPage() {
  const [checked1, setChecked1] = useState(false);
  const [checked2, setChecked2] = useState(true);

  return (
    <div style={{ maxWidth: '960px' }}>
      <h1 style={{
        fontSize: 'var(--text-4xl)',
        fontWeight: 'var(--font-bold)',
        color: 'var(--text-primary)',
        marginBottom: '0.5rem',
      }}>FileRow</h1>
      <p style={{
        fontSize: 'var(--text-md)',
        color: 'var(--text-secondary)',
        lineHeight: 'var(--leading-relaxed)',
        marginBottom: '2rem',
      }}>
        A row component for displaying file information with optional checkbox,
        icon, path, size, and action slots. Used in file lists like the junk scanner
        and large files pages.
      </p>

      <section style={{ marginBottom: '2.5rem' }}>
        <h2 style={{
          fontSize: 'var(--text-2xl)',
          fontWeight: 'var(--font-semibold)',
          color: 'var(--text-primary)',
          marginBottom: '1rem',
        }}>Default</h2>
        <ComponentPreview>
          <div style={{ border: '1px solid var(--border)', borderRadius: 'var(--radius)', overflow: 'hidden' }}>
            <FileRow
              checked={checked1}
              onCheck={setChecked1}
              icon={<span style={{ fontSize: '1.5rem' }}>📄</span>}
              name="node_modules.zip"
              path="~/Downloads/node_modules.zip"
              size="245 MB"
              meta="Modified 3 days ago"
              onClick={() => {}}
            />
            <FileRow
              checked={checked2}
              onCheck={setChecked2}
              icon={<span style={{ fontSize: '1.5rem' }}>🎬</span>}
              name="vacation-video.mp4"
              path="~/Movies/vacation-video.mp4"
              size="1.8 GB"
              meta="Modified 2 weeks ago"
              onClick={() => {}}
            />
          </div>
        </ComponentPreview>
        <CodeBlock
          language="tsx"
          code={`<FileRow
  checked={checked}
  onCheck={setChecked}
  icon={<span>📄</span>}
  name="node_modules.zip"
  path="~/Downloads/node_modules.zip"
  size="245 MB"
  meta="Modified 3 days ago"
  onClick={() => {}}
/>`}
        />
      </section>

      <section style={{ marginBottom: '2.5rem' }}>
        <h2 style={{
          fontSize: 'var(--text-2xl)',
          fontWeight: 'var(--font-semibold)',
          color: 'var(--text-primary)',
          marginBottom: '1rem',
        }}>Selected</h2>
        <ComponentPreview>
          <div style={{ border: '1px solid var(--border)', borderRadius: 'var(--radius)', overflow: 'hidden' }}>
            <FileRow
              checked={true}
              onCheck={() => {}}
              icon={<span style={{ fontSize: '1.5rem' }}>📦</span>}
              name="old-backup.tar.gz"
              path="~/Documents/old-backup.tar.gz"
              size="512 MB"
              selected={true}
              onClick={() => {}}
            />
          </div>
        </ComponentPreview>
        <CodeBlock
          language="tsx"
          code={`<FileRow
  checked={true}
  selected={true}
  icon={<span>📦</span>}
  name="old-backup.tar.gz"
  path="~/Documents/old-backup.tar.gz"
  size="512 MB"
/>`}
        />
      </section>

      <section style={{ marginBottom: '2.5rem' }}>
        <h2 style={{
          fontSize: 'var(--text-2xl)',
          fontWeight: 'var(--font-semibold)',
          color: 'var(--text-primary)',
          marginBottom: '1rem',
        }}>Without Checkbox</h2>
        <ComponentPreview>
          <div style={{ border: '1px solid var(--border)', borderRadius: 'var(--radius)', overflow: 'hidden' }}>
            <FileRow
              checkbox={false}
              icon={<span style={{ fontSize: '1.5rem' }}>📁</span>}
              name="Projects"
              path="~/Developer/Projects"
              size="34.2 GB"
              onClick={() => {}}
            />
          </div>
        </ComponentPreview>
        <CodeBlock
          language="tsx"
          code={`<FileRow
  checkbox={false}
  icon={<span>📁</span>}
  name="Projects"
  path="~/Developer/Projects"
  size="34.2 GB"
/>`}
        />
      </section>

      <section style={{ marginBottom: '2.5rem' }}>
        <h2 style={{
          fontSize: 'var(--text-2xl)',
          fontWeight: 'var(--font-semibold)',
          color: 'var(--text-primary)',
          marginBottom: '1rem',
        }}>With Actions</h2>
        <ComponentPreview>
          <div style={{ border: '1px solid var(--border)', borderRadius: 'var(--radius)', overflow: 'hidden' }}>
            <FileRow
              checked={false}
              onCheck={() => {}}
              icon={<span style={{ fontSize: '1.5rem' }}>🗑️</span>}
              name="cache-data.db"
              path="~/Library/Caches/cache-data.db"
              size="89 MB"
              onClick={() => {}}
              actions={
                <>
                  <IconButton icon={<span>👁</span>} tooltip="Reveal in Finder" size="sm" variant="ghost" />
                  <IconButton icon={<span>✕</span>} tooltip="Delete" size="sm" variant="ghost" />
                </>
              }
            />
          </div>
        </ComponentPreview>
        <CodeBlock
          language="tsx"
          code={`<FileRow
  icon={<span>🗑️</span>}
  name="cache-data.db"
  path="~/Library/Caches/cache-data.db"
  size="89 MB"
  actions={
    <>
      <IconButton icon={<span>👁</span>} tooltip="Reveal in Finder" size="sm" variant="ghost" />
      <IconButton icon={<span>✕</span>} tooltip="Delete" size="sm" variant="ghost" />
    </>
  }
/>`}
        />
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
            { name: 'checkbox', type: 'boolean', default: 'true', description: 'Show the checkbox' },
            { name: 'checked', type: 'boolean', default: 'false', description: 'Checkbox checked state' },
            { name: 'onCheck', type: '(checked: boolean) => void', description: 'Checkbox change handler' },
            { name: 'icon', type: 'ReactNode', description: 'Icon element displayed before the file name' },
            { name: 'name', type: 'string', description: 'File name (required)' },
            { name: 'path', type: 'string', description: 'File path shown below the name' },
            { name: 'size', type: 'string', description: 'File size displayed in accent color' },
            { name: 'meta', type: 'string', description: 'Additional metadata text' },
            { name: 'selected', type: 'boolean', default: 'false', description: 'Visual selected state with accent background' },
            { name: 'onClick', type: '() => void', description: 'Row click handler' },
            { name: 'actions', type: 'ReactNode', description: 'Action buttons slot on the right side' },
            { name: 'className', type: 'string', description: 'Additional CSS class names' },
          ]}
        />
      </section>
    </div>
  );
}
