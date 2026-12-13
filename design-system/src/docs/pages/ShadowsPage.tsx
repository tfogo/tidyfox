import { CodeBlock } from '../components/CodeBlock';
import { TokenTable } from '../components/TokenTable';

const shadowTokens = [
  { token: '--shadow-sm', description: 'Subtle elevation (buttons, inputs)' },
  { token: '--shadow-md', description: 'Medium elevation (cards, dropdowns)' },
  { token: '--shadow-lg', description: 'High elevation (modals, popovers)' },
];

const radiusTokens = [
  { token: '--radius', value: '2px', description: 'Default radius for all elements' },
  { token: '--radius-full', value: '9999px', description: 'Fully rounded (pills, avatars)' },
];

export function ShadowsPage() {
  return (
    <div style={{ maxWidth: '960px' }}>
      <h1 style={{
        fontSize: 'var(--text-4xl)',
        fontWeight: 'var(--font-bold)',
        color: 'var(--text-primary)',
        marginBottom: '0.5rem',
      }}>Shadows & Borders</h1>
      <p style={{
        fontSize: 'var(--text-md)',
        color: 'var(--text-secondary)',
        lineHeight: 'var(--leading-relaxed)',
        marginBottom: '2rem',
      }}>
        Elevation and containment tokens for building layered interfaces. Vulpes uses
        minimal, precise 2px border radius across all elements for a sharp, technical
        aesthetic.
      </p>

      {/* Shadows */}
      <h2 style={{
        fontSize: 'var(--text-2xl)',
        fontWeight: 'var(--font-semibold)',
        color: 'var(--text-primary)',
        marginBottom: '1rem',
        paddingBottom: '0.5rem',
        borderBottom: '1px solid var(--border)',
      }}>Shadows</h2>

      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(3, 1fr)',
        gap: '1.5rem',
        marginBottom: '3rem',
      }}>
        {shadowTokens.map(({ token, description }) => (
          <div key={token} style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '1rem',
          }}>
            <div style={{
              background: 'var(--bg-secondary)',
              border: '1px solid var(--border)',
              borderRadius: 'var(--radius)',
              boxShadow: `var(${token})`,
              padding: '2rem',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              minHeight: '120px',
            }}>
              <span style={{
                fontSize: 'var(--text-lg)',
                color: 'var(--text-primary)',
                fontWeight: 'var(--font-medium)',
              }}>Card</span>
            </div>
            <div>
              <code style={{
                fontFamily: 'var(--font-mono)',
                fontSize: 'var(--text-xs)',
                color: 'var(--accent)',
                display: 'block',
                marginBottom: '0.25rem',
              }}>{token}</code>
              <span style={{
                fontSize: 'var(--text-xs)',
                color: 'var(--text-muted)',
              }}>{description}</span>
            </div>
          </div>
        ))}
      </div>

      {/* Stacked Shadow Demo */}
      <h2 style={{
        fontSize: 'var(--text-2xl)',
        fontWeight: 'var(--font-semibold)',
        color: 'var(--text-primary)',
        marginBottom: '1rem',
        paddingBottom: '0.5rem',
        borderBottom: '1px solid var(--border)',
      }}>Elevation Layers</h2>

      <div style={{
        position: 'relative',
        padding: '3rem 2rem',
        marginBottom: '3rem',
        background: 'var(--bg-secondary)',
        borderRadius: 'var(--radius)',
        border: '1px solid var(--border)',
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        minHeight: '200px',
      }}>
        <div style={{
          position: 'relative',
          width: '280px',
          height: '140px',
        }}>
          {/* Background layer */}
          <div style={{
            position: 'absolute',
            inset: '30px 0 0 0',
            background: 'var(--bg-secondary)',
            border: '1px solid var(--border)',
            borderRadius: 'var(--radius)',
            boxShadow: 'var(--shadow-sm)',
          }}>
            <div style={{
              position: 'absolute',
              bottom: '8px',
              left: '8px',
              fontSize: 'var(--text-xs)',
              color: 'var(--text-muted)',
              fontFamily: 'var(--font-mono)',
            }}>sm</div>
          </div>
          {/* Middle layer */}
          <div style={{
            position: 'absolute',
            top: '15px',
            left: '20px',
            right: '20px',
            bottom: '15px',
            background: 'var(--bg-secondary)',
            border: '1px solid var(--border)',
            borderRadius: 'var(--radius)',
            boxShadow: 'var(--shadow-md)',
          }}>
            <div style={{
              position: 'absolute',
              bottom: '8px',
              left: '8px',
              fontSize: 'var(--text-xs)',
              color: 'var(--text-muted)',
              fontFamily: 'var(--font-mono)',
            }}>md</div>
          </div>
          {/* Top layer */}
          <div style={{
            position: 'absolute',
            top: 0,
            left: '40px',
            right: '40px',
            bottom: '30px',
            background: 'var(--bg-secondary)',
            border: '1px solid var(--border)',
            borderRadius: 'var(--radius)',
            boxShadow: 'var(--shadow-lg)',
          }}>
            <div style={{
              position: 'absolute',
              bottom: '8px',
              left: '8px',
              fontSize: 'var(--text-xs)',
              color: 'var(--text-muted)',
              fontFamily: 'var(--font-mono)',
            }}>lg</div>
          </div>
        </div>
      </div>

      {/* Border Radius */}
      <h2 style={{
        fontSize: 'var(--text-2xl)',
        fontWeight: 'var(--font-semibold)',
        color: 'var(--text-primary)',
        marginBottom: '1rem',
        paddingBottom: '0.5rem',
        borderBottom: '1px solid var(--border)',
      }}>Border Radius</h2>

      <div style={{
        padding: '1rem 1.25rem',
        background: 'var(--accent-subtle)',
        borderRadius: 'var(--radius)',
        border: '1px solid var(--border)',
        marginBottom: '1.5rem',
        fontSize: 'var(--text-sm)',
        color: 'var(--text-secondary)',
        lineHeight: 'var(--leading-relaxed)',
      }}>
        <strong style={{ color: 'var(--text-primary)' }}>Design decision:</strong>{' '}
        Vulpes intentionally uses a uniform 2px radius for sm, md, and lg. This creates
        a precise, technical aesthetic. The only exception is <code style={{
          fontFamily: 'var(--font-mono)',
          fontSize: 'var(--text-xs)',
        }}>--radius-full</code> for
        pill shapes and circular elements.
      </div>

      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(4, 1fr)',
        gap: '1.5rem',
        marginBottom: '3rem',
      }}>
        {radiusTokens.map(({ token, value, description }) => (
          <div key={token} style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '0.75rem',
          }}>
            <div style={{
              width: token === '--radius-full' ? '80px' : '80px',
              height: token === '--radius-full' ? '80px' : '80px',
              background: 'var(--accent)',
              borderRadius: `var(${token})`,
              opacity: 0.8,
            }} />
            <div style={{ textAlign: 'center' }}>
              <code style={{
                fontFamily: 'var(--font-mono)',
                fontSize: 'var(--text-xs)',
                color: 'var(--accent)',
                display: 'block',
                marginBottom: '0.25rem',
              }}>{token}</code>
              <span style={{
                fontSize: 'var(--text-xs)',
                color: 'var(--text-muted)',
                display: 'block',
              }}>{value}</span>
              <span style={{
                fontSize: 'var(--text-xs)',
                color: 'var(--text-muted)',
                display: 'block',
                marginTop: '0.25rem',
              }}>{description}</span>
            </div>
          </div>
        ))}
      </div>

      {/* Token Reference */}
      <h2 style={{
        fontSize: 'var(--text-2xl)',
        fontWeight: 'var(--font-semibold)',
        color: 'var(--text-primary)',
        marginBottom: '1rem',
        paddingBottom: '0.5rem',
        borderBottom: '1px solid var(--border)',
      }}>Token Reference</h2>

      <TokenTable tokens={[
        ...shadowTokens,
        ...radiusTokens.map(({ token, description }) => ({ token, description })),
      ]} />

      {/* Usage */}
      <h2 style={{
        fontSize: 'var(--text-2xl)',
        fontWeight: 'var(--font-semibold)',
        color: 'var(--text-primary)',
        marginTop: '2rem',
        marginBottom: '1rem',
        paddingBottom: '0.5rem',
        borderBottom: '1px solid var(--border)',
      }}>Usage</h2>

      <CodeBlock language="css">{`/* Elevation */
.card {
  box-shadow: var(--shadow-sm);
  border-radius: var(--radius);
}

.dropdown {
  box-shadow: var(--shadow-md);
}

.modal {
  box-shadow: var(--shadow-lg);
}

/* Pill shape */
.badge {
  border-radius: var(--radius-full);
}`}</CodeBlock>
    </div>
  );
}
