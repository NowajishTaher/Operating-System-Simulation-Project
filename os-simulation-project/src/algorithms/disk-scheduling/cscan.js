// C-SCAN (Circular SCAN) disk scheduling.
// Rule: the head moves in the chosen direction serving requests, goes all the
// way to the end of the disk, then JUMPS back to the opposite end without
// serving anything, and sweeps in the SAME direction again for the remaining
// requests. (If nothing is left on the other side, there is no jump.)
// The return jump is included in the total by default (option countReturnJump).
import { validateDiskInput, buildDiskResult } from "./fcfs.js";

export function cscan(requests, head, options = {}) {
  const params = validateDiskInput(requests, head, options);
  const up = params.direction === "up";
  const lastCylinder = params.diskSize - 1;

  const ahead = requests
    .filter((r) => (up ? r >= head : r <= head))
    .sort((a, b) => (up ? a - b : b - a));
  // Requests on the other side: served AFTER the jump, in the same direction of travel.
  const wrapped = requests
    .filter((r) => (up ? r < head : r > head))
    .sort((a, b) => (up ? a - b : b - a));

  const stops = [];

  // 1) Sweep to the end of the disk, serving requests on the way.
  ahead.forEach((r) => stops.push({ position: r, via: "seek", isRequest: true }));

  const edge = up ? lastCylinder : 0;
  const lastPosition = stops.length > 0 ? stops[stops.length - 1].position : head;
  if (lastPosition !== edge) stops.push({ position: edge, via: "seek", isRequest: false });

  // 2) Jump to the opposite end and continue in the same direction.
  if (wrapped.length > 0) {
    const otherEnd = up ? 0 : lastCylinder;
    stops.push({ position: otherEnd, via: "jump", isRequest: false });
    wrapped.forEach((r) => stops.push({ position: r, via: "seek", isRequest: true }));
  }

  return buildDiskResult("C-SCAN", requests, head, params, stops);
}
