// C-LOOK (Circular LOOK) disk scheduling.
// Rule: like C-SCAN, but the head only goes as far as the LAST REQUEST in its
// direction, then JUMPS straight to the FIRST request on the other side and
// sweeps in the same direction again. It never visits the physical disk ends.
// The return jump is included in the total by default (option countReturnJump).
import { validateDiskInput, buildDiskResult } from "./fcfs.js";

export function clook(requests, head, options = {}) {
  const params = validateDiskInput(requests, head, options);
  const up = params.direction === "up";

  const ahead = requests
    .filter((r) => (up ? r >= head : r <= head))
    .sort((a, b) => (up ? a - b : b - a));
  // Requests on the other side: served after the jump, in the same direction of travel.
  const wrapped = requests
    .filter((r) => (up ? r < head : r > head))
    .sort((a, b) => (up ? a - b : b - a));

  const stops = [];

  // 1) Sweep up to the last request in the direction of travel.
  ahead.forEach((r) => stops.push({ position: r, via: "seek", isRequest: true }));

  // 2) Jump to the first request on the other side, then continue the sweep.
  wrapped.forEach((r, i) =>
    stops.push({ position: r, via: i === 0 ? "jump" : "seek", isRequest: true })
  );

  return buildDiskResult("C-LOOK", requests, head, params, stops);
}
