import { useEffect, useRef, useState } from "react";
import AlgorithmCard, { AlgorithmGrid } from "../components/AlgorithmCard.jsx";
import InputForm, { TextField, parseNumberList, errorMessages } from "../components/InputForm.jsx";
import ResultsTable, { SummaryCards, fmt } from "../components/ResultsTable.jsx";
import { MemoryBlocks } from "../components/Visualization.jsx";
import { colorByIndex } from "../components/GanttChart.jsx";
import { firstFit } from "../algorithms/memory-allocation/firstFit.js";
import { bestFit } from "../algorithms/memory-allocation/bestFit.js";
import { worstFit } from "../algorithms/memory-allocation/worstFit.js";

const ALGORITHMS = [
  {
    id: "first",
    title: "First Fit",
    tag: "First free block",
    description: "Takes the first free block that is large enough.",
    run: firstFit,
  },
  {
    id: "best",
    title: "Best Fit",
    tag: "Smallest that fits",
    description: "Takes the smallest free block that is large enough.",
    run: bestFit,
  },
  {
    id: "worst",
    title: "Worst Fit",
    tag: "Largest block",
    description: "Takes the largest free block.",
    run: worstFit,
  },
];

// Starting values (inputs, not results). Reset restores them.
const DEFAULT_BLOCKS = "100, 500, 200, 300, 600";
const DEFAULT_PROCESSES = "212, 417, 112, 426";

// Another classic set for "Load example".
const EXAMPLE_BLOCKS = "300, 600, 350, 200, 750, 125";
const EXAMPLE_PROCESSES = "115, 500, 358, 200, 375";

export default function MemoryAllocation() {
  const [algoId, setAlgoId] = useState("first");
  const [blockText, setBlockText] = useState(DEFAULT_BLOCKS);
  const [processText, setProcessText] = useState(DEFAULT_PROCESSES);
  const [result, setResult] = useState(null);
  const [errors, setErrors] = useState([]);
  const resultsRef = useRef(null);

  const algo = ALGORITHMS.find((a) => a.id === algoId);

  // On phones and tablets, bring the results into view after running.
  useEffect(() => {
    if (result && window.matchMedia("(max-width: 1024px)").matches) {
      resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, [result]);

  const chooseAlgorithm = (id) => {
    setAlgoId(id);
    setResult(null);
    setErrors([]);
  };

  const run = () => {
    try {
      const data = algo.run(parseNumberList(blockText), parseNumberList(processText));
      setResult(data);
      setErrors([]);
    } catch (error) {
      setResult(null);
      setErrors(errorMessages(error));
    }
  };

  const reset = () => {
    setBlockText(DEFAULT_BLOCKS);
    setProcessText(DEFAULT_PROCESSES);
    setResult(null);
    setErrors([]);
  };

  const loadExample = () => {
    setBlockText(EXAMPLE_BLOCKS);
    setProcessText(EXAMPLE_PROCESSES);
    setResult(null);
    setErrors([]);
  };

  const columns = [
    {
      key: "process",
      label: "Process",
      render: (row, i) => (
        <span className="pid-chip" style={{ "--chip": colorByIndex(i) }}>
          {row.process}
        </span>
      ),
    },
    { key: "size", label: "Size", align: "right" },
    {
      key: "block",
      label: "Allocated to",
      render: (row) =>
        row.block === null ? <span className="chip chip-danger">Not allocated</span> : `Block ${row.block + 1}`,
    },
    { key: "blockSize", label: "Block size", align: "right", render: (row) => row.blockSize ?? "—" },
    { key: "fragmentation", label: "Internal fragmentation", align: "right", render: (row) => row.fragmentation ?? "—" },
    {
      key: "scanned",
      label: "Blocks checked",
      render: (row) => row.scanned.map((b) => b + 1).join(", ") || "—",
    },
  ];

  return (
    <>
      <header className="page-header">
        <p className="eyebrow">02 · Memory allocation</p>
        <h1>Contiguous Memory Allocation</h1>
        <p>
          Enter the memory block sizes and the process sizes, choose a placement strategy, and see
          where each process lands and how much space is wasted.
        </p>
      </header>

      <section>
        <h2 className="section-label">1 · Choose an algorithm</h2>
        <AlgorithmGrid label="Memory allocation algorithm">
          {ALGORITHMS.map((a) => (
            <AlgorithmCard
              key={a.id}
              title={a.title}
              tag={a.tag}
              description={a.description}
              selected={a.id === algoId}
              onSelect={() => chooseAlgorithm(a.id)}
            />
          ))}
        </AlgorithmGrid>
      </section>

      <section>
        <h2 className="section-label">2 · Enter the sizes</h2>
        <InputForm
          title="Memory blocks and processes"
          subtitle="Each block holds one process. Space left over inside a used block is internal fragmentation. Processes are placed in the order listed."
          onSubmit={run}
          onReset={reset}
          onLoadSample={loadExample}
          submitLabel={`Run ${algo.title}`}
          errors={errors}
        >
          <div className="form-grid">
            <TextField
              label="Memory block sizes"
              value={blockText}
              onChange={setBlockText}
              placeholder="100, 500, 200, 300, 600"
              inputMode="numeric"
              hint="Whole numbers separated by commas or spaces. Block 1 is the first number."
            />
            <TextField
              label="Process sizes"
              value={processText}
              onChange={setProcessText}
              placeholder="212, 417, 112, 426"
              inputMode="numeric"
              hint="Whole numbers separated by commas or spaces. P1 is the first number."
            />
          </div>
        </InputForm>
      </section>

      {result && (
        <section ref={resultsRef} className="stack results-area">
          <h2 className="section-label">3 · Results</h2>

          <div className="panel">
            <div className="panel-head">
              <h3 className="panel-title">Memory layout — {result.algorithm}</h3>
              <p className="panel-sub">Bar length shows block size. Colored part = process, striped part = wasted space.</p>
            </div>
            <MemoryBlocks
              blocks={result.blocks}
              unallocated={result.allocations
                .filter((a) => a.block === null)
                .map((a) => ({ process: a.process, size: a.size }))}
            />
          </div>

          <SummaryCards
            items={[
              {
                label: "Processes allocated",
                value: `${result.totals.allocatedCount} / ${result.allocations.length}`,
              },
              { label: "Total memory", value: result.totals.totalMemory },
              { label: "Used by processes", value: result.totals.allocatedMemory },
              { label: "Internal fragmentation", value: result.totals.internalFragmentation },
              { label: "Free (unused) blocks", value: result.totals.freeBlockMemory },
              { label: "Memory utilization", value: `${fmt(result.totals.utilization)}%` },
            ]}
          />

          <div className="panel">
            <div className="panel-head">
              <h3 className="panel-title">Allocation table</h3>
            </div>
            <ResultsTable
              columns={columns}
              rows={result.allocations}
              footer={{ process: "Total", fragmentation: result.totals.internalFragmentation }}
            />
            <p className="note">
              Internal fragmentation = block size − process size. “Blocks checked” lists the free blocks the
              algorithm looked at before deciding.
            </p>
          </div>
        </section>
      )}
    </>
  );
}
