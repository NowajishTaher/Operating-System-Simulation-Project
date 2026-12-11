// Top bar: brand, current section name, and the menu button that opens the
// sidebar on tablets and phones (the button is hidden on wide screens).
export default function Navbar({ onMenuClick, menuOpen = false, sectionLabel = "" }) {
  return (
    <header className="navbar">
      <button
        type="button"
        className="navbar-menu"
        aria-label={menuOpen ? "Close navigation" : "Open navigation"}
        aria-expanded={menuOpen}
        aria-controls="app-sidebar"
        onClick={onMenuClick}
      >
        <span className="menu-bars" aria-hidden="true" />
      </button>

      <div className="navbar-brand">
        <span className="brand-mark" aria-hidden="true">OS</span>
        <span className="brand-name">Simulator</span>
      </div>

      {sectionLabel && <div className="navbar-section">{sectionLabel}</div>}
    </header>
  );
}
