import './Header.css';

export function Header() {
  return (
    <header className="docs-header">
      <div className="docs-header__left">
        <img src="/logo.png" alt="Vulpes" className="docs-header__logo" />
        <span className="docs-header__title">Vulpes</span>
      </div>
    </header>
  );
}
