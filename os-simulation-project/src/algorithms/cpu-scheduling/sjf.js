// Shortest Job First (SJF) — non-preemptive.
// Rule: whenever the CPU is free, pick the arrived process with the smallest
// burst time. Once started, a process runs to completion.
// Ties: earlier arrival first, then input order.
import { prepareProcesses, addSegment, buildResult } from "./utils.js";

export function sjf(input) {
  const processes = prepareProcesses(input);
  const gantt = [];

  let time = Math.min(...processes.map((p) => p.arrival));
  let finished = 0;

  while (finished < processes.length) {
    // Processes that have arrived and are not finished yet.
    const ready = processes.filter((p) => p.remaining > 0 && p.arrival <= time);

    if (ready.length === 0) {
      // Nothing is ready: CPU idles until the next arrival.
      const nextArrival = Math.min(
        ...processes.filter((p) => p.remaining > 0).map((p) => p.arrival)
      );
      addSegment(gantt, null, time, nextArrival);
      time = nextArrival;
      continue;
    }

    // Choose the shortest burst.
    const chosen = ready.reduce((best, p) =>
      p.burst < best.burst ||
      (p.burst === best.burst && (p.arrival < best.arrival ||
        (p.arrival === best.arrival && p.index < best.index)))
        ? p
        : best
    );

    addSegment(gantt, chosen.pid, time, time + chosen.burst);
    time += chosen.burst;
    chosen.remaining = 0;
    finished++;
  }

  return buildResult("SJF (Non-preemptive)", processes, gantt);
}
