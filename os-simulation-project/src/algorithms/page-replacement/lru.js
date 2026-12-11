// LRU (Least Recently Used) page replacement.
// Rule: when a page fault happens and all frames are full, replace the page
// that has NOT been used for the longest time. Every access (hit or fault)
// counts as a "use".
import { validatePageInput, buildPageResult } from "./fifo.js";

export function lru(referenceString, frameCount) {
  validatePageInput(referenceString, frameCount);

  const frames = new Array(frameCount).fill(null);
  const lastUsed = new Array(frameCount).fill(-1); // time of the most recent use, per frame
  const rawSteps = [];

  referenceString.forEach((page, time) => {
    let slot = frames.indexOf(page);
    const hit = slot !== -1;
    let replaced = null;
    let detail;

    if (hit) {
      detail = `Page ${page} is already in memory → hit. Its "last used" time is updated.`;
    } else {
      const emptySlot = frames.indexOf(null);
      if (emptySlot !== -1) {
        slot = emptySlot;
        detail = `Page ${page} not in memory → fault. Empty frame ${slot + 1} is used.`;
      } else {
        // Victim = frame with the smallest (oldest) last-used time.
        slot = lastUsed.indexOf(Math.min(...lastUsed));
        replaced = frames[slot];
        detail = `Page ${page} not in memory → fault. Frames full, so page ${replaced} (least recently used) is replaced.`;
      }
      frames[slot] = page;
    }

    lastUsed[slot] = time;
    rawSteps.push({ page, frames: [...frames], hit, slot, replaced, detail });
  });

  return buildPageResult("LRU", referenceString, frameCount, rawSteps);
}
