import { CodeBlock } from '@docs/components/CodeBlock';
import './IntroductionPage.css';

export function IntroductionPage() {
  return (
    <div className="intro-page">
      <h1 className="intro-page__title">Vulpes Design System</h1>
      <p className="intro-page__subtitle">The design language of TidyFox</p>

      <section className="intro-page__section">
        <h2>Principles</h2>
        <ul className="intro-page__principles">
          <li><strong>Dark theme</strong> -- designed exclusively for dark mode</li>
          <li><strong>OKLch color space</strong> -- perceptually uniform colors for consistent contrast</li>
          <li><strong>2px radius</strong> -- sharp, minimal border radii throughout</li>
          <li><strong>0.15s transitions</strong> -- fast, snappy interactions</li>
          <li><strong>System fonts</strong> -- native font stack for performance and platform feel</li>
          <li><strong>Lucide icons</strong> -- consistent, lightweight icon set</li>
          <li><strong>Minimal shadows</strong> -- subtle depth cues, never heavy</li>
        </ul>
      </section>

      <section className="intro-page__section">
        <h2>Getting started</h2>
        <p>Import tokens and components from the Vulpes library:</p>
        <CodeBlock
          language="tsx"
          code={`import { ThemeProvider, Button, Card } from '@vulpes';
import '@vulpes/tokens/index.css';

function App() {
  return (
    <ThemeProvider>
      <Card>
        <Button variant="primary">Get started</Button>
      </Card>
    </ThemeProvider>
  );
}`}
        />
        <p>
          Wrap your application in <code>ThemeProvider</code> to initialize
          the dark theme. All components read design tokens from
          CSS custom properties defined in the token stylesheets.
        </p>
      </section>
    </div>
  );
}
