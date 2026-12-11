import { colorByIndex } from "./GanttChart.jsx";
import { fmt } from "./ResultsTable.jsx";

// Simulated process table for the Task Manager page.
// This is NOT a real system monitor: every row is a process the user entered.
//
//   processes = [{
//     pid, arrival, burst, priority,
//     status:     "new" | "ready" | "running" | "completed",
//     remaining:  CPU time still needed,
//     waiting, turnaround: numbers once the process has completed, otherwise null
//   }]

const STATUS_LABELS = {
  new: "Not arrived",
  ready: "Ready",
  running: "Running",
  completed: "Completed",
};

export function StatusBadge({ status }) {
  return (
    <span className={`status status-${status}`}>
      <span className="status-dot" aria-hidden="true" />
      {STATUS_LABELS[status] ?? status}
    </span>
  );
}

export default function TaskManagerTable({ processes, showPriority = false }) {
  if (!processes || processes.length === 0) {
    return <p className="empty-state">No processes yet.</p>;
  }

  return (
    <div className="table-wrap">
      <table className="data-table task-table">
        <thead>
          <tr>
            <th scope="col">PID</th>
            <th scope="col">Status</th>
            <th scope="col" className="align-right">Arrival</th>
            <th scope="col" className="align-right">Burst</th>
            {showPriority && <th scope="col" className="align-right">Priority</th>}
            <th scope="col">Progress</th>
            <th scope="col" className="align-right">Waiting</th>
            <th scope="col" className="align-right">Turnaround</th>
          </tr>
        </thead>
        <tbody>
          {processes.map((p, i) => {
            const done = p.burst - p.remaining;
            return (
              <tr key={p.pid} className={p.status === "running" ? "row-running" : undefined}>
                <td>
                  <span className="pid-chip" style={{ "--chip": colorByIndex(i) }}>
                    {p.pid}
                  </span>
                </td>
                <td>
                  <StatusBadge status={p.status} />
                </td>
                <td className="align-right">{p.arrival}</td>
                <td className="align-right">{p.burst}</td>
                {showPriority && <td className="align-right">{p.priority}</td>}
                <td>
                  <div className="progress-cell">
                    <div
                      className="progress"
                      role="progressbar"
                      aria-valuemin={0}
                      aria-valuemax={p.burst}
                      aria-valuenow={done}
                      aria-label={`${p.pid} progress`}
                    >
                      <span style={{ width: `${(done / p.burst) * 100}%`, background: colorByIndex(i) }} />
                    </div>
                    <span className="progress-text">
                      {done}/{p.burst}
                    </span>
                  </div>
                </td>
                <td className="align-right">{p.waiting === null || p.waiting === undefined ? "—" : fmt(p.waiting)}</td>
                <td className="align-right">
                  {p.turnaround === null || p.turnaround === undefined ? "—" : fmt(p.turnaround)}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
