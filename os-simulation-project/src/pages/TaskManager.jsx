import { useEffect, useMemo, useRef, useState } from "react";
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
import TaskManagerTable from "../components/TaskManagerTable.jsx";
// The Task Manager runs the very same algorithms as the CPU Scheduling page.
import { CPU_ALGORITHMS } from "./CPUScheduling.jsx";

// This page keeps its own process list, separate from the CPU Scheduling page.
const DEFAULT_ROWS = [
  { pid: "P1", arrival: "0", burst: "6", priority: "3" },
  { pid: "P2", arrival: "1", burst: "4", priority: "1" },
  { pid: "P3", arrival: "3", burst: "5", priority: "2" },
  { pid: "P4", arrival: "6", burst: "2", priority: "4" },
];

const EXAMPLE_ROWS = [
  { pid: "P1", arrival: "0", burst: "7", priority: "2" },
  { pid: "P2", arrival: "2", burst: "4", priority: "1" },
  { pid: "P3", arrival: "4", burst: "1", priority: "3" },
  { pid: "P4", arrival: "5", burst: "4", priority: "2" },
];

// Milliseconds the clock waits before moving one time unit.
const SPEEDS = { slow: 900, normal: 450, fast: 150 };

/**
 * What the process table shows at clock time t.
 * Everything is read from the schedule (the Gantt segments) that the algorithm produced,
 * so the table can never disagree with the chart.
 *
 *   running   = the process whose block covers [t, t + 1)
 *   completed = t has reached the process's completion time
 *   not arrived = t is before the arrival time; otherwise the process is ready
 */
function snapshotAt(result, t) {
  const current = result.gantt.find((s) => s.start <= t && t < s.end);
  const runningPid = current ? current.pid : null;

  const rows = result.processes.map((p) => {
    let executed = 0;
    for (const s of result.gantt) {
      if (s.pid === p.pid && s.start < t) executed += Math.min(s.end, t) - s.start;
    }
    const done = t >= p.completion;
    let status = "ready";
    if (done) status = "completed";
    else if (p.pid === runningPid) status = "running";
    else if (t < p.arrival) status = "new";

    return {
      pid: p.pid,
      arrival: p.arrival,
      burst: p.burst,
      priority: p.priority,
      status,
      remaining: p.burst - executed,
      waiting: done ? p.waiting : null,
      turnaround: done ? p.turnaround : null,
    };
  });

  return {
    rows,
    running: runningPid,
    idle: current ? current.pid === null : false,
    finished: !current,
    ready: rows.filter((r) => r.status === "ready").map((r) => r.pid),
    completed: rows.filter((r) => r.status === "completed").length,
  };
}

export default function TaskManager() {
  const [algoId, setAlgoId] = useState("fcfs");
  const [rows, setRows] = useState(DEFAULT_ROWS);
  const [quantum, setQuantum] = useState("2");
  const [priorityRule, setPriorityRule] = useState("low");
  const [errors, setErrors] = useState([]);

  const [sim, setSim] = useState(null); // algorithm result for the running simulation
  const [time, setTime] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState("normal");
  const simRef = useRef(null);

  const algo = CPU_ALGORITHMS.find((a) => a.id === algoId);

  // Any change to the inputs makes the running simulation out of date, so it is cleared.
  const clearSim = () => {
    setSim(null);
    setPlaying(false);
    setErrors([]);
  };
  const edit = (setter) => (value) => {
    setter(value);
    clearSim();
  };

  const chooseAlgorithm = (id) => {
    setAlgoId(id);
    clearSim();
  };

  const start = () => {
    try {
      const processes = rowsToProcesses(rows, algo.usesPriority);
      const data = algo.run(processes, {
        quantum: toNumber(quantum),
        lowerIsHigher: priorityRule === "low",
      });
      setSim({ ...data, usesPriority: Boolean(algo.usesPriority) });
      setTime(data.startTime);
      setPlaying(data.endTime > data.startTime);
      setErrors([]);
    } catch (error) {
      setSim(null);
      setPlaying(false);
      setErrors(errorMessages(error));
    }
  };

  const reset = () => {
    setRows(DEFAULT_ROWS);
    setQuantum("2");
    setPriorityRule("low");
    clearSim();
  };

  const loadExample = () => {
    setRows(EXAMPLE_ROWS);
    setQuantum("2");
    clearSim();
  };

  // On phones and tablets, bring the simulation into view after starting it.
  useEffect(() => {
    if (sim && window.matchMedia("(max-width: 1024px)").matches) {
      simRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, [sim]);

  // The clock: one time unit per tick while playing.
  useEffect(() => {
    if (!playing || !sim) return undefined;
    const id = window.setInterval(() => {
      setTime((t) => Math.min(t + 1, sim.endTime));
    }, SPEEDS[speed]);
    return () => window.clearInterval(id);
  }, [playing, sim, speed]);

  // Stop automatically when the schedule is finished.
  useEffect(() => {
    if (sim && time >= sim.endTime) setPlaying(false);
  }, [time, sim]);

  const snap = useMemo(() => (sim ? snapshotAt(sim, time) : null), [sim, time]);
  const atStart = sim ? time <= sim.startTime : true;
  const atEnd = sim ? time >= sim.endTime : false;

  const stepBy = (delta) => {
    setPlaying(false);
    setTime((t) => Math.min(Math.max(t + delta, sim.startTime), sim.endTime));
  };
  const restart = () => {
    setPlaying(false);
    setTime(sim.startTime);
  };
  const skipToEnd = () => {
    setPlaying(false);
    setTime(sim.endTime);
  };
  const togglePlay = () => {
    if (atEnd) {
      setTime(sim.startTime);
      setPlaying(true);
    } else {
      setPlaying((p) => !p);
    }
  };

  // ----- final results table -----
  const columns = sim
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
        ...(sim.usesPriority ? [{ key: "priority", label: "Priority", align: "right" }] : []),
        { key: "completion", label: "Completion", align: "right" },
        { key: "turnaround", label: "Turnaround", align: "right" },
        { key: "waiting", label: "Waiting", align: "right" },
        { key: "response", label: "Response", align: "right" },
      ]
    : [];

  let cpuValue = "";
  let cpuHint = "";
  if (snap) {
    if (snap.running) {
      cpuValue = snap.running;
      cpuHint = "running now";
    } else if (snap.idle) {
      cpuValue = "Idle";
      cpuHint = "no process has arrived";
    } else {
      cpuValue = "Finished";
      cpuHint = "all processes done";
    }
  }

  return (
    <>
      <header className="page-header">
        <p className="eyebrow">06 · Additional feature</p>
        <h1>Task Manager</h1>
        <p>
          A simulated process table. Pick a scheduling algorithm, create your own processes, and watch
          each one move from Ready to Running to Completed as the clock advances.
        </p>
      </header>

      <section>
        <h2 className="section-label">1 · Choose a scheduling algorithm</h2>
        <AlgorithmGrid label="Scheduling algorithm">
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
        <h2 className="section-label">2 · Create the processes</h2>
        <InputForm
          title="Process list"
          subtitle="These processes exist only in this simulation; nothing is read from your computer. This list is separate from the CPU Scheduling page."
          onSubmit={start}
          onReset={reset}
          onLoadSample={loadExample}
          submitLabel="Start simulation"
          errors={errors}
        >
          <ProcessEditor rows={rows} onChange={edit(setRows)} showPriority={algo.usesPriority} />

          {(algo.usesQuantum || algo.usesPriority) && (
            <div className="form-grid">
              {algo.usesQuantum && (
                <TextField
                  label="Time quantum"
                  value={quantum}
                  onChange={edit(setQuantum)}
                  inputMode="numeric"
                  hint="Length of each time slice (whole number ≥ 1)."
                />
              )}
              {algo.usesPriority && (
                <SelectField
                  label="Priority rule"
                  value={priorityRule}
                  onChange={edit(setPriorityRule)}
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

      {sim && snap && (
        <>
          <section ref={simRef} className="stack results-area">
            <h2 className="section-label">3 · Simulation</h2>

            <div className="panel">
              <div className="panel-head">
                <h3 className="panel-title">CPU timeline</h3>
                <p className="panel-sub">
                  The chart fills in as the clock moves. Use Play, Step, or the slider to move through time.
                </p>
              </div>

              <GanttChart
                segments={sim.gantt}
                pids={sim.processes.map((p) => p.pid)}
                visibleUntil={time}
                title={sim.algorithm}
              />

              <div className="controls" role="group" aria-label="Simulation controls">
                <button type="button" className="btn btn-secondary" onClick={restart} disabled={atStart && !playing}>
                  Restart
                </button>
                <button type="button" className="btn btn-secondary" onClick={() => stepBy(-1)} disabled={atStart}>
                  Back
                </button>
                <button type="button" className="btn btn-primary" onClick={togglePlay}>
                  {playing ? "Pause" : atEnd ? "Replay" : "Play"}
                </button>
                <button type="button" className="btn btn-secondary" onClick={() => stepBy(1)} disabled={atEnd}>
                  Step
                </button>
                <button type="button" className="btn btn-secondary" onClick={skipToEnd} disabled={atEnd}>
                  Skip to end
                </button>
                <input
                  type="range"
                  min={sim.startTime}
                  max={sim.endTime}
                  step={1}
                  value={time}
                  aria-label="Simulation time"
                  onChange={(e) => {
                    setPlaying(false);
                    setTime(Number(e.target.value));
                  }}
                />
                <span className="controls-time" aria-hidden="true">
                  t = {time} / {sim.endTime}
                </span>
                <select
                  aria-label="Playback speed"
                  value={speed}
                  onChange={(e) => setSpeed(e.target.value)}
                >
                  <option value="slow">Slow</option>
                  <option value="normal">Normal</option>
                  <option value="fast">Fast</option>
                </select>
              </div>
            </div>

            <SummaryCards
              items={[
                { label: "Clock", value: `t = ${time}`, hint: `schedule ends at ${sim.endTime}` },
                { label: "CPU", value: cpuValue, hint: cpuHint },
                {
                  label: "Ready",
                  value: snap.ready.length ? snap.ready.join(", ") : "None",
                  hint: "waiting for the CPU",
                },
                { label: "Completed", value: `${snap.completed} / ${sim.processes.length}` },
              ]}
            />

            <div className="panel">
              <div className="panel-head">
                <h3 className="panel-title">Process table</h3>
                <p className="panel-sub">Status of every process at t = {time}.</p>
              </div>
              <TaskManagerTable processes={snap.rows} showPriority={sim.usesPriority} />
            </div>
          </section>

          <section className="stack results-area">
            <h2 className="section-label">4 · Final results</h2>

            <SummaryCards
              items={[
                { label: "Avg waiting time", value: fmt(sim.averages.waiting) },
                { label: "Avg turnaround time", value: fmt(sim.averages.turnaround) },
                { label: "Avg response time", value: fmt(sim.averages.response) },
                { label: "CPU utilization", value: `${fmt(sim.cpuUtilization)}%` },
                { label: "Throughput", value: fmt(sim.throughput, 3), hint: "processes per time unit" },
              ]}
            />

            <div className="panel">
              <div className="panel-head">
                <h3 className="panel-title">Process details</h3>
                <p className="panel-sub">Values for the finished schedule, whatever time the clock shows.</p>
              </div>
              <ResultsTable
                columns={columns}
                rows={sim.processes}
                footer={{
                  pid: "Average",
                  turnaround: fmt(sim.averages.turnaround),
                  waiting: fmt(sim.averages.waiting),
                  response: fmt(sim.averages.response),
                }}
              />
              <p className="note">
                Turnaround = Completion − Arrival · Waiting = Turnaround − Burst · Response = first time on
                the CPU − Arrival
              </p>
            </div>
          </section>
        </>
      )}
    </>
  );
}
