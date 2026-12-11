// A selectable card used to choose an algorithm (works like a radio button).
// Wrap several cards in <AlgorithmGrid> so they line up and are announced as a group.

export function AlgorithmGrid({ label, children }) {
  return (
    <div className="algo-grid" role="radiogroup" aria-label={label}>
      {children}
    </div>
  );
}

export default function AlgorithmCard({ title, tag, description, selected = false, onSelect }) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      className={`algo-card${selected ? " selected" : ""}`}
      onClick={onSelect}
    >
      {tag && <span className="algo-card-tag">{tag}</span>}
      <span className="algo-card-title">{title}</span>
      {description && <span className="algo-card-desc">{description}</span>}
    </button>
  );
}
