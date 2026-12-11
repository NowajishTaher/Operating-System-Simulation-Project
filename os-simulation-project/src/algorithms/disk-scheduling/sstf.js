// SSTF (Shortest Seek Time First) disk scheduling.
// Rule: from the current head position, always serve the pending request that
// is NEAREST to the head. Ties go to the request that was entered first.
import { validateDiskInput, buildDiskResult } from "./fcfs.js";

export function sstf(requests, head, options = {}) {
  const params = validateDiskInput(requests, head, options);

  const pending = [...requests];
  const stops = [];
  let current = head;

  while (pending.length > 0) {
    // Find the pending request with the smallest distance from the head.
    let best = 0;
    for (let i = 1; i < pending.length; i++) {
      if (Math.abs(pending[i] - current) < Math.abs(pending[best] - current)) best = i;
    }
    current = pending.splice(best, 1)[0];
    stops.push({ position: current, via: "seek", isRequest: true });
  }

  return buildDiskResult("SSTF", requests, head, params, stops);
}
