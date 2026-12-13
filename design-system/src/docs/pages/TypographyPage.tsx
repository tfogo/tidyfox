import { CodeBlock } from '../components/CodeBlock';

const sizeScale = [
  { token: '--text-xs', size: '11px', rem: '0.6875rem' },
  { token: '--text-sm', size: '12px', rem: '0.75rem' },
  { token: '--text-base', size: '13px', rem: '0.8125rem' },
  { token: '--text-md', size: '14px', rem: '0.875rem' },
  { token: '--text-lg', size: '15px', rem: '0.9375rem' },
  { token: '--text-xl', size: '16px', rem: '1rem' },
  { token: '--text-2xl', size: '18px', rem: '1.125rem' },
  { token: '--text-3xl', size: '20px', rem: '1.25rem' },
  { token: '--text-4xl', size: '24px', rem: '1.5rem' },
  { token: '--text-5xl', size: '32px', rem: '2rem' },
];

const weightScale = [
  { token: '--font-light', value: '300', label: 'Light' },
  { token: '--font-normal', value: '400', label: 'Normal' },
  { token: '--font-medium', value: '500', label: 'Medium' },
  { token: '--font-semibold', value: '600', label: 'Semibold' },
  { token: '--font-bold', value: '700', label: 'Bold' },
];

const lineHeights = [
  { token: '--leading-none', value: '1', description: 'Compact elements — badges, buttons, single-line labels' },
  { token: '--leading-normal', value: '1.5', description: 'Body text and general use' },
];

function SectionHeading({ children }: { children: React.ReactNode }) {
  return (
    <h2 style={{
      fontSize: 'var(--text-2xl)',
      fontWeight: 'var(--font-semibold)',
      color: 'var(--text-primary)',
      marginTop: '3rem',
      marginBottom: '1rem',
      paddingBottom: '0.5rem',
      borderBottom: '1px solid var(--border)',
    }}>{children}</h2>
  );
}

export function TypographyPage() {
  return (
    <div style={{ maxWidth: '960px' }}>
      <h1 style={{
        fontSize: 'var(--text-4xl)',
        fontWeight: 'var(--font-bold)',
        color: 'var(--text-primary)',
        marginBottom: '0.5rem',
      }}>Typography</h1>
      <p style={{
        fontSize: 'var(--text-md)',
        color: 'var(--text-secondary)',
        lineHeight: 'var(--leading-normal)',
        marginBottom: '2rem',
      }}>
        Vulpes uses system fonts for fast rendering and a native macOS feel. The type scale
        is compact, ranging from 11px to 32px, optimized for desktop application UI.
      </p>

      {/* Font Families */}
      <SectionHeading>Font Families</SectionHeading>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
        <div style={{
          padding: '1.25rem',
          background: 'var(--bg-secondary)',
          border: '1px solid var(--border)',
          borderRadius: 'var(--radius)',
        }}>
          <div style={{
            fontSize: 'var(--text-xs)',
            fontFamily: 'var(--font-mono)',
            color: 'var(--text-muted)',
            marginBottom: '0.5rem',
          }}>--font-sans</div>
          <p style={{
            fontFamily: 'var(--font-sans)',
            fontSize: 'var(--text-xl)',
            color: 'var(--text-primary)',
            lineHeight: 'var(--leading-normal)',
            margin: 0,
          }}>
            The quick brown fox jumps over the lazy dog. 0123456789
          </p>
          <p style={{
            fontFamily: 'var(--font-sans)',
            fontSize: 'var(--text-sm)',
            color: 'var(--text-muted)',
            marginTop: '0.5rem',
            margin: '0.5rem 0 0',
          }}>
            -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif
          </p>
        </div>

        <div style={{
          padding: '1.25rem',
          background: 'var(--bg-secondary)',
          border: '1px solid var(--border)',
          borderRadius: 'var(--radius)',
        }}>
          <div style={{
            fontSize: 'var(--text-xs)',
            fontFamily: 'var(--font-mono)',
            color: 'var(--text-muted)',
            marginBottom: '0.5rem',
          }}>--font-mono</div>
          <p style={{
            fontFamily: 'var(--font-mono)',
            fontSize: 'var(--text-xl)',
            color: 'var(--text-primary)',
            lineHeight: 'var(--leading-normal)',
            margin: 0,
          }}>
            The quick brown fox jumps over the lazy dog. 0123456789
          </p>
          <p style={{
            fontFamily: 'var(--font-mono)',
            fontSize: 'var(--text-sm)',
            color: 'var(--text-muted)',
            marginTop: '0.5rem',
            margin: '0.5rem 0 0',
          }}>
            'SF Mono', 'Menlo', 'Consolas', monospace
          </p>
        </div>
      </div>

      {/* Size Scale */}
      <SectionHeading>Size Scale</SectionHeading>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
        {sizeScale.map(({ token, size, rem }) => (
          <div key={token} style={{
            display: 'flex',
            alignItems: 'baseline',
            gap: '1rem',
            padding: '0.75rem 1rem',
            borderRadius: 'var(--radius)',
            transition: 'background var(--transition-fast)',
          }}>
            <code style={{
              fontFamily: 'var(--font-mono)',
              fontSize: 'var(--text-xs)',
              color: 'var(--text-muted)',
              minWidth: '120px',
              flexShrink: 0,
            }}>{token}</code>
            <span style={{
              fontSize: 'var(--text-xs)',
              color: 'var(--text-muted)',
              minWidth: '80px',
              flexShrink: 0,
            }}>{rem} ({size})</span>
            <span style={{
              fontSize: `var(${token})`,
              color: 'var(--text-primary)',
              lineHeight: 'var(--leading-normal)',
            }}>
              The quick brown fox
            </span>
          </div>
        ))}
      </div>

      {/* Weight Scale */}
      <SectionHeading>Weight Scale</SectionHeading>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
        {weightScale.map(({ token, value, label }) => (
          <div key={token} style={{
            display: 'flex',
            alignItems: 'baseline',
            gap: '1rem',
            padding: '0.75rem 1rem',
            borderRadius: 'var(--radius)',
          }}>
            <code style={{
              fontFamily: 'var(--font-mono)',
              fontSize: 'var(--text-xs)',
              color: 'var(--text-muted)',
              minWidth: '140px',
              flexShrink: 0,
            }}>{token}</code>
            <span style={{
              fontSize: 'var(--text-xs)',
              color: 'var(--text-muted)',
              minWidth: '60px',
              flexShrink: 0,
            }}>{value}</span>
            <span style={{
              fontSize: 'var(--text-xl)',
              fontWeight: `var(${token})` as any,
              color: 'var(--text-primary)',
            }}>
              {label} — The quick brown fox
            </span>
          </div>
        ))}
      </div>

      {/* Line Heights */}
      <SectionHeading>Line Heights</SectionHeading>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
        {lineHeights.map(({ token, value, description }) => (
          <div key={token} style={{
            padding: '1.25rem',
            background: 'var(--bg-secondary)',
            border: '1px solid var(--border)',
            borderRadius: 'var(--radius)',
          }}>
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.75rem',
              marginBottom: '0.75rem',
            }}>
              <code style={{
                fontFamily: 'var(--font-mono)',
                fontSize: 'var(--text-xs)',
                color: 'var(--accent)',
              }}>{token}</code>
              <span style={{
                fontSize: 'var(--text-xs)',
                color: 'var(--text-muted)',
              }}>{value} - {description}</span>
            </div>
            <p style={{
              fontSize: 'var(--text-md)',
              lineHeight: `var(${token})`,
              color: 'var(--text-primary)',
              margin: 0,
              padding: '0.5rem',
              background: 'var(--bg-secondary)',
              borderRadius: 'var(--radius)',
            }}>
              Typography is the art and technique of arranging type to make written language
              legible, readable, and appealing when displayed. This paragraph demonstrates
              the line height value so you can see the vertical rhythm and spacing between
              lines of text in a multi-line block.
            </p>
          </div>
        ))}
      </div>

      {/* Usage */}
      <SectionHeading>Usage</SectionHeading>
      <CodeBlock language="css">{`/* Apply font size and weight */
.heading {
  font-size: var(--text-2xl);
  font-weight: var(--font-semibold);
  line-height: var(--leading-none);
}

.body {
  font-size: var(--text-base);
  font-weight: var(--font-normal);
  line-height: var(--leading-normal);
}`}</CodeBlock>
    </div>
  );
}
