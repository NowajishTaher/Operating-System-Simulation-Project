import { useEffect, useRef, useState } from "react";
import InputForm, { MatrixEditor, TextField, toNumber, errorMessages } from "../components/InputForm.jsx";
import ResultsTable, { SummaryCards } from "../components/ResultsTable.jsx";
import { SequenceChain } from "../components/Visualization.jsx";
import { colorByIndex } from "../components/GanttChart.jsx";
import { bankers } from "../algorithms/deadlock-avoidance/bankers.js";

const MAX_PROCESSES = 10;
const MAX_RESOURCES = 6;

const strings = (matrix) => matrix.map((row) => row.map(String));

// Starting values (inputs, not results): a standard textbook system. Reset restores them.
const TEXTBOOK = {
  n: 5,
  m: 3,
  allocation: strings([[0, 1, 0], [2, 0, 0], [3, 0, 2], [2, 1, 1], [0, 0, 2]]),
  max: strings([[7, 5, 3], [3, 2, 2], [9, 0, 2], [2, 2, 2], [4, 3, 3]]),
  available: strings([[3, 3, 2]]),
};

// "Load example": a system where only some processes can finish, so the state is unsafe.
const UNSAFE_EXAMPLE = {
  n: 4,
  m: 2,
  allocation: strings([[1, 0], [0, 1], [2, 1], [0, 2]]),
  max: strings([[1, 1], [3, 5], [3, 2], [2, 5]]),
  available: strings([[0, 1]]),
};

// Resize a matrix of strings, keeping the values that are still inside it.
const resize = (matrix, rows, cols) =>
  Array.from({ length: rows }, (_, i) => Array.from({ length: cols }, (_, j) => matrix[i]?.[j] ?? "0"));

const toNumbers = (matrix) => matrix.map((row) => row.map(toNumber));
const join = (vector) => vector.join(" ");

export default function BankersAlgorithm() {
  const [system, setSystem] = useState(TEXTBOOK);
  const [sizeText, setSizeText] = useState({ n: String(TEXTBOOK.n), m: String(TEXTBOOK.m) });
  const [result, setResult] = useState(null);
  const [errors, setErrors] = useState([]);
  const resultsRef = useRef(null);

  // On phones and tablets, bring the results into view after running.
  useEffect(() => {
    if (result && window.matchMedia("(max-width: 1024px)").matches) {
      resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, [result]);

  const processLabels = Array.from({ length: system.n }, (_, i) => `P${i}`);
  const resourceLabels = Array.from({ length: system.m }, (_, j) => String.fromCharCode(65 + j));

  // Typing a new number of processes / resource types resizes the three tables.
  const changeSize = (key, text) => {
    setSizeText((prev) => ({ ...prev, [key]: text }));
    const value = toNumber(text);
    const limit = key === "n" ? MAX_PROCESSES : MAX_RESOURCES;
    if (!Number.isInteger(value) || value < 1 || value > limit) return; // wait for a valid number

    setSystem((prev) => {
      const n = key === "n" ? value : prev.n;
      const m = key === "m" ? value : prev.m;
      return {
        n,
        m,
        allocation: resize(prev.allocation, n, m),
        max: resize(prev.max, n, m),
        available: resize(prev.available, 1, m),
      };
    });
    setResult(null);
  };

  const setMatrix = (key) => (values) => {
    setSystem((prev) => ({ ...prev, [key]: values }));
    setResult(null);
  };

  const load = (preset) => {
    setSystem(preset);
    setSizeText({ n: String(preset.n), m: String(preset.m) });
    setResult(null);
    setErrors([]);
  };

  const run = () => {
    // The size boxes must hold a valid number (otherwise the tables no longer match them).
    const sizeErrors = [];
    if (String(system.n) !== sizeText.n.trim()) {
      sizeErrors.push(`Number of processes must be a whole number from 1 to ${MAX_PROCESSES}.`);
    }
    if (String(system.m) !== sizeText.m.trim()) {
      sizeErrors.push(`Number of resource types must be a whole number from 1 to ${MAX_RESOURCES}.`);
    }
    if (sizeErrors.length > 0) {
      setResult(null);
      setErrors(sizeErrors);
      return;
    }

    try {
      setResult(bankers(toNumbers(system.allocation), toNumbers(system.max), toNumbers(system.available)[0]));
      setErrors([]);
    } catch (error) {
      setResult(null);
      setErrors(errorMessages(error));
    }
  };

  // ----- result tables -----
  const chip = (name) => (
    <span className="pid-chip" style={{ "--chip": colorByIndex(Number(name.slice(1))) }}>
      {name}
    </span>
  );

  const stateColumns = [
    { key: "process", label: "Process", render: (row) => chip(row.process) },
    { key: "allocation", label: "Allocation" },
    { key: "max", label: "Max" },
    { key: "need", label: "Need = Max − Allocation" },
  ];

  const traceColumns = [
    { key: "pass", label: "Pass", align: "right" },
    { key: "process", label: "Process", render: (row) => chip(row.process) },
    { key: "need", label: "Need" },
    { key: "work", label: "Work (available)" },
    {
      key: "canRun",
      label: "Need ≤ Work?",
      render: (row) =>
        row.canRun ? <span className="chip chip-ok">Yes</span> : <span className="chip chip-danger">No</span>,
    },
    { key: "workAfter", label: "New Work = Work + Allocation" },
  ];

  return (
    <>
      <header className="page-header">
        <p className="eyebrow">05 · Deadlock avoidance</p>
        <h1>Banker's Algorithm</h1>
        <p>
          Enter the system state and run the safety check. If every process can finish in some order, the
          state is safe and that order is the safe sequence.
        </p>
      </header>

      <section>
        <h2 className="section-label">1 · Enter the system state</h2>
        <InputForm
          title="Processes and resources"
          subtitle="Allocation = resources a process holds now. Max = the most it may ever need. Available = free resources."
          onSubmit={run}
          onReset={() => load(TEXTBOOK)}
          onLoadSample={() => load(UNSAFE_EXAMPLE)}
          submitLabel="Check safety"
          errors={errors}
        >
          <div className="form-grid">
            <TextField
              label="Number of processes"
              value={sizeText.n}
              onChange={(text) => changeSize("n", text)}
              inputMode="numeric"
              hint={`1 to ${MAX_PROCESSES}. The tables resize and keep your values.`}
            />
            <TextField
              label="Number of resource types"
              value={sizeText.m}
              onChange={(text) => changeSize("m", text)}
              inputMode="numeric"
              hint={`1 to ${MAX_RESOURCES} (named A, B, C, …).`}
            />
          </div>

          <div className="matrix-row">
            <MatrixEditor
              label="Allocation"
              rowLabels={processLabels}
              colLabels={resourceLabels}
              values={system.allocation}
              onChange={setMatrix("allocation")}
            />
            <MatrixEditor
              label="Max"
              rowLabels={processLabels}
              colLabels={resourceLabels}
              values={system.max}
              onChange={setMatrix("max")}
            />
          </div>

          <MatrixEditor
            label="Available"
            rowLabels={[""]}
            colLabels={resourceLabels}
            values={system.available}
            onChange={setMatrix("available")}
          />
        </InputForm>
      </section>

      {result && (
        <section ref={resultsRef} className="stack results-area">
          <h2 className="section-label">2 · Results</h2>

          <div className="panel">
            <div className="panel-head">
              <h3 className="panel-title">Safety check result</h3>
            </div>

            {result.safe ? (
              <>
                <div className="alert alert-success verdict">
                  <strong>The system is in a SAFE state.</strong> Every process can finish if they run in this
                  order:
                </div>
                <div className="verdict-chain">
                  <SequenceChain items={result.safeSequence} />
                </div>
              </>
            ) : (
              <>
                <div className="alert alert-error verdict">
                  <strong>The system is in an UNSAFE state.</strong> No order lets every process finish, so
                  there is no safe sequence.
                </div>
                <p className="verdict-detail">
                  {result.finishedBeforeStuck.length > 0 ? (
                    <>Could finish before the search got stuck: {result.finishedBeforeStuck.join(", ")}. </>
                  ) : (
                    <>No process can finish with the available resources. </>
                  )}
                  Cannot finish:{" "}
                  {result.stuck.map((s) => (
                    <span className="chip chip-danger" key={s.process}>
                      {s.process} needs {join(s.need)}
                    </span>
                  ))}
                </p>
              </>
            )}
          </div>

          <SummaryCards
            items={[
              { label: "Total resources", value: join(result.totalResources), hint: result.resourceNames.join(" ") },
              { label: "Available at start", value: join(result.available), hint: result.resourceNames.join(" ") },
              {
                label: "Work at the end",
                value: join(result.finalWork),
                hint: result.safe ? "equals the total when safe" : "stopped early",
              },
              {
                label: "Processes finished",
                value: `${result.safe ? result.processNames.length : result.finishedBeforeStuck.length} / ${result.processNames.length}`,
              },
            ]}
          />

          <div className="panel">
            <div className="panel-head">
              <h3 className="panel-title">Allocation, Max, and Need</h3>
              <p className="panel-sub">Columns follow the resource order {result.resourceNames.join(", ")}.</p>
            </div>
            <ResultsTable
              columns={stateColumns}
              rows={result.processNames.map((name, i) => ({
                process: name,
                allocation: join(result.allocation[i]),
                max: join(result.max[i]),
                need: join(result.need[i]),
              }))}
            />
          </div>

          <div className="panel">
            <div className="panel-head">
              <h3 className="panel-title">Safety check, step by step</h3>
              <p className="panel-sub">
                Work starts as Available. Processes are checked in order P0, P1, …; a process that can finish
                returns its Allocation to Work. The scan repeats until no process can run.
              </p>
            </div>
            <ResultsTable
              columns={traceColumns}
              rows={result.trace.map((t) => ({
                pass: t.pass,
                process: t.process,
                need: join(t.need),
                work: join(t.work),
                canRun: t.canRun,
                workAfter: t.workAfter ? join(t.workAfter) : "—",
              }))}
            />
          </div>
        </section>
      )}
    </>
  );
}
