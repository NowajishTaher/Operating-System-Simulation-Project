import { useEffect, useRef, useState } from "react";
import AlgorithmCard, { AlgorithmGrid } from "../components/AlgorithmCard.jsx";
import InputForm, {
  ProcessEditor,
  TextField,
  SelectField,
  rowsToProcesses,
  toNumber,
  errorMessages,
} from "../components/InputForm.jsx";
import ResultsTable, { SummaryCards, fmt } from "../components/ResultsTable.jsx";
import GanttChart, { colorByIndex } from "../components/GanttChart.jsx";
import { fcfs } from "../algorithms/cpu-scheduling/fcfs.js";
import { sjf } from "../algorithms/cpu-scheduling/sjf.js";
import { srtf } from "../algorithms/cpu-scheduling/srtf.js";
import { priorityScheduling } from "../algorithms/cpu-scheduling/priority.js";
import { roundRobin } from "../algorithms/cpu-scheduling/roundRobin.js";

// The six CPU scheduling choices required by the guideline.
// The Task Manager page imports this same list, so both pages run the same code.
//   run(processes, { quantum, lowerIsHigher }) → result from the algorithm file
export const CPU_ALGORITHMS = [
  {
    id: "fcfs",
    title: "FCFS",
    tag: "Non-preemptive",
    description: "Runs processes in the order they arrive.",
    run: (processes) => fcfs(processes),
  },
  {
    id: "sjf",
    title: "SJF",
    tag: "Non-preemptive",
    description: "Runs the shortest burst among arrived processes.",
    run: (processes) => sjf(processes),
  },
  {
    id: "srtf",
    title: "SRTF",
    tag: "Preemptive",
    description: "Always runs the process with the least time remaining.",
    run: (processes) => srtf(processes),
  },
  {
    id: "priority-p",
    title: "Priority",
    tag: "Preemptive",
    description: "A higher-priority arrival takes the CPU immediately.",
    usesPriority: true,
    run: (processes, options) =>
      priorityScheduling(processes, { preemptive: true, lowerIsHigher: options.lowerIsHigher }),
  },
  {
    id: "priority-np",
    title: "Priority",
    tag: "Non-preemptive",
    description: "Picks the highest priority; runs it to completion.",
    usesPriority: true,
    run: (processes, options) =>
      priorityScheduling(processes, { preemptive: false, lowerIsHigher: options.lowerIsHigher }),
  },
  {
    id: "rr",
    title: "Round Robin",
    tag: "Preemptive",
    description: "Each process gets a fixed time slice in turn.",
    usesQuantum: true,
    run: (processes, options) => roundRobin(processes, { quantum: options.quantum }),
  },
];

const DEFAULT_ROWS = [
  { pid: "P1", arrival: "0", burst: "5", priority: "2" },
  { pid: "P2", arrival: "1", burst: "3", priority: "1" },
  { pid: "P3", arrival: "2", burst: "8", priority: "4" },
];

// A classic textbook set: handy for checking results by hand.
const EXAMPLE_ROWS = [
  { pid: "P1", arrival: "0", burst: "7", priority: "2" },
  { pid: "P2", arrival: "2", burst: "4", priority: "1" },
  { pid: "P3", arrival: "4", burst: "1", priority: "3" },
  { pid: "P4", arrival: "5", burst: "4", priority: "2" },
];

export default function CPUScheduling() {
  const [algoId, setAlgoId] = useState("fcfs");
  const [rows, setRows] = useState(DEFAULT_ROWS);
  const [quantum, setQuantum] = useState("2");
  const [priorityRule, setPriorityRule] = useState("low");
  const [result, setResult] = useState(null);
  const [errors, setErrors] = useState([]);
  const resultsRef = useRef(null);

  const algo = CPU_ALGORITHMS.find((a) => a.id === algoId);

  // On phones and tablets, bring the results into view after running.
  useEffect(() => {
    if (result && window.matchMedia("(max-width: 1024px)").matches) {
      resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, [result]);

  // Changing the algorithm clears the old result so a result is never shown under the wrong name.
  const chooseAlgorithm = (id) => {
    setAlgoId(id);
    setResult(null);
    setErrors([]);
  };

  const run = () => {
    try {
      const processes = rowsToProcesses(rows, algo.usesPriority);
      const data = algo.run(processes, {
        quantum: toNumber(quantum),
        lowerIsHigher: priorityRule === "low",
      });
      setResult(data);
      setErrors([]);
    } catch (error) {
      setResult(null);
      setErrors(errorMessages(error));
    }
  };

  const reset = () => {
    setRows(DEFAULT_ROWS);
    setQuantum("2");
    setPriorityRule("low");
    setResult(null);
    setErrors([]);
  };

  const loadExample = () => {
    setRows(EXAMPLE_ROWS);
    setQuantum("2");
    setResult(null);
    setErrors([]);
  };

  // ----- result table -----
  const columns = result
    ? [
        {
          key: "pid",
          label: "Process",
          render: (row, i) => (
            <span className="pid-chip" style={{ "--chip": colorByIndex(i) }}>
              {row.pid}
            </span>
          ),
        },
        { key: "arrival", label: "Arrival", align: "right" },
        { key: "burst", label: "Burst", align: "right" },
        ...(algo.usesPriority ? [{ key: "priority", label: "Priority", align: "right" }] : []),
        { key: "completion", label: "Completion", align: "right" },
        { key: "turnaround", label: "Turnaround", align: "right" },
        { key: "waiting", label: "Waiting", align: "right" },
        { key: "response", label: "Response", align: "right" },
      ]
    : [];

  return (
    <>
      <header className="page-header">
        <p className="eyebrow">01 · CPU scheduling</p>
        <h1>CPU Scheduling</h1>
        <p>
          Choose an algorithm, enter your processes, and run it to see the Gantt chart and each
          process's waiting, turnaround, and response time.
        </p>
      </header>

      <section>
        <h2 className="section-label">1 · Choose an algorithm</h2>
        <AlgorithmGrid label="CPU scheduling algorithm">
          {CPU_ALGORITHMS.map((a) => (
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
        <h2 className="section-label">2 · Enter the processes</h2>
        <InputForm
          title="Processes"
          subtitle="Times are whole numbers. A process that has not arrived yet cannot run; the CPU idles if nothing is ready."
          onSubmit={run}
          onReset={reset}
          onLoadSample={loadExample}
          submitLabel={`Run ${algo.title}${algo.usesPriority ? ` (${algo.tag})` : ""}`}
          errors={errors}
        >
          <ProcessEditor rows={rows} onChange={setRows} showPriority={algo.usesPriority} />

          {(algo.usesQuantum || algo.usesPriority) && (
            <div className="form-grid">
              {algo.usesQuantum && (
                <TextField
                  label="Time quantum"
                  value={quantum}
                  onChange={setQuantum}
                  inputMode="numeric"
                  hint="Length of each time slice (whole number ≥ 1)."
                />
              )}
              {algo.usesPriority && (
                <SelectField
                  label="Priority rule"
                  value={priorityRule}
                  onChange={setPriorityRule}
                  options={[
                    { value: "low", label: "Lower number = higher priority" },
                    { value: "high", label: "Higher number = higher priority" },
                  ]}
                />
              )}
            </div>
          )}
        </InputForm>
      </section>

      {result && (
        <section ref={resultsRef} className="stack results-area">
          <h2 className="section-label">3 · Results</h2>

          <div className="panel">
            <div className="panel-head">
              <h3 className="panel-title">Gantt chart</h3>
            </div>
            <GanttChart
              segments={result.gantt}
              pids={result.processes.map((p) => p.pid)}
              title={result.algorithm}
            />
          </div>

          <SummaryCards
            items={[
              { label: "Avg waiting time", value: fmt(result.averages.waiting) },
              { label: "Avg turnaround time", value: fmt(result.averages.turnaround) },
              { label: "Avg response time", value: fmt(result.averages.response) },
              { label: "CPU utilization", value: `${fmt(result.cpuUtilization)}%` },
              { label: "Throughput", value: fmt(result.throughput, 3), hint: "processes per time unit" },
            ]}
          />

          <div className="panel">
            <div className="panel-head">
              <h3 className="panel-title">Process details</h3>
            </div>
            <ResultsTable
              columns={columns}
              rows={result.processes}
              footer={{
                pid: "Average",
                turnaround: fmt(result.averages.turnaround),
                waiting: fmt(result.averages.waiting),
                response: fmt(result.averages.response),
              }}
            />
            <p className="note">
              Turnaround = Completion − Arrival · Waiting = Turnaround − Burst · Response = first time on
              the CPU − Arrival
            </p>
          </div>
        </section>
      )}
    </>
  );
}
