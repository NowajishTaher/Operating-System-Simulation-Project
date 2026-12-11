import { colorByIndex } from "./GanttChart.jsx";

// Visualizations for the non-CPU categories. Each takes the data an algorithm returns.
//   MemoryBlocks   → Memory Allocation (First / Best / Worst Fit)
//   PageFrames     → Page Replacement (FIFO / LRU / Optimal)
//   DiskPath       → Disk Scheduling (all six algorithms)
//   SequenceChain  → Banker's Algorithm safe sequence
// (CPU scheduling uses GanttChart.jsx instead.)

// "P3" → 3. Used so the same process always gets the same color.
const numberIn = (name) => Number(String(name).replace(/\D/g, "")) || 0;

// ---------------------------------------------------------------------------
// Memory allocation
// blocks      = result.blocks      unallocated = [{ process, size }]
// ---------------------------------------------------------------------------
export function MemoryBlocks({ blocks, unallocated = [] }) {
  const largest = Math.max(...blocks.map((b) => b.size));

  return (
    <div className="mem">
      {blocks.map((b) => (
        <div className="mem-row" key={b.index}>
          <div className="mem-label">
            <strong>Block {b.index + 1}</strong>
            <span>{b.size}</span>
          </div>

          <div className="mem-lane">
            <div
              className={`mem-bar${b.free ? " free" : ""}`}
              style={{ width: `${(b.size / largest) * 100}%` }}
              title={
                b.free
                  ? `Block ${b.index + 1} (${b.size}): free`
                  : `Block ${b.index + 1} (${b.size}): ${b.process} uses ${b.processSize}, ${b.internalFragmentation} wasted`
              }
            >
              {b.free ? (
                <span className="mem-free-label">free</span>
              ) : (
                <>
                  <div
                    className="mem-used"
                    style={{ flex: b.processSize, background: colorByIndex(numberIn(b.process) - 1) }}
                  >
                    <span>
                      {b.process} · {b.processSize}
                    </span>
                  </div>
                  {b.internalFragmentation > 0 && (
                    <div className="mem-frag" style={{ flex: b.internalFragmentation }}>
                      <span>{b.internalFragmentation} wasted</span>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      ))}

      <ul className="legend" aria-label="Memory legend">
        <li>
          <span className="legend-swatch" style={{ background: "var(--p4)" }} />
          Process
        </li>
        <li>
          <span className="legend-swatch frag" />
          Internal fragmentation
        </li>
        <li>
          <span className="legend-swatch free" />
          Free block
        </li>
      </ul>

      {unallocated.length > 0 && (
        <p className="mem-unallocated">
          <strong>Not allocated (no block large enough):</strong>{" "}
          {unallocated.map((u) => (
            <span className="chip chip-danger" key={u.process}>
              {u.process} · {u.size}
            </span>
          ))}
        </p>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Page replacement
// steps = result.steps → [{ step, page, frames, hit, slot, replaced, detail }]
// ---------------------------------------------------------------------------
export function PageFrames({ steps, frameCount }) {
  return (
    <div className="table-wrap">
      <table className="frames-table">
        <thead>
          <tr>
            <th scope="row" className="row-head">
              Reference
            </th>
            {steps.map((s) => (
              <th scope="col" key={s.step} className="ref-cell">
                {s.page}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {Array.from({ length: frameCount }, (_, f) => (
            <tr key={f}>
              <th scope="row" className="row-head">
                Frame {f + 1}
              </th>
              {steps.map((s) => {
                const value = s.frames[f];
                const changed = !s.hit && s.slot === f; // the frame that was loaded this step
                return (
                  <td
                    key={s.step}
                    title={`Step ${s.step}: ${s.detail}`}
                    className={`frame-cell${value === null ? " empty" : ""}${changed ? " changed" : ""}`}
                    style={value !== null ? { "--cell": colorByIndex(value) } : undefined}
                  >
                    {value === null ? "" : value}
                  </td>
                );
              })}
            </tr>
          ))}
          <tr className="out-row">
            <th scope="row" className="row-head">
              Replaced
            </th>
            {steps.map((s) => (
              <td key={s.step}>{s.replaced === null ? "–" : s.replaced}</td>
            ))}
          </tr>
          <tr className="result-row">
            <th scope="row" className="row-head">
              Result
            </th>
            {steps.map((s) => (
              <td key={s.step} className={s.hit ? "is-hit" : "is-fault"}>
                {s.hit ? "Hit" : "Fault"}
              </td>
            ))}
          </tr>
        </tbody>
      </table>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Disk scheduling: the head position over time.
// Cylinders run left → right; each row down is the next move of the head.
//   path  = result.path (starts with the head position)
//   moves = result.moves (tells us which moves are return jumps and which stops are requests)
// ---------------------------------------------------------------------------
export function DiskPath({ path, moves, diskSize }) {
  const WIDTH = 720;
  const PAD_X = 36;
  const TOP = 40;
  const ROW = 36;
  const height = TOP + (path.length - 1) * ROW + 28;

  const x = (cylinder) => PAD_X + (cylinder / (diskSize - 1)) * (WIDTH - 2 * PAD_X);
  const y = (index) => TOP + index * ROW;

  // Axis labels: both ends plus three evenly spaced values.
  const axis = [...new Set([0, 1, 2, 3, 4].map((k) => Math.round((k * (diskSize - 1)) / 4)))];

  return (
    <div className="disk-wrap">
      <svg
        className="disk-svg"
        viewBox={`0 0 ${WIDTH} ${height}`}
        role="img"
        aria-label={`Disk head movement: ${path.join(", ")}`}
      >
        {axis.map((c) => (
          <g key={c}>
            <line className="disk-grid" x1={x(c)} x2={x(c)} y1={TOP - 12} y2={height - 14} />
            <text className="disk-axis" x={x(c)} y={16} textAnchor="middle">
              {c}
            </text>
          </g>
        ))}

        {/* Lines between consecutive stops (dashed = return jump) */}
        {path.slice(1).map((position, i) => (
          <line
            key={`line-${i}`}
            className={`disk-line${moves[i].via === "jump" ? " jump" : ""}`}
            x1={x(path[i])}
            y1={y(i)}
            x2={x(position)}
            y2={y(i + 1)}
          />
        ))}

        {/* Stops: head start, requests served, and disk-edge turnarounds */}
        {path.map((position, i) => {
          const kind = i === 0 ? "start" : moves[i - 1].isRequest ? "request" : "edge";
          // Put the number on the side AWAY from the lines that meet at this point.
          const side = (neighbor) => (neighbor === undefined ? 0 : Math.sign(neighbor - position));
          const labelRight = side(path[i - 1]) + side(path[i + 1]) <= 0;
          return (
            <g key={`dot-${i}`}>
              <circle className={`disk-dot ${kind}`} cx={x(position)} cy={y(i)} r={kind === "start" ? 7 : 5} />
              <text
                className="disk-label"
                x={x(position) + (labelRight ? 11 : -11)}
                y={y(i) + 4}
                textAnchor={labelRight ? "start" : "end"}
              >
                {position}
                {kind === "start" ? " (head)" : ""}
              </text>
            </g>
          );
        })}
      </svg>

      <ul className="legend" aria-label="Disk legend">
        <li>
          <span className="legend-dot start" />
          Start
        </li>
        <li>
          <span className="legend-dot request" />
          Request served
        </li>
        <li>
          <span className="legend-dot edge" />
          Disk end (no request)
        </li>
        <li>
          <span className="legend-line jump" />
          Return jump
        </li>
      </ul>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Banker's algorithm: the order in which processes can safely finish.
// items = ["P1", "P3", …]
// ---------------------------------------------------------------------------
export function SequenceChain({ items, emptyText = "No sequence." }) {
  if (items.length === 0) return <p className="empty-state">{emptyText}</p>;

  return (
    <ol className="chain" aria-label={`Sequence: ${items.join(" then ")}`}>
      {items.map((name, i) => (
        <li className="chain-item" key={name}>
          <span className="chain-node" style={{ "--node": colorByIndex(numberIn(name)) }}>
            {name}
          </span>
          {i < items.length - 1 && (
            <span className="chain-arrow" aria-hidden="true">
              →
            </span>
          )}
        </li>
      ))}
    </ol>
  );
}

// ---------------------------------------------------------------------------
// Default export: pick a visualization by name.
//   <Visualization type="memory" blocks={…} />
// ---------------------------------------------------------------------------
export default function Visualization({ type, ...props }) {
  switch (type) {
    case "memory":
      return <MemoryBlocks {...props} />;
    case "pages":
      return <PageFrames {...props} />;
    case "disk":
      return <DiskPath {...props} />;
    case "sequence":
      return <SequenceChain {...props} />;
    default:
      return null;
  }
}
