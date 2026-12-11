// Best Fit — contiguous memory allocation.
// Rule: look at ALL free blocks and give the process the SMALLEST block that is
// still large enough (least wasted space). Ties go to the lower block number.
import { validateMemoryInput, summarizeAllocation } from "./firstFit.js";

export function bestFit(blockSizes, processSizes) {
  validateMemoryInput(blockSizes, processSizes);

  const taken = new Array(blockSizes.length).fill(false);

  const allocations = processSizes.map((size, p) => {
    const scanned = [];
    let chosen = null;

    for (let b = 0; b < blockSizes.length; b++) {
      if (taken[b]) continue;
      scanned.push(b);
      // Keep the smallest block that fits (strict "<" keeps the earlier block on ties).
      if (blockSizes[b] >= size && (chosen === null || blockSizes[b] < blockSizes[chosen])) {
        chosen = b;
      }
    }

    if (chosen !== null) taken[chosen] = true;
    return { process: `P${p + 1}`, size, block: chosen, scanned };
  });

  return summarizeAllocation("Best Fit", blockSizes, processSizes, allocations);
}
