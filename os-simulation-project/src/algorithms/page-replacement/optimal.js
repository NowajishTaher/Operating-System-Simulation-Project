// Optimal page replacement.
// Rule: when a page fault happens and all frames are full, replace the page
// that will not be used for the LONGEST time in the FUTURE (a page that is
// never used again is the best victim). It needs the whole reference string in
// advance, so it is a benchmark rather than a practical algorithm.
// Ties (several pages never used again) go to the lowest frame number.
import { validatePageInput, buildPageResult } from "./fifo.js";

export function optimal(referenceString, frameCount) {
  validatePageInput(referenceString, frameCount);

  const frames = new Array(frameCount).fill(null);
  const rawSteps = [];

  referenceString.forEach((page, time) => {
    let slot = frames.indexOf(page);
    const hit = slot !== -1;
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
        // For each frame, find when its page is needed next (Infinity = never again).
        const nextUse = frames.map((p) => {
          const at = referenceString.indexOf(p, time + 1);
          return at === -1 ? Infinity : at;
        });
        slot = nextUse.indexOf(Math.max(...nextUse));
        replaced = frames[slot];
        detail =
          nextUse[slot] === Infinity
            ? `Page ${page} not in memory → fault. Page ${replaced} is never used again, so it is replaced.`
            : `Page ${page} not in memory → fault. Page ${replaced} is needed furthest in the future, so it is replaced.`;
      }
      frames[slot] = page;
    }

    rawSteps.push({ page, frames: [...frames], hit, slot, replaced, detail });
  });

  return buildPageResult("Optimal", referenceString, frameCount, rawSteps);
}
