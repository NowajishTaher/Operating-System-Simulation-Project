import { useEffect } from "react";

// Navigation list. Sections are passed in by App.jsx as:
//   { id, label, hint, accent, group }
//   accent = a CSS color (e.g. "var(--accent-cpu)") used for that item's marker
//   group  = optional heading shown above the first item of each group
// On tablets and phones the sidebar is a slide-in drawer controlled by `open`.
export default function Sidebar({ sections, active, onSelect, open = false, onClose }) {
  // Close the drawer with the Escape key.
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key === "Escape") onClose?.();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  return (
    <>
      {open && <div className="sidebar-overlay" onClick={onClose} aria-hidden="true" />}

      <aside id="app-sidebar" className={`sidebar${open ? " open" : ""}`} aria-label="Main navigation">
        <nav>
          {sections.map((section, i) => {
            const showGroup = section.group && section.group !== sections[i - 1]?.group;
            return (
              <div key={section.id}>
                {showGroup && <p className="sidebar-group">{section.group}</p>}
                <button
                  type="button"
                  className={`sidebar-item${active === section.id ? " active" : ""}`}
                  style={{ "--item-accent": section.accent }}
                  aria-current={active === section.id ? "page" : undefined}
                  onClick={() => onSelect(section.id)}
                >
                  <span className="sidebar-index" aria-hidden="true">
                    {String(i).padStart(2, "0")}
                  </span>
                  <span className="sidebar-text">
                    <span className="sidebar-label">{section.label}</span>
                    {section.hint && <span className="sidebar-hint">{section.hint}</span>}
                  </span>
                </button>
              </div>
            );
          })}
        </nav>

        <p className="sidebar-footnote">All results are calculated in your browser.</p>
      </aside>
    </>
  );
}
