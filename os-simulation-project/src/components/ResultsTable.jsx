// Generic results table plus a row of summary cards.

/** Show whole numbers as-is and decimals with `digits` places: 4 → "4", 5.6667 → "5.67". */
export function fmt(value, digits = 2) {
  if (typeof value !== "number" || !Number.isFinite(value)) return String(value ?? "—");
  // Round first so tiny floating-point noise (55.00000000000001) still counts as a whole number.
  const rounded = Number(value.toFixed(digits));
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(digits);
}

/**
 * columns = [{ key, label, align?: "left" | "center" | "right", render?: (row, index) => node }]
 * rows    = array of objects (each column shows row[key] unless it has a render function)
 * footer  = optional object keyed by column key, shown as a highlighted last row (e.g. averages)
 */
export default function ResultsTable({ columns, rows, caption, footer, rowClassName }) {
  return (
    <div className="table-wrap">
      <table className="data-table">
        {caption && <caption>{caption}</caption>}
        <thead>
          <tr>
            {columns.map((c) => (
              <th key={c.key} scope="col" className={`align-${c.align || "left"}`}>
                {c.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i} className={rowClassName ? rowClassName(row, i) : undefined}>
              {columns.map((c) => (
                <td key={c.key} className={`align-${c.align || "left"}`}>
                  {c.render ? c.render(row, i) : row[c.key]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
        {footer && (
          <tfoot>
            <tr>
              {columns.map((c) => (
                <td key={c.key} className={`align-${c.align || "left"}`}>
                  {footer[c.key] ?? ""}
                </td>
              ))}
            </tr>
          </tfoot>
        )}
      </table>
    </div>
  );
}

/** items = [{ label, value, hint? }] — big-number cards for totals and averages. */
export function SummaryCards({ items }) {
  return (
    <div className="stat-grid">
      {items.map((item) => (
        <div className="stat-card" key={item.label}>
          <span className="stat-label">{item.label}</span>
          <span className="stat-value">{item.value}</span>
          {item.hint && <span className="stat-hint">{item.hint}</span>}
        </div>
      ))}
    </div>
  );
}
