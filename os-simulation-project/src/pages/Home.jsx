// Home page: a short introduction and a card for every section.
// `sections` and `onNavigate` are passed in by App.jsx.
export default function Home({ sections, onNavigate }) {
  return (
    <>
      <header className="hero">
        <p className="eyebrow">Operating System simulation project</p>
        <h1>
          See how an operating system <span className="gradient-text">makes its decisions.</span>
        </h1>
        <p className="hero-lead">
          Enter your own values, run the real algorithms in your browser, and read the results as
          charts, timelines, and tables.
        </p>

        <ol className="steps">
          <li>
            <span>1</span> Pick a section
          </li>
          <li>
            <span>2</span> Enter your values
          </li>
          <li>
            <span>3</span> Run and read the result
          </li>
        </ol>
      </header>

      <div className="home-grid">
        {sections.map((section, index) => {
          if (section.id === "home") return null;
          return (
            <button
              type="button"
              key={section.id}
              className="home-card"
              style={{ "--card-accent": section.accent }}
              onClick={() => onNavigate(section.id)}
            >
              <span className="home-card-top">
                <span className="home-card-index">{String(index).padStart(2, "0")}</span>
                {section.group === "Additional" && <span className="home-card-badge">Additional</span>}
              </span>
              <span className="home-card-title">{section.label}</span>
              <span className="home-card-summary">{section.summary}</span>
              <span className="home-card-algos">
                {section.algorithms.map((name) => (
                  <span className="chip" key={name}>
                    {name}
                  </span>
                ))}
              </span>
              <span className="home-card-cta">Open →</span>
            </button>
          );
        })}
      </div>
    </>
  );
}
