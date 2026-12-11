// Shortest Remaining Time First (SRTF) — preemptive version of SJF.
// Rule: at every time unit, run the arrived process with the smallest
// REMAINING time. A newly arrived process preempts the running one only if
// its remaining time is strictly smaller.
// Ties: earlier arrival first, then input order.
import { prepareProcesses, addSegment, buildResult } from "./utils.js";

export function srtf(input) {
  const processes = prepareProcesses(input);
  const gantt = [];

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

    // Choose the smallest remaining time.
    const chosen = ready.reduce((best, p) =>
      p.remaining < best.remaining ||
      (p.remaining === best.remaining && (p.arrival < best.arrival ||
        (p.arrival === best.arrival && p.index < best.index)))
        ? p
        : best
    );

    // Run for exactly one time unit, then re-evaluate (this is what allows preemption).
    // addSegment merges consecutive units of the same process into one Gantt block.
    addSegment(gantt, chosen.pid, time, time + 1);
    time += 1;
    chosen.remaining -= 1;
    if (chosen.remaining === 0) finished++;
  }

  return buildResult("SRTF (Preemptive SJF)", processes, gantt);
}
