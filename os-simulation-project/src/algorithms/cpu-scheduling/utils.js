// Shared helpers for all CPU scheduling algorithms.
// The scheduling decisions themselves live in each algorithm's own file;
// this file only validates input, builds the Gantt timeline, and computes metrics.
//
// Process shape:  { pid: "P1", arrival: 0, burst: 5, priority: 2 }
// All numbers must be whole numbers (time is measured in integer time units).

/**
 * Check a list of processes. Returns an array of error messages
 * (an empty array means the input is valid).
 */
export function validateProcesses(processes, { needPriority = false } = {}) {
  const errors = [];

  if (!Array.isArray(processes) || processes.length === 0) {
    return ["Add at least one process."];
  }

  const seen = new Set();
  processes.forEach((p, i) => {
    const row = `Row ${i + 1}`;
    const pid = typeof p.pid === "string" ? p.pid.trim() : "";

    if (!pid) errors.push(`${row}: process ID is required.`);
    else if (seen.has(pid)) errors.push(`${row}: process ID "${pid}" is duplicated.`);
    seen.add(pid);

    if (!Number.isInteger(p.arrival) || p.arrival < 0) {
      errors.push(`${row}: arrival time must be a whole number ≥ 0.`);
    }
    if (!Number.isInteger(p.burst) || p.burst < 1) {
      errors.push(`${row}: burst time must be a whole number ≥ 1.`);
    }
    if (needPriority && !Number.isInteger(p.priority)) {
      errors.push(`${row}: priority must be a whole number.`);
    }
  });

  return errors;
}

/**
 * Validate and copy the input so the caller's data is never modified.
 * Each copy remembers its input position (`index`), used to break ties.
 * Throws an Error listing every problem if the input is invalid.
 */
export function prepareProcesses(processes, options) {
  const errors = validateProcesses(processes, options);
  if (errors.length > 0) throw new Error(errors.join("\n"));

  return processes.map((p, index) => ({
    pid: p.pid.trim(),
    arrival: p.arrival,
    burst: p.burst,
    priority: Number.isInteger(p.priority) ? p.priority : 0,
    remaining: p.burst,
    index,
  }));
}

/**
 * Append a segment to the Gantt chart. If the previous segment belongs to the
 * same process (or is also idle) and touches this one, they are merged.
 * pid === null means the CPU is idle.
 */
export function addSegment(gantt, pid, start, end) {
  if (end <= start) return;
  const last = gantt[gantt.length - 1];
  if (last && last.pid === pid && last.end === start) {
    last.end = end;
  } else {
    gantt.push({ pid, start, end });
  }
}

/**
 * Turn a finished Gantt chart into the final result object used by the UI.
 *   completion = end of the process's last segment
 *   turnaround = completion − arrival
 *   waiting    = turnaround − burst
 *   response   = first CPU start − arrival
 * `processes` must be in the user's input order.
 */
export function buildResult(algorithm, processes, gantt) {
  const rows = processes.map((p) => {
    const segments = gantt.filter((s) => s.pid === p.pid);
    const firstStart = segments[0].start;
    const completion = segments[segments.length - 1].end;
    const turnaround = completion - p.arrival;
    return {
      pid: p.pid,
      arrival: p.arrival,
      burst: p.burst,
      priority: p.priority,
      firstStart,
      completion,
      turnaround,
      waiting: turnaround - p.burst,
      response: firstStart - p.arrival,
    };
  });

  const n = rows.length;
  const sum = (key) => rows.reduce((total, r) => total + r[key], 0);

  const startTime = gantt[0].start;
  const endTime = gantt[gantt.length - 1].end;
  const span = endTime - startTime;
  const busy = gantt
    .filter((s) => s.pid !== null)
    .reduce((total, s) => total + (s.end - s.start), 0);

  return {
    algorithm,
    gantt,
    processes: rows,
    averages: {
      waiting: sum("waiting") / n,
      turnaround: sum("turnaround") / n,
      response: sum("response") / n,
    },
    startTime,
    endTime,
    cpuUtilization: (busy / span) * 100,
    throughput: n / span,
  };
}
