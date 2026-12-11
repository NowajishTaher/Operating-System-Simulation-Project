// Gantt chart for CPU scheduling results (also used by the Task Manager).
//
//   segments     = result.gantt → [{ pid, start, end }]  (pid === null means CPU idle)
//   pids         = optional list of process IDs; fixes each process's color so the
//                  same process has the same color in every chart and table
//   visibleUntil = optional time; only the part of the schedule BEFORE this time is
//                  drawn, with a playhead (used for the Task Manager's step/play controls)

const GANTT_UNIT = 34; // minimum width in pixels of one time unit; wide charts scroll sideways

export const PROCESS_COLORS = Array.from({ length: 10 }, (_, i) => `var(--p${i + 1})`);

/** Color for the i-th item (wraps around after 10). */
export function colorByIndex(i) {
  return PROCESS_COLORS[((i % 10) + 10) % 10];
}

export default function GanttChart({ segments, pids, visibleUntil, title = "Gantt chart" }) {
  if (!segments || segments.length === 0) return null;

  const start = segments[0].start;
  const end = segments[segments.length - 1].end;
  const total = end - start;

  const order = pids ?? [...new Set(segments.filter((s) => s.pid !== null).map((s) => s.pid))];
  const colorOf = (pid) => colorByIndex(order.indexOf(pid));
  const percent = (time) => ((time - start) / total) * 100;

  const animated = visibleUntil === undefined;
  const limit = animated ? end : Math.min(Math.max(visibleUntil, start), end);

  // Only the part of each segment that has already happened.
  const visible = segments
    .filter((s) => s.start < limit)
    .map((s) => ({ ...s, end: Math.min(s.end, limit) }));

  // Time labels: every point where a block starts or ends.
  const ticks = [...new Set([start, ...segments.map((s) => s.end)])];
  const hasIdle = segments.some((s) => s.pid === null);

  const summary = segments
    .map((s) => `${s.pid ?? "idle"} from ${s.start} to ${s.end}`)
    .join(", ");

  return (
    <figure className="gantt">
      <figcaption className="gantt-title">{title}</figcaption>

      <div className="gantt-scroll">
        <div className="gantt-inner" style={{ minWidth: `${total * GANTT_UNIT}px` }}>
          <div className="gantt-track" role="img" aria-label={`${title}: ${summary}`}>
            {visible.map((s, i) => (
              <div
                key={`${s.pid}-${s.start}`}
                className={`gantt-block${s.pid === null ? " idle" : ""}`}
                style={{
                  left: `${percent(s.start)}%`,
                  width: `${((s.end - s.start) / total) * 100}%`,
                  ...(s.pid !== null ? { background: colorOf(s.pid) } : {}),
                  ...(animated ? { animationDelay: `${i * 70}ms` } : { animation: "none" }),
                }}
                title={`${s.pid ?? "Idle"}: ${s.start} → ${s.end}`}
              >
                {s.pid ?? "idle"}
              </div>
            ))}
          </div>

          <div className="gantt-axis" aria-hidden="true">
            {ticks.map((t) => (
              <span key={t} className="gantt-tick" style={{ left: `${percent(t)}%` }}>
                {t}
              </span>
            ))}
          </div>

          {!animated && (
            <div className="gantt-playhead" style={{ left: `${percent(limit)}%` }} aria-hidden="true">
              <span>t = {limit}</span>
            </div>
          )}
        </div>
      </div>

      <ul className="legend" aria-label="Process colors">
        {order.map((pid) => (
          <li key={pid}>
            <span className="legend-swatch" style={{ background: colorOf(pid) }} />
            {pid}
          </li>
        ))}
        {hasIdle && (
          <li>
            <span className="legend-swatch idle" />
            Idle
          </li>
        )}
      </ul>
    </figure>
  );
}
