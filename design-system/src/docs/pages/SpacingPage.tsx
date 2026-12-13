import { CodeBlock } from '../components/CodeBlock';

const spacingScale = [
  { rem: '0.25rem', px: '4px' },
  { rem: '0.5rem', px: '8px' },
  { rem: '0.75rem', px: '12px' },
  { rem: '1rem', px: '16px' },
  { rem: '1.25rem', px: '20px' },
  { rem: '1.5rem', px: '24px' },
  { rem: '2rem', px: '32px' },
  { rem: '2.5rem', px: '40px' },
  { rem: '3rem', px: '48px' },
  { rem: '4rem', px: '64px' },
];

export function SpacingPage() {
  return (
    <div style={{ maxWidth: '960px' }}>
      <h1 style={{
        fontSize: 'var(--text-4xl)',
        fontWeight: 'var(--font-bold)',
        color: 'var(--text-primary)',
        marginBottom: '0.5rem',
      }}>Spacing</h1>
      <p style={{
        fontSize: 'var(--text-md)',
        color: 'var(--text-secondary)',
        lineHeight: 'var(--leading-relaxed)',
        marginBottom: '2rem',
      }}>
        Vulpes uses a rem-based spacing scale for consistent layout. All spacing values
        are multiples of 4px, creating a predictable vertical and horizontal rhythm.
        Use rem units directly in your CSS -- there are no spacing tokens, just the
        standard scale.
      </p>

      {/* Scale */}
      <h2 style={{
        fontSize: 'var(--text-2xl)',
        fontWeight: 'var(--font-semibold)',
        color: 'var(--text-primary)',
        marginBottom: '1rem',
        paddingBottom: '0.5rem',
        borderBottom: '1px solid var(--border)',
      }}>Scale</h2>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginBottom: '3rem' }}>
        {spacingScale.map(({ rem, px }) => (
          <div key={rem} style={{
            display: 'flex',
            alignItems: 'center',
            gap: '1rem',
            padding: '0.5rem 0',
          }}>
            <code style={{
              fontFamily: 'var(--font-mono)',
              fontSize: 'var(--text-xs)',
              color: 'var(--accent)',
              minWidth: '70px',
              flexShrink: 0,
            }}>{rem}</code>
            <span style={{
              fontSize: 'var(--text-xs)',
              color: 'var(--text-muted)',
              minWidth: '40px',
              flexShrink: 0,
            }}>{px}</span>
            <div style={{
              width: rem,
              height: '24px',
              background: 'var(--accent)',
              borderRadius: 'var(--radius)',
              flexShrink: 0,
              opacity: 0.8,
            }} />
          </div>
        ))}
      </div>

      {/* Padding Demo */}
      <h2 style={{
        fontSize: 'var(--text-2xl)',
        fontWeight: 'var(--font-semibold)',
        color: 'var(--text-primary)',
        marginBottom: '1rem',
        paddingBottom: '0.5rem',
        borderBottom: '1px solid var(--border)',
      }}>Padding Examples</h2>

      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))',
        gap: '1rem',
        marginBottom: '3rem',
      }}>
        {[
          { label: 'Compact', value: '0.5rem' },
          { label: 'Default', value: '1rem' },
          { label: 'Spacious', value: '1.5rem' },
          { label: 'Large', value: '2rem' },
        ].map(({ label, value }) => (
          <div key={label} style={{
            background: 'var(--bg-secondary)',
            border: '1px solid var(--border)',
            borderRadius: 'var(--radius)',
            overflow: 'hidden',
          }}>
            <div style={{
              padding: value,
              position: 'relative',
            }}>
              <div style={{
                position: 'absolute',
                inset: 0,
                border: '1px dashed var(--accent)',
                opacity: 0.3,
                pointerEvents: 'none',
              }} />
              <div style={{
                background: 'var(--bg-secondary)',
                borderRadius: 'var(--radius)',
                padding: '0.5rem',
                textAlign: 'center',
              }}>
                <span style={{
                  fontSize: 'var(--text-xs)',
                  color: 'var(--text-primary)',
                  fontWeight: 'var(--font-medium)',
                }}>{label}</span>
              </div>
            </div>
            <div style={{
              padding: '0.5rem',
              borderTop: '1px solid var(--border)',
              textAlign: 'center',
            }}>
              <code style={{
                fontFamily: 'var(--font-mono)',
                fontSize: 'var(--text-xs)',
                color: 'var(--text-muted)',
              }}>padding: {value}</code>
            </div>
          </div>
        ))}
      </div>

      {/* Gap Demo */}
      <h2 style={{
        fontSize: 'var(--text-2xl)',
        fontWeight: 'var(--font-semibold)',
        color: 'var(--text-primary)',
        marginBottom: '1rem',
        paddingBottom: '0.5rem',
        borderBottom: '1px solid var(--border)',
      }}>Gap Examples</h2>

      <div style={{
        display: 'flex',
        flexDirection: 'column',
        gap: '1.5rem',
        marginBottom: '3rem',
      }}>
        {[
          { label: 'Tight', value: '0.25rem' },
          { label: 'Small', value: '0.5rem' },
          { label: 'Default', value: '1rem' },
          { label: 'Large', value: '2rem' },
        ].map(({ label, value }) => (
          <div key={label}>
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.75rem',
              marginBottom: '0.5rem',
            }}>
              <span style={{
                fontSize: 'var(--text-sm)',
                color: 'var(--text-primary)',
                fontWeight: 'var(--font-medium)',
              }}>{label}</span>
              <code style={{
                fontFamily: 'var(--font-mono)',
                fontSize: 'var(--text-xs)',
                color: 'var(--text-muted)',
              }}>gap: {value}</code>
            </div>
            <div style={{
              display: 'flex',
              gap: value,
              padding: '0.75rem',
              background: 'var(--bg-secondary)',
              border: '1px solid var(--border)',
              borderRadius: 'var(--radius)',
            }}>
              {[1, 2, 3, 4, 5].map((i) => (
                <div
                  key={i}
                  style={{
                    width: '48px',
                    height: '32px',
                    background: 'var(--accent)',
                    borderRadius: 'var(--radius)',
                    opacity: 0.7,
                  }}
                />
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* Usage */}
      <h2 style={{
        fontSize: 'var(--text-2xl)',
        fontWeight: 'var(--font-semibold)',
        color: 'var(--text-primary)',
        marginBottom: '1rem',
        paddingBottom: '0.5rem',
        borderBottom: '1px solid var(--border)',
      }}>Usage</h2>

      <CodeBlock language="css">{`/* Use rem values directly */
.card {
  padding: 1rem;
  gap: 0.75rem;
}

.compact-list {
  gap: 0.25rem;
}

.section {
  padding: 2rem;
  margin-bottom: 3rem;
}`}</CodeBlock>

      <div style={{
        marginTop: '1.5rem',
        padding: '1rem 1.25rem',
        background: 'var(--accent-subtle)',
        borderRadius: 'var(--radius)',
        border: '1px solid var(--border)',
        fontSize: 'var(--text-sm)',
        color: 'var(--text-secondary)',
        lineHeight: 'var(--leading-relaxed)',
      }}>
        <strong style={{ color: 'var(--text-primary)' }}>Convention:</strong>{' '}
        Stick to multiples of 0.25rem (4px) for consistency. Common values: 0.25rem
        for tight gaps, 0.5rem-0.75rem for compact UI, 1rem-1.5rem for standard
        spacing, 2rem+ for section spacing.
      </div>
    </div>
  );
}
