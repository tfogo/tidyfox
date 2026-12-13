import './TokenTable.css';

export interface Token {
  name?: string;
  value?: string;
  token?: string;
  description?: string;
  preview?: string;
}

interface TokenTableProps {
  tokens: Token[];
}

export function TokenTable({ tokens }: TokenTableProps) {
  const hasPreview = tokens.some(t => t.preview);

  return (
    <div className="token-table-wrapper">
      <table className="token-table">
        <thead>
          <tr>
            <th>Token</th>
            <th>Value</th>
            {hasPreview && <th>Preview</th>}
          </tr>
        </thead>
        <tbody>
          {tokens.map(t => {
            const displayName = t.name ?? t.token ?? '';
            const displayValue = t.value ?? t.description ?? '';

            return (
              <tr key={displayName}>
                <td><code>{displayName}</code></td>
                <td>{displayValue}</td>
                {hasPreview && (
                  <td>
                    {t.preview && (
                      <div
                        className="token-table__preview"
                        style={{ background: t.preview }}
                      />
                    )}
                  </td>
                )}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
