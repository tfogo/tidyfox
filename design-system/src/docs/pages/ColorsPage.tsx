import { ColorSwatch } from '../components/ColorSwatch';
import { TokenTable } from '../components/TokenTable';

const surfaceTokens = [
  { token: '--bg-primary', description: 'Page background' },
  { token: '--bg-secondary', description: 'Cards, panels, headers, and secondary surfaces' },
  { token: '--bg-tertiary', description: 'Recessed or inset areas' },
  { token: '--bg-hover', description: 'Hover state background' },
];

const textTokens = [
  { token: '--text-primary', description: 'Primary text' },
  { token: '--text-secondary', description: 'Supporting text' },
  { token: '--text-muted', description: 'Muted, disabled, or hint text' },
];

const accentTokens = [
  { token: '--accent', description: 'Primary accent (TidyFox orange)' },
  { token: '--accent-light', description: 'Light accent variant' },
  { token: '--accent-dark', description: 'Dark accent variant' },
  { token: '--accent-subtle', description: 'Subtle accent (10% opacity)' },
  { token: '--accent-glow', description: 'Glow accent (25% opacity)' },
];

const semanticTokens = [
  { token: '--success', description: 'Success state' },
  { token: '--success-subtle', description: 'Subtle success background' },
  { token: '--warning', description: 'Warning state' },
  { token: '--destructive', description: 'Destructive/error state' },
];

const borderTokens = [
  { token: '--border', description: 'Default border' },
  { token: '--border-medium', description: 'Emphasized border' },
];

interface ColorGroupProps {
  title: string;
  tokens: { token: string; description: string }[];
}

function ColorGroup({ title, tokens }: ColorGroupProps) {
  return (
    <section style={{ marginBottom: '2.5rem' }}>
      <h3 style={{
        fontSize: 'var(--text-lg)',
        fontWeight: 'var(--font-semibold)',
        color: 'var(--text-primary)',
        marginBottom: '1rem',
        paddingBottom: '0.5rem',
        borderBottom: '1px solid var(--border)',
      }}>{title}</h3>
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))',
        gap: '0.75rem',
      }}>
        {tokens.map(({ token, description }) => (
          <ColorSwatch
            key={token}
            token={token}
            description={description}
          />
        ))}
      </div>
    </section>
  );
}

export function ColorsPage() {
  return (
    <div style={{ maxWidth: '960px' }}>
      <h1 style={{
        fontSize: 'var(--text-4xl)',
        fontWeight: 'var(--font-bold)',
        color: 'var(--text-primary)',
        marginBottom: '0.5rem',
      }}>Colors</h1>
      <p style={{
        fontSize: 'var(--text-md)',
        color: 'var(--text-secondary)',
        lineHeight: 'var(--leading-relaxed)',
        marginBottom: '2rem',
      }}>
        All colors in Vulpes are defined using the OKLch color space, which provides
        perceptually uniform lightness and predictable color mixing. OKLch uses three
        channels: Lightness (0-100%), Chroma (saturation), and Hue (0-360 degrees).
      </p>

      <div style={{
        padding: '1rem 1.25rem',
        background: 'var(--accent-subtle)',
        borderRadius: 'var(--radius)',
        border: '1px solid var(--border)',
        marginBottom: '2.5rem',
        fontSize: 'var(--text-sm)',
        color: 'var(--text-secondary)',
        lineHeight: 'var(--leading-relaxed)',
      }}>
        <strong style={{ color: 'var(--text-primary)' }}>Dark theme:</strong>{' '}
        Vulpes is a dark-only design system. All tokens are defined
        in <code style={{ fontFamily: 'var(--font-mono)', fontSize: 'var(--text-xs)' }}>:root</code>.
      </div>

      <ColorGroup title="Surfaces" tokens={surfaceTokens} />
      <ColorGroup title="Text" tokens={textTokens} />
      <ColorGroup title="Accent" tokens={accentTokens} />
      <ColorGroup title="Semantic" tokens={semanticTokens} />
      <ColorGroup title="Borders" tokens={borderTokens} />

      <section style={{ marginTop: '3rem' }}>
        <h2 style={{
          fontSize: 'var(--text-2xl)',
          fontWeight: 'var(--font-semibold)',
          color: 'var(--text-primary)',
          marginBottom: '1rem',
        }}>Token Reference</h2>
        <TokenTable
          tokens={[
            ...surfaceTokens,
            ...textTokens,
            ...accentTokens,
            ...semanticTokens,
            ...borderTokens,
          ]}
        />
      </section>
    </div>
  );
}
