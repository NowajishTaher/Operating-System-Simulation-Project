// Banker's Algorithm — deadlock avoidance: SAFETY CHECK + SAFE SEQUENCE.
//
// Input (all whole numbers; one row per process, one column per resource type):
//   allocation[i][j]  resources of type j currently held by process i
//   max[i][j]         maximum resources of type j process i may ever need
//   available[j]      free resources of type j
//
// Calculation:
//   need[i][j] = max[i][j] − allocation[i][j]
//
// Safety algorithm:
//   work = available;  finish[i] = false for every process
//   repeat: scan the processes in order P0, P1, …; if process i is unfinished
//           and need[i] ≤ work (in every resource), it can run to completion,
//           so release its resources:  work = work + allocation[i],
//           finish[i] = true, and add it to the safe sequence.
//   When a full scan finds nothing to run, stop.
//   The state is SAFE if every process finished; otherwise it is UNSAFE.

/** Throw an Error listing every problem with the input. */
export function validateBankersInput(allocation, max, available) {
  const errors = [];
  const isMatrix = (m) => Array.isArray(m) && m.length > 0 && m.every(Array.isArray);

  if (!isMatrix(allocation) || !isMatrix(max) || !Array.isArray(available) || available.length === 0) {
    throw new Error("Enter the Allocation matrix, the Max matrix, and the Available vector.");
  }

  const n = allocation.length;
  const m = available.length;

  if (max.length !== n) errors.push("Allocation and Max must have the same number of processes (rows).");

  const checkRows = (matrix, name) =>
    matrix.forEach((row, i) => {
      if (row.length !== m) {
        errors.push(`${name}, row P${i}: expected ${m} values (one per resource type).`);
      }
      row.forEach((v, j) => {
        if (!Number.isInteger(v) || v < 0) {
          errors.push(`${name}[P${i}][${String.fromCharCode(65 + j)}]: must be a whole number ≥ 0.`);
        }
      });
    });
  checkRows(allocation, "Allocation");
  checkRows(max, "Max");

  available.forEach((v, j) => {
    if (!Number.isInteger(v) || v < 0) {
      errors.push(`Available[${String.fromCharCode(65 + j)}]: must be a whole number ≥ 0.`);
    }
  });

  if (errors.length === 0) {
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < m; j++) {
        if (allocation[i][j] > max[i][j]) {
          errors.push(
            `P${i}, resource ${String.fromCharCode(65 + j)}: Allocation (${allocation[i][j]}) cannot exceed Max (${max[i][j]}).`
          );
        }
      }
    }
  }

  if (errors.length > 0) throw new Error(errors.join("\n"));
}

export function bankers(allocation, max, available) {
  validateBankersInput(allocation, max, available);

  const n = allocation.length;
  const m = available.length;
  const processNames = allocation.map((_, i) => `P${i}`);
  const resourceNames = available.map((_, j) => String.fromCharCode(65 + j)); // A, B, C, …

  // Step 1: Need = Max − Allocation
  const need = max.map((row, i) => row.map((value, j) => value - allocation[i][j]));

  // Step 2: safety check
  const work = [...available];
  const finish = new Array(n).fill(false);
  const safeSequence = [];
  const trace = []; // every check made, in order, for the UI to display

  const canRun = (i) => need[i].every((value, j) => value <= work[j]);

  let pass = 0;
  let progress = true;
  while (progress && safeSequence.length < n) {
    progress = false;
    pass++;

    for (let i = 0; i < n; i++) {
      if (finish[i]) continue;

      const workBefore = [...work];
      if (canRun(i)) {
        // P_i can finish: it returns everything it holds.
        for (let j = 0; j < m; j++) work[j] += allocation[i][j];
        finish[i] = true;
        safeSequence.push(processNames[i]);
        progress = true;
        trace.push({
          pass,
          process: processNames[i],
          need: [...need[i]],
          work: workBefore,
          canRun: true,
          workAfter: [...work],
        });
      } else {
        trace.push({
          pass,
          process: processNames[i],
          need: [...need[i]],
          work: workBefore,
          canRun: false,
          workAfter: null,
        });
      }
    }
  }

  const safe = safeSequence.length === n;

  return {
    algorithm: "Banker's Algorithm",
    processNames,
    resourceNames,
    allocation: allocation.map((row) => [...row]),
    max: max.map((row) => [...row]),
    available: [...available],
    need,
    // Total instances of each resource type = allocated + available.
    totalResources: available.map((a, j) => a + allocation.reduce((sum, row) => sum + row[j], 0)),
    trace,
    safe,
    safeSequence: safe ? safeSequence : [],
    // Processes that could finish before the search got stuck (partial order).
    finishedBeforeStuck: safe ? [] : safeSequence,
    // Processes that can never finish from this state (empty when safe).
    stuck: processNames
      .map((name, i) => ({ process: name, need: [...need[i]], finished: finish[i] }))
      .filter((p) => !p.finished)
      .map(({ process, need: needRow }) => ({ process, need: needRow })),
    finalWork: [...work],
  };
}
