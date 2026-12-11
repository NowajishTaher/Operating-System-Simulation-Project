// First Come, First Served (FCFS) — non-preemptive.
// Rule: processes run in the order they arrive (ties: input order).
import { prepareProcesses, addSegment, buildResult } from "./utils.js";

export function fcfs(input) {
  const processes = prepareProcesses(input);

  // Run order = arrival time, then input order.
  const queue = [...processes].sort((a, b) => a.arrival - b.arrival || a.index - b.index);

  const gantt = [];
  let time = queue[0].arrival; // the timeline starts when the first process arrives

  for (const p of queue) {
    // CPU waits (idle) if the next process has not arrived yet.
    if (time < p.arrival) {
      addSegment(gantt, null, time, p.arrival);
      time = p.arrival;
    }
    addSegment(gantt, p.pid, time, time + p.burst);
    time += p.burst;
  }

  return buildResult("FCFS", processes, gantt);
}
