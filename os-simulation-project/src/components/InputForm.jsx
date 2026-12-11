import { useId } from "react";

// ---------------------------------------------------------------------------
// Input helpers. Form fields hold TEXT while the user types; these functions
// turn that text into numbers for the algorithms. Anything that is not a plain
// number becomes NaN, and the algorithm's own validation then reports it.
// ---------------------------------------------------------------------------

const NUMBER_PATTERN = /^[+-]?\d+(\.\d+)?$/;

/** "12" → 12, "" or "abc" → NaN */
export function toNumber(text) {
  const s = String(text ?? "").trim();
  return NUMBER_PATTERN.test(s) ? Number(s) : NaN;
}

/** "98, 183  37" → [98, 183, 37]  (commas, spaces, semicolons all work) */
export function parseNumberList(text) {
  return String(text ?? "")
    .split(/[\s,;]+/)
    .filter(Boolean)
    .map(toNumber);
}

/** Process-editor rows (strings) → process objects for the CPU algorithms. */
export function rowsToProcesses(rows, includePriority = false) {
  return rows.map((r) => ({
    pid: r.pid,
    arrival: toNumber(r.arrival),
    burst: toNumber(r.burst),
    ...(includePriority ? { priority: toNumber(r.priority) } : {}),
  }));
}

/** Error thrown by an algorithm → list of messages for <InputForm errors={…}>. */
export function errorMessages(error) {
  return String(error?.message ?? error).split("\n");
}

// ---------------------------------------------------------------------------
// Form shell
// ---------------------------------------------------------------------------

/**
 * Panel with a title, the form fields (children), an error box, and the
 * standard buttons. A button is only shown if its handler is passed.
 */
export default function InputForm({
  title,
  subtitle,
  children,
  onSubmit,
  onReset,
  onLoadSample,
  submitLabel = "Run simulation",
  errors = [],
}) {
  const handleSubmit = (event) => {
    event.preventDefault();
    onSubmit?.();
  };

  return (
    <form className="panel input-form" onSubmit={handleSubmit} noValidate>
      <div className="panel-head">
        <h3 className="panel-title">{title}</h3>
        {subtitle && <p className="panel-sub">{subtitle}</p>}
      </div>

      <div className="form-body">{children}</div>

      {errors.length > 0 && (
        <div className="alert alert-error" role="alert">
          <strong>Please fix the following:</strong>
          <ul>
            {errors.map((message, i) => (
              <li key={i}>{message}</li>
            ))}
          </ul>
        </div>
      )}

      <div className="form-actions">
        <button type="submit" className="btn btn-primary">
          {submitLabel}
        </button>
        {onLoadSample && (
          <button type="button" className="btn btn-secondary" onClick={onLoadSample}>
            Load example
          </button>
        )}
        {onReset && (
          <button type="button" className="btn btn-ghost" onClick={onReset}>
            Reset
          </button>
        )}
      </div>
    </form>
  );
}

// ---------------------------------------------------------------------------
// Simple fields
// ---------------------------------------------------------------------------

export function Field({ label, hint, htmlFor, children, className = "" }) {
  return (
    <div className={`field ${className}`}>
      <label htmlFor={htmlFor}>{label}</label>
      {children}
      {hint && <p className="field-hint">{hint}</p>}
    </div>
  );
}

export function TextField({ label, hint, value, onChange, placeholder, inputMode, className }) {
  const id = useId();
  return (
    <Field label={label} hint={hint} htmlFor={id} className={className}>
      <input
        id={id}
        type="text"
        inputMode={inputMode}
        value={value}
        placeholder={placeholder}
        autoComplete="off"
        spellCheck={false}
        onChange={(e) => onChange(e.target.value)}
      />
    </Field>
  );
}

export function SelectField({ label, hint, value, onChange, options, className }) {
  const id = useId();
  return (
    <Field label={label} hint={hint} htmlFor={id} className={className}>
      <select id={id} value={value} onChange={(e) => onChange(e.target.value)}>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </Field>
  );
}

// ---------------------------------------------------------------------------
// Process table editor (CPU Scheduling page and Task Manager page)
// rows = [{ pid, arrival, burst, priority }]  — all values are strings
// ---------------------------------------------------------------------------

export function ProcessEditor({ rows, onChange, showPriority = false, maxRows = 12 }) {
  const update = (index, key, value) =>
    onChange(rows.map((row, i) => (i === index ? { ...row, [key]: value } : row)));

  const remove = (index) => onChange(rows.filter((_, i) => i !== index));

  const add = () => {
    // Next free number: P1, P2, … (never reuses a name that is still in the table).
    const used = rows.map((r) => Number(String(r.pid).replace(/\D/g, "")) || 0);
    const next = Math.max(0, ...used) + 1;
    onChange([...rows, { pid: `P${next}`, arrival: "0", burst: "1", priority: "1" }]);
  };

  const columns = [
    { key: "pid", label: "Process ID", type: "text" },
    { key: "arrival", label: "Arrival time", type: "number" },
    { key: "burst", label: "Burst time", type: "number" },
    ...(showPriority ? [{ key: "priority", label: "Priority", type: "number" }] : []),
  ];

  return (
    <div className={`process-editor${showPriority ? " has-priority" : ""}`}>
      <div className="editor-head" aria-hidden="true">
        {columns.map((c) => (
          <span key={c.key}>{c.label}</span>
        ))}
        <span />
      </div>

      {rows.map((row, i) => (
        <div className="editor-row" key={i}>
          {columns.map((c) => (
            <div className="editor-cell" data-label={c.label} key={c.key}>
              <input
                type={c.type}
                inputMode={c.type === "number" ? "numeric" : undefined}
                min={c.type === "number" ? 0 : undefined}
                step={c.type === "number" ? 1 : undefined}
                value={row[c.key]}
                autoComplete="off"
                aria-label={`Row ${i + 1}: ${c.label}`}
                onChange={(e) => update(i, c.key, e.target.value)}
              />
            </div>
          ))}
          <button
            type="button"
            className="btn btn-icon"
            aria-label={`Remove row ${i + 1}`}
            title="Remove process"
            disabled={rows.length === 1}
            onClick={() => remove(i)}
          >
            ×
          </button>
        </div>
      ))}

      <button type="button" className="btn btn-secondary btn-add" onClick={add} disabled={rows.length >= maxRows}>
        + Add process
      </button>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Matrix editor (Banker's algorithm: Allocation, Max, and the Available vector)
// values = array of rows, each an array of strings
// ---------------------------------------------------------------------------

export function MatrixEditor({ label, rowLabels, colLabels, values, onChange }) {
  const set = (r, c, v) =>
    onChange(values.map((row, i) => (i === r ? row.map((x, j) => (j === c ? v : x)) : row)));

  return (
    <div className="matrix">
      <div className="matrix-label">{label}</div>
      <div className="matrix-scroll">
        <table className="matrix-table">
          <thead>
            <tr>
              <th />
              {colLabels.map((c) => (
                <th key={c} scope="col">
                  {c}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {values.map((row, r) => (
              <tr key={r}>
                <th scope="row">{rowLabels[r]}</th>
                {row.map((v, c) => (
                  <td key={c}>
                    <input
                      type="number"
                      inputMode="numeric"
                      min={0}
                      step={1}
                      value={v}
                      autoComplete="off"
                      aria-label={`${label} ${rowLabels[r] || ""} ${colLabels[c]}`.replace(/\s+/g, " ").trim()}
                      onChange={(e) => set(r, c, e.target.value)}
                    />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
