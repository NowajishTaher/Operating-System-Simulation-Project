// Priority Scheduling — supports BOTH modes through the `preemptive` option.
//
//   preemptive: false → once a process starts it runs to completion.
//   preemptive: true  → at every time unit the highest-priority arrived
//                       process runs, so a new higher-priority arrival
//                       preempts the running one.
//
//   lowerIsHigher: true (default) → priority 1 beats priority 5.
//                  false          → priority 5 beats priority 1.
//
// Ties: earlier arrival first, then input order.
import { prepareProcesses, addSegment, buildResult } from "./utils.js";

export function priorityScheduling(input, { preemptive = false, lowerIsHigher = true } = {}) {
  const processes = prepareProcesses(input, { needPriority: true });
  const gantt = [];

  // Smaller rank = more important, whichever convention is chosen.
  const rank = (p) => (lowerIsHigher ? p.priority : -p.priority);

  const isBetter = (a, b) =>
    rank(a) < rank(b) ||
    (rank(a) === rank(b) && (a.arrival < b.arrival ||
      (a.arrival === b.arrival && a.index < b.index)));

  let time = Math.min(...processes.map((p) => p.arrival));
  let finished = 0;

  while (finished < processes.length) {
    const ready = processes.filter((p) => p.remaining > 0 && p.arrival <= time);

    if (ready.length === 0) {
      const nextArrival = Math.min(
        ...processes.filter((p) => p.remaining > 0).map((p) => p.arrival)
      );
      addSegment(gantt, null, time, nextArrival);
      time = nextArrival;
      continue;
    }

    const chosen = ready.reduce((best, p) => (isBetter(p, best) ? p : best));

    // Preemptive: run 1 unit, then re-check. Non-preemptive: run the whole burst.
    const slice = preemptive ? 1 : chosen.remaining;
    addSegment(gantt, chosen.pid, time, time + slice);
    time += slice;
    chosen.remaining -= slice;
    if (chosen.remaining === 0) finished++;
  }

  const name = preemptive ? "Priority (Preemptive)" : "Priority (Non-preemptive)";
  return buildResult(name, processes, gantt);
}
