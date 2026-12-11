// FIFO (First-In, First-Out) page replacement.
// Rule: when a page fault happens and all frames are full, replace the page
// that has been in memory the LONGEST (the one loaded first).
//
// Every page-replacement algorithm returns the same result shape:
//   steps[i] = { step, page, frames[], hit, slot, replaced, faultsSoFar, detail }
//   plus totals (hits, faults, hitRatio, faultRatio).
//
// This file also exports two helpers (validatePageInput, buildPageResult)
// that lru.js and optimal.js import, so the shared code lives in one place.

/** Throw an Error if the reference string or frame count is invalid. */
export function validatePageInput(referenceString, frameCount) {
  const errors = [];
  if (!Array.isArray(referenceString) || referenceString.length === 0) {
    errors.push("Enter at least one page in the reference string.");
  } else if (referenceString.some((p) => !Number.isInteger(p) || p < 0)) {
    errors.push("Every page number must be a whole number ≥ 0.");
  }
  if (!Number.isInteger(frameCount) || frameCount < 1) {
    errors.push("Number of frames must be a whole number ≥ 1.");
  }
  if (errors.length > 0) throw new Error(errors.join("\n"));
}

/** Add step numbers, running fault counts, and totals to the raw step list. */
export function buildPageResult(algorithm, referenceString, frameCount, rawSteps) {
  let faults = 0;
  const steps = rawSteps.map((s, i) => {
    if (!s.hit) faults++;
    return { step: i + 1, ...s, faultsSoFar: faults };
  });

  const total = referenceString.length;
  return {
    algorithm,
    referenceString: [...referenceString],
    frameCount,
    steps,
    totalHits: total - faults,
    totalFaults: faults,
    hitRatio: ((total - faults) / total) * 100,
    faultRatio: (faults / total) * 100,
  };
}

export function fifo(referenceString, frameCount) {
  validatePageInput(referenceString, frameCount);

  const frames = new Array(frameCount).fill(null); // null = empty frame
  const loadOrder = [];                            // frame numbers, oldest page first
  const rawSteps = [];

  for (const page of referenceString) {
    let slot = frames.indexOf(page);
    let hit = slot !== -1;
    let replaced = null;
    let detail;

    if (hit) {
      detail = `Page ${page} is already in memory → hit.`;
    } else {
      const emptySlot = frames.indexOf(null);
      if (emptySlot !== -1) {
        slot = emptySlot;
        detail = `Page ${page} not in memory → fault. Empty frame ${slot + 1} is used.`;
      } else {
        slot = loadOrder.shift();   // frame holding the oldest page
        replaced = frames[slot];
        detail = `Page ${page} not in memory → fault. Frames full, so page ${replaced} (oldest) is replaced.`;
      }
      frames[slot] = page;
      loadOrder.push(slot);         // this frame now holds the newest page
    }

    rawSteps.push({ page, frames: [...frames], hit, slot, replaced, detail });
  }

  return buildPageResult("FIFO", referenceString, frameCount, rawSteps);
}
