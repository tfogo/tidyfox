import type { ReactNode } from 'react';
import './CodeBlock.css';

interface CodeBlockProps {
  code?: string;
  children?: ReactNode;
  language?: string;
}

export function CodeBlock({ code, children, language }: CodeBlockProps) {
  return (
    <div className="code-block">
      {language && <div className="code-block__language">{language}</div>}
      <pre className="code-block__pre">
        <code>{code ?? children}</code>
      </pre>
    </div>
  );
}
