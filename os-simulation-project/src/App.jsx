import { useCallback, useEffect, useState } from "react";
import Navbar from "./components/Navbar.jsx";
import Sidebar from "./components/Sidebar.jsx";
import Home from "./pages/Home.jsx";
import CPUScheduling from "./pages/CPUScheduling.jsx";
import MemoryAllocation from "./pages/MemoryAllocation.jsx";
import PageReplacement from "./pages/PageReplacement.jsx";
import DiskScheduling from "./pages/DiskScheduling.jsx";
import BankersAlgorithm from "./pages/BankersAlgorithm.jsx";
import TaskManager from "./pages/TaskManager.jsx";

// Every section of the site. The sidebar and the Home cards are built from this list.
//   accent     = the section's color (see global.css)
//   algorithms = names shown on the Home card
export const SECTIONS = [
  {
    id: "home",
    label: "Home",
    hint: "Overview",
    accent: "var(--accent-task)",
    group: "Overview",
  },
  {
    id: "cpu",
    label: "CPU Scheduling",
    hint: "FCFS · SJF · SRTF · Priority · RR",
    accent: "var(--accent-cpu)",
    group: "Required algorithms",
    summary: "Decide which process gets the CPU, and when.",
    algorithms: ["FCFS", "SJF", "SRTF", "Priority (preemptive)", "Priority (non-preemptive)", "Round Robin"],
  },
  {
    id: "memory",
    label: "Memory Allocation",
    hint: "First · Best · Worst Fit",
    accent: "var(--accent-mem)",
    group: "Required algorithms",
    summary: "Place processes into contiguous memory blocks.",
    algorithms: ["First Fit", "Best Fit", "Worst Fit"],
  },
  {
    id: "page",
    label: "Page Replacement",
    hint: "FIFO · LRU · Optimal",
    accent: "var(--accent-page)",
    group: "Required algorithms",
    summary: "Choose which page to evict when a page fault occurs.",
    algorithms: ["FIFO", "LRU", "Optimal"],
  },
  {
    id: "disk",
    label: "Disk Scheduling",
    hint: "FCFS · SSTF · SCAN · LOOK",
    accent: "var(--accent-disk)",
    group: "Required algorithms",
    summary: "Order disk requests to control head movement.",
    algorithms: ["FCFS", "SSTF", "SCAN", "C-SCAN", "LOOK", "C-LOOK"],
  },
  {
    id: "bankers",
    label: "Banker's Algorithm",
    hint: "Safety check · Safe sequence",
    accent: "var(--accent-bank)",
    group: "Required algorithms",
    summary: "Check whether a resource-allocation state is safe.",
    algorithms: ["Safety check", "Safe sequence"],
  },
  {
    id: "task",
    label: "Task Manager",
    hint: "Simulated processes",
    accent: "var(--accent-task)",
    group: "Additional",
    summary: "Watch simulated processes run, step by step.",
    algorithms: ["Uses the CPU scheduling algorithms"],
  },
];

// Section id → page component.
const PAGES = {
  home: Home,
  cpu: CPUScheduling,
  memory: MemoryAllocation,
  page: PageReplacement,
  disk: DiskScheduling,
  bankers: BankersAlgorithm,
  task: TaskManager,
};

// The section is kept in the URL hash (#cpu, #disk, …) so refresh and the back button work.
function sectionFromHash() {
  const id = window.location.hash.slice(1);
  return SECTIONS.some((s) => s.id === id) ? id : "home";
}

export default function App() {
  const [active, setActive] = useState(sectionFromHash);
  const [visited, setVisited] = useState(() => new Set([sectionFromHash()]));
  const [menuOpen, setMenuOpen] = useState(false);

  // React to the URL hash changing (sidebar clicks, back/forward buttons).
  useEffect(() => {
    const onHashChange = () => {
      setActive(sectionFromHash());
      setMenuOpen(false);
      window.scrollTo(0, 0);
    };
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, []);

  const current = SECTIONS.find((s) => s.id === active);

  useEffect(() => {
    setVisited((prev) => (prev.has(active) ? prev : new Set(prev).add(active)));
    document.title = active === "home" ? "OS Simulator" : `${current.label} · OS Simulator`;
  }, [active, current.label]);

  const navigate = useCallback((id) => {
    if (window.location.hash.slice(1) === id) {
      setMenuOpen(false);
      return;
    }
    window.location.hash = id; // triggers the hashchange handler above
  }, []);

  const closeMenu = useCallback(() => setMenuOpen(false), []);

  return (
    <div className="app-shell" data-section={active}>
      <Navbar
        onMenuClick={() => setMenuOpen((open) => !open)}
        menuOpen={menuOpen}
        sectionLabel={active === "home" ? "" : current.label}
      />
      <Sidebar sections={SECTIONS} active={active} onSelect={navigate} open={menuOpen} onClose={closeMenu} />

      <main className="app-main">
        {/* Pages you have opened stay mounted (just hidden), so typed inputs and results are kept. */}
        {SECTIONS.filter((s) => visited.has(s.id) || s.id === active).map((s) => {
          const Page = PAGES[s.id];
          return (
            <div className="page stack" key={s.id} hidden={s.id !== active}>
              <Page sections={SECTIONS} onNavigate={navigate} />
            </div>
          );
        })}
      </main>
    </div>
  );
}
