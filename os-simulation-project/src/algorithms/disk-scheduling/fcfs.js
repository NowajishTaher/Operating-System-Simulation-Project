// FCFS (First Come, First Served) disk scheduling.
// Rule: serve the requests in the exact order they were entered.
//
// All disk algorithms share one calling style and one result shape:
//   algorithm(requests, head, { diskSize, direction, countReturnJump })
//     requests        array of cylinder numbers (0 … diskSize − 1)
//     head            starting cylinder of the disk head
//     diskSize        number of cylinders (the last cylinder is diskSize − 1)
//     direction       "up" or "down" — initial sweep direction (used by SCAN, C-SCAN, LOOK, C-LOOK)
//     countReturnJump C-SCAN / C-LOOK only: include the return jump in the total (default true)
//
// This file also exports two helpers (validateDiskInput, buildDiskResult)
// that the other five disk algorithms import, so the shared code lives in one place.

/** Validate the input and return the options with their defaults filled in. */
export function validateDiskInput(requests, head, options = {}) {
  const { diskSize, direction = "up", countReturnJump = true } = options;
  const errors = [];

  if (!Number.isInteger(diskSize) || diskSize < 2) {
    errors.push("Disk size must be a whole number ≥ 2.");
  }
  const valid = Number.isInteger(diskSize) && diskSize >= 2;

  if (!Array.isArray(requests) || requests.length === 0) {
    errors.push("Enter at least one disk request.");
  } else {
    requests.forEach((r, i) => {
      if (!Number.isInteger(r) || r < 0 || (valid && r >= diskSize)) {
        errors.push(`Request ${i + 1}: must be a whole number from 0 to ${valid ? diskSize - 1 : "disk size − 1"}.`);
      }
    });
  }

  if (!Number.isInteger(head) || head < 0 || (valid && head >= diskSize)) {
    errors.push(`Head position must be a whole number from 0 to ${valid ? diskSize - 1 : "disk size − 1"}.`);
  }
  if (direction !== "up" && direction !== "down") {
    errors.push('Direction must be "up" or "down".');
  }

  if (errors.length > 0) throw new Error(errors.join("\n"));
  return { diskSize, direction, countReturnJump };
}

/**
 * Turn a list of stops into the final result.
 * Each stop = { position, via: "seek" | "jump", isRequest }
 *   via "jump"   → the head returns to the other side without servicing anything
 *                  (C-SCAN / C-LOOK); it is counted only if countReturnJump is true.
 *   isRequest    → true when a disk request is serviced at this stop
 *                  (false for stops at the disk edge).
 */
export function buildDiskResult(algorithm, requests, head, params, stops) {
  let current = head;
  const moves = stops.map((stop) => {
    const distance = Math.abs(stop.position - current);
    const move = {
      from: current,
      to: stop.position,
      distance,
      via: stop.via,
      isRequest: stop.isRequest,
      counted: stop.via === "seek" || params.countReturnJump,
    };
    current = stop.position;
    return move;
  });

  const totalMovement = moves.filter((m) => m.counted).reduce((sum, m) => sum + m.distance, 0);
  const returnJumpDistance = moves
    .filter((m) => m.via === "jump")
    .reduce((sum, m) => sum + m.distance, 0);

  return {
    algorithm,
    head,
    diskSize: params.diskSize,
    direction: params.direction,
    requests: [...requests],
    path: [head, ...stops.map((s) => s.position)],
    served: stops.filter((s) => s.isRequest).map((s) => s.position),
    moves,
    totalMovement,
    returnJumpDistance,
    averageSeek: totalMovement / requests.length,
  };
}

export function fcfs(requests, head, options = {}) {
  const params = validateDiskInput(requests, head, options);

  // One stop per request, in the order given.
  const stops = requests.map((r) => ({ position: r, via: "seek", isRequest: true }));

  return buildDiskResult("FCFS", requests, head, params, stops);
}
