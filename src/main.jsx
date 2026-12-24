import React, { useState, useEffect } from "react";
import { createRoot } from "react-dom/client";
import {
  Layers,
  BriefcaseBusiness,
  Star,
  ChartNoAxesColumn,
  Plus,
  Search,
  SlidersHorizontal,
  ArrowDownUp,
  Columns3,
  List,
  CircleHelp,
} from "lucide-react";
import "@fontsource-variable/inter/index.css";
import "./style.css";
import { modes, types, stages } from "../shared";
import Board from "./Board";
import { Modal, Editor } from "./Editor";
import { compareJobs } from "./presentation";
import { examples } from "../server/seed";

const demoKey = "shortlist.demo.v1";
function loadDemo() {
  const stored = localStorage.getItem(demoKey);
  if (stored !== null) return JSON.parse(stored);
  const jobs = examples().map((job) => ({ ...job, _id: crypto.randomUUID() }));
  localStorage.setItem(demoKey, JSON.stringify(jobs));
  return jobs;
}

async function request(method = "GET", id = "", data) {
  const response = await fetch("/api/applications" + (id ? "/" + id : ""), {
    method,
    headers: { "Content-Type": "application/json" },
    body: method === "DELETE" ? undefined : JSON.stringify(data),
  });
  if (response.status === 204) return;
  const body = await response.json().catch(() => null);
  if (!response.ok || !body)
    throw new Error(
      body?.error || "Cannot reach the server. Please try again.",
    );
  return body;
}
const tabs = [
  ["Applications", BriefcaseBusiness],
  ["Starred", Star],
  ["Insights", ChartNoAxesColumn],
];
function App() {
  const [jobs, setJobs] = useState(null);
  const [demo, setDemo] = useState(false);
  const [tab, setTab] = useState(0);
  const [list, setList] = useState(false);
  const [modal, setModal] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState("Newest first");
  const [filter, setFilter] = useState("");
  useEffect(() => {
    request()
      .then((result) => {
        setDemo(result.demo === true);
        setJobs(result.demo ? loadDemo() : result);
      })
      .catch((e) => setError(e.message));
  }, []);
  function reset() {
    setQuery("");
    setFilter("");
  }
  function edit(value) {
    if (!busy) {
      if (jobs) setError("");
      setModal(value);
    }
  }
  async function save(method, id, data) {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const result = demo
        ? {
            ...jobs.find((job) => job._id === id),
            ...data,
            _id: id || crypto.randomUUID(),
          }
        : await request(method, id, data);
      const next =
        method === "DELETE"
          ? jobs.filter((j) => j._id !== id)
          : id
            ? jobs.map((j) => (j._id === id ? result : j))
            : [result, ...jobs];
      if (demo) localStorage.setItem(demoKey, JSON.stringify(next));
      setJobs(next);
      if (modal) {
        reset();
        if (method === "POST") setTab(0);
      }
      setModal(null);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  const shown = (jobs || []).filter(
    (j) =>
      (tab !== 1 || j.starred) &&
      (!filter || [j.mode, j.type].includes(filter)) &&
      [j.company, j.role, j.location].some((v) =>
        v.toLowerCase().includes(query.trim().toLowerCase()),
      ),
  );
  shown.sort((a, b) => compareJobs(a, b, sort));
  return (
    <>
      <header>
        <div className="wrap">
          <div className="brand">
            <span>
              <Layers />
            </span>
            Shortlist
          </div>
          <nav>
            {tabs.map(([title, Icon], i) => (
              <button
                key={title}
                className={tab === i ? "active" : ""}
                onClick={() => {
                  setTab(i);
                  reset();
                }}
              >
                <Icon />
                {title}
              </button>
            ))}
          </nav>
          <button aria-label="Help" onClick={() => edit("help")}>
            <CircleHelp />
          </button>
          <span className="avatar">AJ</span>
        </div>
      </header>
      <main className="wrap">
        <div className="row title">
          <div>
            <h1>
              {["My applications", "Starred applications", "Insights"][tab]}
            </h1>
            <p className={demo ? "demo" : undefined}>
              {demo
                ? "Demo · Saved in this browser only"
                : tab === 2
                  ? "Current distribution across hiring stages."
                  : tab === 1
                    ? "Keep your favorite opportunities in one place."
                    : "Track and manage your job applications."}
            </p>
          </div>
          <button disabled={!jobs} className="primary" onClick={() => edit({})}>
            <Plus />
            Add application
          </button>
        </div>
        {error && !modal && (
          <p role="alert">
            {error} <button onClick={() => location.reload()}>Reload</button>
          </p>
        )}
        {!jobs ? (
          !error && <p>Loading applications…</p>
        ) : tab === 2 ? (
          <div className="insights">
            <h2>
              {jobs.length} applications ·{" "}
              {jobs.filter((j) => j.starred).length} starred
            </h2>
            {stages.map((stage, i) => {
              const count = jobs.filter((j) => j.stage === stage).length;
              return (
                <div key={stage} className={"s" + i}>
                  <h3>
                    {stage} · {count}
                  </h3>
                  <div className="track">
                    <div
                      style={{
                        width: (100 * count) / (jobs.length || 1) + "%",
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <>
            <div className="tools">
              <label className="search">
                <Search />
                <input
                  type="search"
                  placeholder="Search applications..."
                  aria-label="Search applications"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
              </label>
              <label className="control">
                <SlidersHorizontal />
                <select
                  aria-label="Filter"
                  value={filter}
                  onChange={(e) => setFilter(e.target.value)}
                >
                  <option value="">Filter</option>
                  <optgroup label="Work mode">
                    {modes.map((v) => (
                      <option key={v}>{v}</option>
                    ))}
                  </optgroup>
                  <optgroup label="Job type">
                    {types.map((v) => (
                      <option key={v}>{v}</option>
                    ))}
                  </optgroup>
                </select>
              </label>
              <label className="control">
                <ArrowDownUp />
                <select
                  aria-label="Sort"
                  value={sort}
                  onChange={(e) => setSort(e.target.value)}
                >
                  <option>Newest first</option>
                  <option>Oldest first</option>
                  <option>Company A–Z</option>
                </select>
              </label>
              <div className="toggle">
                {[Columns3, List].map((Icon, i) => (
                  <button
                    key={i}
                    aria-label={i ? "List view" : "Board view"}
                    aria-pressed={list === !!i}
                    onClick={() => setList(!!i)}
                  >
                    <Icon />
                  </button>
                ))}
              </div>
            </div>
            {!shown.length && (
              <p className="notice">
                {query || filter ? (
                  <>
                    <span>No matching applications.</span>
                    <button onClick={reset}>Clear filters</button>
                  </>
                ) : tab === 1 ? (
                  "Star a card to see it here."
                ) : (
                  "Add an application to get started."
                )}
              </p>
            )}
            <Board
              jobs={shown}
              edit={edit}
              update={(id, data) => save("PATCH", id, data)}
              list={list}
            />
          </>
        )}
      </main>
      {modal === "help" ? (
        <Modal title="Using Shortlist" close={() => edit(null)}>
          <p>
            Click a card to edit its details, change stage, write notes or
            delete it. You can also drag cards between stages.
          </p>
          <p>
            Use the star to save a favorite. Search by company, role or city.
            Insights includes all applications.
          </p>
        </Modal>
      ) : (
        modal && (
          <Editor
            job={modal}
            close={() => edit(null)}
            {...{ save, busy, error }}
          />
        )
      )}
    </>
  );
}
createRoot(document.getElementById("root")).render(<App />);
