// First Fit — contiguous memory allocation.
// Rule: scan the memory blocks from the start and give the process the FIRST
// free block that is large enough.
//
// Model used by all three memory algorithms (fixed partitions):
//   • each block holds at most one process;
//   • processes are placed in the order given and are never removed;
//   • the unused part of a used block is internal fragmentation.
//
// This file also exports two helpers (validateMemoryInput, summarizeAllocation)
// that bestFit.js and worstFit.js import, so the shared code lives in one place.

/** Throw an Error if the block sizes or process sizes are invalid. */
export function validateMemoryInput(blockSizes, processSizes) {
  const errors = [];
  const check = (list, label) => {
    if (!Array.isArray(list) || list.length === 0) {
      errors.push(`Enter at least one ${label}.`);
      return;
    }
    list.forEach((size, i) => {
      if (!Number.isInteger(size) || size < 1) {
        errors.push(`${label} ${i + 1}: size must be a whole number ≥ 1.`);
      }
    });
  };
  check(blockSizes, "memory block");
  check(processSizes, "process");
  if (errors.length > 0) throw new Error(errors.join("\n"));
}

/**
 * Build the result object shown by the UI from the list of allocation decisions.
 * allocations[i] = { process, size, block (index or null), scanned: [block indexes checked] }
 */
export function summarizeAllocation(algorithm, blockSizes, processSizes, allocations) {
  const placed = allocations.map((a) => ({
    ...a,
    blockSize: a.block === null ? null : blockSizes[a.block],
    fragmentation: a.block === null ? null : blockSizes[a.block] - a.size,
  }));

  const blocks = blockSizes.map((size, index) => {
    const a = placed.find((x) => x.block === index);
    return {
      index,
      size,
      free: !a,
      process: a ? a.process : null,
      processSize: a ? a.size : 0,
      internalFragmentation: a ? size - a.size : 0,
    };
  });

  const sum = (list, pick) => list.reduce((total, item) => total + pick(item), 0);
  const allocated = placed.filter((a) => a.block !== null);
  const totalMemory = sum(blocks, (b) => b.size);
  const allocatedMemory = sum(allocated, (a) => a.size);

  return {
    algorithm,
    blocks,
    allocations: placed,
    totals: {
      totalMemory,
      allocatedMemory,
      internalFragmentation: sum(blocks, (b) => b.internalFragmentation),
      freeBlockMemory: sum(blocks.filter((b) => b.free), (b) => b.size),
      allocatedCount: allocated.length,
      unallocatedCount: placed.length - allocated.length,
      utilization: (allocatedMemory / totalMemory) * 100,
    },
  };
}

export function firstFit(blockSizes, processSizes) {
  validateMemoryInput(blockSizes, processSizes);

  const taken = new Array(blockSizes.length).fill(false); // is the block already used?

  const allocations = processSizes.map((size, p) => {
    const scanned = [];
    let chosen = null;

    for (let b = 0; b < blockSizes.length; b++) {
      if (taken[b]) continue;          // skip blocks that already hold a process
      scanned.push(b);
      if (blockSizes[b] >= size) {     // first block big enough → stop searching
        chosen = b;
        break;
      }
    }

    if (chosen !== null) taken[chosen] = true;
    return { process: `P${p + 1}`, size, block: chosen, scanned };
  });

  return summarizeAllocation("First Fit", blockSizes, processSizes, allocations);
}
