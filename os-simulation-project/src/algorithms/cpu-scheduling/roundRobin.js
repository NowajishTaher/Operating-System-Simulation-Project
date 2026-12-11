// Round Robin (RR) — preemptive, time-sliced.
// Rule: processes wait in a FIFO ready queue. The first one runs for at most
// `quantum` time units; if unfinished it goes to the back of the queue.
// If a process arrives at the same moment a time slice ends, the new arrival
// is queued BEFORE the preempted process.
import { prepareProcesses, addSegment, buildResult } from "./utils.js";

export function roundRobin(input, { quantum } = {}) {
  if (!Number.isInteger(quantum) || quantum < 1) {
    throw new Error("Time quantum must be a whole number ≥ 1.");
  }

  const processes = prepareProcesses(input);
  const gantt = [];

  // Processes in arrival order; `next` points at the first one not yet queued.
  const byArrival = [...processes].sort((a, b) => a.arrival - b.arrival || a.index - b.index);
  const queue = [];
  let next = 0;
  let time = byArrival[0].arrival;
  let finished = 0;

  // Move every process that has arrived by `time` into the ready queue.
  const admitArrivals = () => {
    while (next < byArrival.length && byArrival[next].arrival <= time) {
      queue.push(byArrival[next++]);
    }
  };

  admitArrivals();

  while (finished < processes.length) {
    if (queue.length === 0) {
      // Nobody is waiting: CPU idles until the next process arrives.
      const nextArrival = byArrival[next].arrival;
      addSegment(gantt, null, time, nextArrival);
      time = nextArrival;
      admitArrivals();
      continue;
    }

    const current = queue.shift();
    const slice = Math.min(quantum, current.remaining);

    addSegment(gantt, current.pid, time, time + slice);
    time += slice;
    current.remaining -= slice;

    admitArrivals(); // arrivals during the slice go in first...

    if (current.remaining > 0) queue.push(current); // ...then the preempted process
    else finished++;
  }

  return buildResult(`Round Robin (q = ${quantum})`, processes, gantt);
}
