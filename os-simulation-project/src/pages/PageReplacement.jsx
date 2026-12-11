import { useEffect, useRef, useState } from "react";
import AlgorithmCard, { AlgorithmGrid } from "../components/AlgorithmCard.jsx";
import InputForm, { TextField, parseNumberList, toNumber, errorMessages } from "../components/InputForm.jsx";
import { SummaryCards, fmt } from "../components/ResultsTable.jsx";
import { PageFrames } from "../components/Visualization.jsx";
import { fifo } from "../algorithms/page-replacement/fifo.js";
import { lru } from "../algorithms/page-replacement/lru.js";
import { optimal } from "../algorithms/page-replacement/optimal.js";

const ALGORITHMS = [
  {
    id: "fifo",
    title: "FIFO",
    tag: "Oldest page out",
    description: "Replaces the page that has been in memory the longest.",
    run: fifo,
  },
  {
    id: "lru",
    title: "LRU",
    tag: "Least recently used",
    description: "Replaces the page that has not been used for the longest time.",
    run: lru,
  },
  {
    id: "optimal",
    title: "Optimal",
    tag: "Looks into the future",
    description: "Replaces the page that will be needed furthest in the future.",
    run: optimal,
  },
];

// Limits keep the table readable; the algorithms themselves have no upper limit.
const MAX_FRAMES = 10;
const MAX_REFERENCES = 60;

// Starting values (inputs, not results). Reset restores them.
const DEFAULT_REFERENCE = "7, 0, 1, 2, 0, 3, 0, 4, 2, 3, 0, 3, 2, 1, 2, 0, 1, 7, 0, 1";
const DEFAULT_FRAMES = "3";

// Reference string that shows Belady's anomaly with FIFO (try 3 frames, then 4).
const EXAMPLE_REFERENCE = "1, 2, 3, 4, 1, 2, 5, 1, 2, 3, 4, 5";

export default function PageReplacement() {
  const [algoId, setAlgoId] = useState("fifo");
  const [referenceText, setReferenceText] = useState(DEFAULT_REFERENCE);
  const [frameText, setFrameText] = useState(DEFAULT_FRAMES);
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
      const references = parseNumberList(referenceText);
      const frames = toNumber(frameText);

      const limitErrors = [];
      if (references.length > MAX_REFERENCES) {
        limitErrors.push(`Use at most ${MAX_REFERENCES} pages in the reference string.`);
      }
      if (frames > MAX_FRAMES) {
        limitErrors.push(`Use at most ${MAX_FRAMES} frames so the table stays readable.`);
      }
      if (limitErrors.length > 0) throw new Error(limitErrors.join("\n"));

      setResult(algo.run(references, frames));
      setErrors([]);
    } catch (error) {
      setResult(null);
      setErrors(errorMessages(error));
    }
  };

  const reset = () => {
    setReferenceText(DEFAULT_REFERENCE);
    setFrameText(DEFAULT_FRAMES);
    setResult(null);
    setErrors([]);
  };

  const loadExample = () => {
    setReferenceText(EXAMPLE_REFERENCE);
    setFrameText("3");
    setResult(null);
    setErrors([]);
  };

  return (
    <>
      <header className="page-header">
        <p className="eyebrow">03 · Page replacement</p>
        <h1>Page Replacement</h1>
        <p>
          Enter a page reference string and the number of memory frames, then watch which page is
          replaced at every page fault.
        </p>
      </header>

      <section>
        <h2 className="section-label">1 · Choose an algorithm</h2>
        <AlgorithmGrid label="Page replacement algorithm">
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
        <h2 className="section-label">2 · Enter the reference string</h2>
        <InputForm
          title="Reference string and frames"
          subtitle="Frames start empty. A page already in a frame is a hit; otherwise it is a page fault."
          onSubmit={run}
          onReset={reset}
          onLoadSample={loadExample}
          submitLabel={`Run ${algo.title}`}
          errors={errors}
        >
          <div className="form-grid">
            <TextField
              label="Reference string"
              value={referenceText}
              onChange={setReferenceText}
              placeholder="7, 0, 1, 2, 0, 3, 0, 4"
              inputMode="numeric"
              hint={`Page numbers (whole numbers ≥ 0) separated by commas or spaces, up to ${MAX_REFERENCES}.`}
              className="field-wide"
            />
            <TextField
              label="Number of frames"
              value={frameText}
              onChange={setFrameText}
              placeholder="3"
              inputMode="numeric"
              hint={`1 to ${MAX_FRAMES}.`}
            />
          </div>
        </InputForm>
      </section>

      {result && (
        <section ref={resultsRef} className="stack results-area">
          <h2 className="section-label">3 · Results</h2>

          <SummaryCards
            items={[
              { label: "Page faults", value: result.totalFaults, hint: `of ${result.steps.length} references` },
              { label: "Page hits", value: result.totalHits },
              { label: "Fault ratio", value: `${fmt(result.faultRatio)}%` },
              { label: "Hit ratio", value: `${fmt(result.hitRatio)}%` },
            ]}
          />

          <div className="panel">
            <div className="panel-head">
              <h3 className="panel-title">
                Frames at each step — {result.algorithm}, {result.frameCount} frame{result.frameCount === 1 ? "" : "s"}
              </h3>
              <p className="panel-sub">
                A highlighted frame was loaded at that step. Hover a cell for the explanation.
              </p>
            </div>
            <PageFrames steps={result.steps} frameCount={result.frameCount} />
          </div>

          <details className="details">
            <summary>Step-by-step explanation</summary>
            <ol className="step-list">
              {result.steps.map((s) => (
                <li key={s.step}>
                  <span className={`step-badge ${s.hit ? "is-hit" : "is-fault"}`}>{s.hit ? "Hit" : "Fault"}</span>
                  <span>
                    <strong>Step {s.step}</strong> · page {s.page}: {s.detail}
                  </span>
                </li>
              ))}
            </ol>
          </details>
        </section>
      )}
    </>
  );
}
