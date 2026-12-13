import { CodeBlock } from '../components/CodeBlock';

const animations: {
  name: string;
  description: string;
  css: string;
}[] = [
  {
    name: 'progress-indeterminate',
    description: 'Sliding bar for indeterminate progress indicators.',
    css: 'animation: progress-indeterminate 1.5s ease-in-out infinite',
  },
  {
    name: 'modalOverlayFadeIn',
    description: 'Fade in overlay backdrop when opening modals.',
    css: 'animation: modalOverlayFadeIn 0.2s ease forwards',
  },
  {
    name: 'modalSlideUp',
    description: 'Slide up and fade in for modal content panels.',
    css: 'animation: modalSlideUp 0.25s ease forwards',
  },
];

function ProgressDemo() {
  return (
    <div style={{
      width: '200px',
      height: '4px',
      background: 'var(--bg-secondary)',
      borderRadius: 'var(--radius-full)',
      overflow: 'hidden',
    }}>
      <div style={{
        height: '100%',
        background: 'var(--accent)',
        borderRadius: 'var(--radius-full)',
        animation: 'progress-indeterminate 1.5s ease-in-out infinite',
      }} />
    </div>
  );
}

function ModalDemo() {
  return (
    <div style={{
      position: 'relative',
      width: '200px',
      height: '100px',
      background: 'var(--bg-secondary)',
      borderRadius: 'var(--radius)',
      overflow: 'hidden',
    }}>
      <div style={{
        position: 'absolute',
        inset: 0,
        background: 'oklch(0% 0 0 / 0.5)',
        animation: 'modalOverlayFadeIn 0.2s ease forwards',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}>
        <div style={{
          width: '120px',
          height: '60px',
          background: 'var(--bg-secondary)',
          border: '1px solid var(--border)',
          borderRadius: 'var(--radius)',
          animation: 'modalSlideUp 0.25s ease forwards',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: 'var(--text-xs)',
          color: 'var(--text-secondary)',
        }}>Modal</div>
      </div>
    </div>
  );
}

const demoComponents: Record<string, React.ReactNode> = {
  'progress-indeterminate': <ProgressDemo />,
  modalOverlayFadeIn: <ModalDemo />,
  modalSlideUp: <ModalDemo />,
};

export function AnimationsPage() {
  return (
    <div style={{ maxWidth: '960px' }}>
      <h1 style={{
        fontSize: 'var(--text-4xl)',
        fontWeight: 'var(--font-bold)',
        color: 'var(--text-primary)',
        marginBottom: '0.5rem',
      }}>Animations</h1>
      <p style={{
        fontSize: 'var(--text-md)',
        color: 'var(--text-secondary)',
        lineHeight: 'var(--leading-normal)',
        marginBottom: '2rem',
      }}>
        Keyframe animations and transition tokens for interactive feedback and loading
        states. Shared keyframes are defined in the token layer. Components like Spinner
        and Button define their own local spin keyframes.
      </p>

      {/* Transition Tokens */}
      <h2 style={{
        fontSize: 'var(--text-2xl)',
        fontWeight: 'var(--font-semibold)',
        color: 'var(--text-primary)',
        marginBottom: '1rem',
        paddingBottom: '0.5rem',
        borderBottom: '1px solid var(--border)',
      }}>Transitions</h2>

      <div style={{
        display: 'grid',
        gridTemplateColumns: '1fr 1fr',
        gap: '1rem',
        marginBottom: '3rem',
      }}>
        {[
          { token: '--transition-fast', value: '0.15s ease', use: 'Hover states, toggles' },
          { token: '--transition-normal', value: '0.2s ease', use: 'Panel reveals, fades' },
        ].map(({ token, value, use }) => (
          <div key={token} style={{
            padding: '1.25rem',
            background: 'var(--bg-secondary)',
            border: '1px solid var(--border)',
            borderRadius: 'var(--radius)',
          }}>
            <code style={{
              fontFamily: 'var(--font-mono)',
              fontSize: 'var(--text-xs)',
              color: 'var(--accent)',
              display: 'block',
              marginBottom: '0.5rem',
            }}>{token}</code>
            <div style={{
              fontSize: 'var(--text-sm)',
              color: 'var(--text-primary)',
              marginBottom: '0.25rem',
            }}>{value}</div>
            <div style={{
              fontSize: 'var(--text-xs)',
              color: 'var(--text-muted)',
            }}>{use}</div>
          </div>
        ))}
      </div>

      {/* Animation Demos */}
      <h2 style={{
        fontSize: 'var(--text-2xl)',
        fontWeight: 'var(--font-semibold)',
        color: 'var(--text-primary)',
        marginBottom: '1rem',
        paddingBottom: '0.5rem',
        borderBottom: '1px solid var(--border)',
      }}>Keyframe Animations</h2>

      <div style={{
        display: 'flex',
        flexDirection: 'column',
        gap: '1rem',
        marginBottom: '3rem',
      }}>
        {animations.map(({ name, description, css }) => (
          <div key={name} style={{
            padding: '1.25rem',
            background: 'var(--bg-secondary)',
            border: '1px solid var(--border)',
            borderRadius: 'var(--radius)',
          }}>
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'flex-start',
              marginBottom: '1rem',
            }}>
              <div>
                <code style={{
                  fontFamily: 'var(--font-mono)',
                  fontSize: 'var(--text-sm)',
                  color: 'var(--accent)',
                  display: 'block',
                  marginBottom: '0.25rem',
                }}>{name}</code>
                <p style={{
                  fontSize: 'var(--text-xs)',
                  color: 'var(--text-secondary)',
                  margin: 0,
                }}>{description}</p>
              </div>
              <code style={{
                fontFamily: 'var(--font-mono)',
                fontSize: 'var(--text-xs)',
                color: 'var(--text-muted)',
                whiteSpace: 'nowrap',
                flexShrink: 0,
                marginLeft: '1rem',
              }}>{css}</code>
            </div>
            <div style={{
              padding: '1.5rem',
              background: 'var(--bg-secondary)',
              borderRadius: 'var(--radius)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              minHeight: '60px',
            }}>
              {demoComponents[name]}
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

      <CodeBlock language="css">{`/* Hover transition */
.button {
  transition: background var(--transition-fast),
              border-color var(--transition-fast);
}

/* Modal appearance */
.modal-overlay {
  animation: modalOverlayFadeIn 0.2s ease forwards;
}
.modal-content {
  animation: modalSlideUp 0.25s ease forwards;
}`}</CodeBlock>
    </div>
  );
}
