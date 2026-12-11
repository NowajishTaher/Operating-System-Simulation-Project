// LOOK disk scheduling.
// Rule: like SCAN, but the head only goes as far as the LAST REQUEST in its
// direction (it "looks" ahead), then reverses and serves the rest on the way
// back. It never travels to the physical end of the disk.
import { validateDiskInput, buildDiskResult } from "./fcfs.js";

export function look(requests, head, options = {}) {
  const params = validateDiskInput(requests, head, options);
  const up = params.direction === "up";

  const ahead = requests
    .filter((r) => (up ? r >= head : r <= head))
    .sort((a, b) => (up ? a - b : b - a));
  const behind = requests
    .filter((r) => (up ? r < head : r > head))
    .sort((a, b) => (up ? b - a : a - b)); // served on the way back

  // 1) Sweep up to the last request in the direction of travel, then 2) reverse.
  const stops = [...ahead, ...behind].map((r) => ({
    position: r,
    via: "seek",
    isRequest: true,
  }));

  return buildDiskResult("LOOK", requests, head, params, stops);
}
