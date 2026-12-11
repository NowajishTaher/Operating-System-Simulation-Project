// SCAN (elevator) disk scheduling.
// Rule: the head moves in the chosen direction serving every request on the
// way, continues ALL THE WAY to the end of the disk, then reverses and serves
// the remaining requests on the way back (it stops at the last request there).
import { validateDiskInput, buildDiskResult } from "./fcfs.js";

export function scan(requests, head, options = {}) {
  const params = validateDiskInput(requests, head, options);
  const up = params.direction === "up";
  const lastCylinder = params.diskSize - 1;

  // Requests in the direction of travel, and requests behind the head.
  const ahead = requests
    .filter((r) => (up ? r >= head : r <= head))
    .sort((a, b) => (up ? a - b : b - a));
  const behind = requests
    .filter((r) => (up ? r < head : r > head))
    .sort((a, b) => (up ? b - a : a - b)); // served on the way back

  const stops = [];

  // 1) Sweep to the end of the disk, serving requests on the way.
  ahead.forEach((r) => stops.push({ position: r, via: "seek", isRequest: true }));

  const edge = up ? lastCylinder : 0;
  const lastPosition = stops.length > 0 ? stops[stops.length - 1].position : head;
  if (lastPosition !== edge) stops.push({ position: edge, via: "seek", isRequest: false });

  // 2) Reverse and serve what is left.
  behind.forEach((r) => stops.push({ position: r, via: "seek", isRequest: true }));

  return buildDiskResult("SCAN", requests, head, params, stops);
}
