import { useEffect, useRef, useState } from "react";
import AlgorithmCard, { AlgorithmGrid } from "../components/AlgorithmCard.jsx";
import InputForm, {
  TextField,
  SelectField,
  parseNumberList,
  toNumber,
  errorMessages,
} from "../components/InputForm.jsx";
import ResultsTable, { SummaryCards, fmt } from "../components/ResultsTable.jsx";
import { DiskPath } from "../components/Visualization.jsx";
import { fcfs } from "../algorithms/disk-scheduling/fcfs.js";
import { sstf } from "../algorithms/disk-scheduling/sstf.js";
import { scan } from "../algorithms/disk-scheduling/scan.js";
import { cscan } from "../algorithms/disk-scheduling/cscan.js";
import { look } from "../algorithms/disk-scheduling/look.js";
import { clook } from "../algorithms/disk-scheduling/clook.js";

// usesDirection: the algorithm sweeps in a direction.   hasJump: it has a return jump (C-SCAN, C-LOOK).
const ALGORITHMS = [
  {
    id: "fcfs",
    title: "FCFS",
    tag: "Arrival order",
    description: "Serves requests in the order they were entered.",
    run: fcfs,
  },
  {
    id: "sstf",
    title: "SSTF",
    tag: "Nearest first",
    description: "Always serves the request closest to the head.",
    run: sstf,
  },
  {
    id: "scan",
    title: "SCAN",
    tag: "Elevator",
    description: "Sweeps to the end of the disk, then reverses.",
    usesDirection: true,
    run: scan,
  },
  {
    id: "cscan",
    title: "C-SCAN",
    tag: "Circular",
    description: "Sweeps to the end, jumps back, and sweeps again.",
    usesDirection: true,
    hasJump: true,
    run: cscan,
  },
  {
    id: "look",
    title: "LOOK",
    tag: "Elevator, no wasted trip",
    description: "Sweeps only to the last request, then reverses.",
    usesDirection: true,
    run: look,
  },
  {
    id: "clook",
    title: "C-LOOK",
    tag: "Circular, no wasted trip",
    description: "Sweeps to the last request, jumps to the first, sweeps again.",
    usesDirection: true,
    hasJump: true,
    run: clook,
  },
];

// The chart and table stay readable up to this many requests.
const MAX_REQUESTS = 30;

// Starting values (inputs, not results). Reset restores them.
const DEFAULTS = { requests: "98, 183, 37, 122, 14, 124, 65, 67", head: "53", size: "200" };

// Another classic set for "Load example".
const EXAMPLE = { requests: "176, 79, 34, 60, 92, 11, 41, 114", head: "50", size: "200" };

export default function DiskScheduling() {
  const [algoId, setAlgoId] = useState("fcfs");
  const [requestText, setRequestText] = useState(DEFAULTS.requests);
  const [headText, setHeadText] = useState(DEFAULTS.head);
  const [sizeText, setSizeText] = useState(DEFAULTS.size);
  const [direction, setDirection] = useState("up");
  const [countJump, setCountJump] = useState("yes");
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
      const requests = parseNumberList(requestText);
      if (requests.length > MAX_REQUESTS) {
        throw new Error(`Use at most ${MAX_REQUESTS} requests so the chart stays readable.`);
      }
      const data = algo.run(requests, toNumber(headText), {
        diskSize: toNumber(sizeText),
        direction,
        countReturnJump: countJump === "yes",
      });
      setResult(data);
      setErrors([]);
    } catch (error) {
      setResult(null);
      setErrors(errorMessages(error));
    }
  };

  const fill = (values) => {
    setRequestText(values.requests);
    setHeadText(values.head);
    setSizeText(values.size);
    setResult(null);
    setErrors([]);
  };

  const reset = () => {
    fill(DEFAULTS);
    setDirection("up");
    setCountJump("yes");
  };

  // ----- result table: one row per head movement -----
  const typeOf = (move) => (move.via === "jump" ? "Return jump" : move.isRequest ? "Request served" : "Disk end");
  const moveRows = result
    ? result.moves.map((move, i) => ({
        step: i + 1,
        from: move.from,
        to: move.to,
        distance:
          move.via === "jump" && !move.counted ? `${move.distance} (not counted)` : move.distance,
        type: typeOf(move),
      }))
    : [];

  const columns = [
    { key: "step", label: "Step", align: "right" },
    { key: "from", label: "From", align: "right" },
    { key: "to", label: "To", align: "right" },
    { key: "distance", label: "Distance moved", align: "right" },
    { key: "type", label: "What happens" },
  ];

  return (
    <>
      <header className="page-header">
        <p className="eyebrow">04 · Disk scheduling</p>
        <h1>Disk Scheduling</h1>
        <p>
          Enter the pending cylinder requests and the starting head position, choose an algorithm, and
          see how the head moves and how far it travels in total.
        </p>
      </header>

      <section>
        <h2 className="section-label">1 · Choose an algorithm</h2>
        <AlgorithmGrid label="Disk scheduling algorithm">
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
        <h2 className="section-label">2 · Enter the requests</h2>
        <InputForm
          title="Request queue and disk"
          subtitle="Cylinders are numbered from 0 to (disk size − 1). Head movement is counted in cylinders."
          onSubmit={run}
          onReset={reset}
          onLoadSample={() => fill(EXAMPLE)}
          submitLabel={`Run ${algo.title}`}
          errors={errors}
        >
          <div className="form-grid">
            <TextField
              label="Request queue"
              value={requestText}
              onChange={setRequestText}
              placeholder="98, 183, 37, 122, 14"
              inputMode="numeric"
              hint={`Cylinder numbers separated by commas or spaces, up to ${MAX_REQUESTS}.`}
              className="field-wide"
            />
            <TextField
              label="Head position"
              value={headText}
              onChange={setHeadText}
              placeholder="53"
              inputMode="numeric"
              hint="Where the head starts."
            />
            <TextField
              label="Disk size (cylinders)"
              value={sizeText}
              onChange={setSizeText}
              placeholder="200"
              inputMode="numeric"
              hint="Last cylinder = size − 1."
            />
            {algo.usesDirection && (
              <SelectField
                label="Initial direction"
                value={direction}
                onChange={setDirection}
                options={[
                  { value: "up", label: "Toward higher numbers" },
                  { value: "down", label: "Toward lower numbers" },
                ]}
              />
            )}
            {algo.hasJump && (
              <SelectField
                label="Return jump in total"
                value={countJump}
                onChange={setCountJump}
                options={[
                  { value: "yes", label: "Counted in total" },
                  { value: "no", label: "Not counted" },
                ]}
                hint="Textbooks differ; choose the rule your course uses."
              />
            )}
          </div>
        </InputForm>
      </section>

      {result && (
        <section ref={resultsRef} className="stack results-area">
          <h2 className="section-label">3 · Results</h2>

          <SummaryCards
            items={[
              { label: "Total head movement", value: result.totalMovement, hint: "cylinders" },
              { label: "Average seek per request", value: fmt(result.averageSeek), hint: "cylinders" },
              { label: "Requests served", value: result.served.length },
              ...(algo.hasJump
                ? [
                    {
                      label: "Return jump",
                      value: result.returnJumpDistance,
                      hint: countJump === "yes" ? "included in total" : "not in total",
                    },
                  ]
                : []),
            ]}
          />

          <div className="panel">
            <div className="panel-head">
              <h3 className="panel-title">Head movement — {result.algorithm}</h3>
              <p className="panel-sub">
                Cylinders run left to right; each row down is the next stop of the head.
              </p>
            </div>
            <DiskPath path={result.path} moves={result.moves} diskSize={result.diskSize} />
          </div>

          <div className="panel">
            <div className="panel-head">
              <h3 className="panel-title">Order of service</h3>
            </div>
            <p className="order-line">{result.served.join(" → ")}</p>
          </div>

          <div className="panel">
            <div className="panel-head">
              <h3 className="panel-title">Each head movement</h3>
            </div>
            <ResultsTable
              columns={columns}
              rows={moveRows}
              footer={{ step: "Total", distance: result.totalMovement }}
            />
            <p className="note">
              Distance moved = |to − from|. Total head movement = sum of all distances
              {algo.hasJump && countJump === "no" ? " (the return jump is left out)" : ""}.
            </p>
          </div>
        </section>
      )}
    </>
  );
}
