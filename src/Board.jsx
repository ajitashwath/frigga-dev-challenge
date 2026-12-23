import React, { useState } from "react";
import { MapPin, CalendarDays, Star, Plus, StickyNote } from "lucide-react";
import logos from "./logos.json";
import { stages } from "../shared";
function Logo({ company }) {
  const name = company.toLowerCase();
  const icon = logos[name];
  if (name === "figma")
    return (
      <span className="logo figma">
        <svg width="22" height="32" viewBox="0 0 20 30">
          <path fill="#f54" d="M10 0H5a5 5 0 000 10h5Z" />
          <path fill="#ff8a80" d="M10 0h5a5 5 0 010 10h-5Z" />
          <path fill="#a259ff" d="M10 10H5a5 5 0 000 10h5Z" />
          <circle cx="15" cy="15" r="5" fill="#1bf" />
          <path fill="#0ca" d="M10 20H5a5 5 0 105 5Z" />
        </svg>
      </span>
    );
  const boxed = ["linear", "stripe", "airbnb", "dropbox", "vercel"].includes(
    name,
  );
  return (
    <span
      className={"logo " + (name === "canva" ? "canva" : "")}
      style={boxed ? { background: "#" + icon[0] } : undefined}
    >
      {icon ? (
        <svg
          width={boxed ? 26 : 36}
          viewBox="0 0 24 24"
          fill={boxed ? "white" : "#" + icon[0]}
        >
          <path d={icon[1]} />
        </svg>
      ) : (
        company[0].toUpperCase()
      )}
    </span>
  );
}
function Card({ job, edit, update }) {
  return (
    <article
      draggable
      onDragStart={(e) => e.dataTransfer.setData("application/id", job._id)}
    >
      <button className="card" onClick={() => edit(job)}>
        <span className="heading">
          <Logo company={job.company} />
          <span>
            <b>{job.role}</b>
            <span className="company">{job.company}</span>
          </span>
        </span>
        <span className="place">
          <MapPin />
          {job.location}
        </span>
        <span className="tags">
          <span>{job.type}</span>
          <span>{job.mode}</span>
        </span>
        <span className="date">
          <CalendarDays />
          Applied{" "}
          {new Date(job.date + "T00:00:00").toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
            year: "numeric",
          })}
          {job.notes && <StickyNote />}
        </span>
      </button>
      <button
        className={"star " + (job.starred ? "on" : "")}
        aria-label={"Star " + job.company}
        aria-pressed={job.starred}
        onClick={() => update(job._id, { starred: !job.starred })}
      >
        <Star />
      </button>
    </article>
  );
}
export default function Board({ jobs, edit, update, list }) {
  const [hover, setHover] = useState("");
  return (
    <div className={list ? "list" : "board"} onDragEnd={() => setHover("")}>
      {stages.map((stage, index) => {
        const group = jobs.filter((j) => j.stage === stage);
        return (
          <section
            key={stage}
            className={"stage s" + index + (hover === stage ? " hover" : "")}
            onDragOver={(e) => {
              e.preventDefault();
              setHover(stage);
            }}
            onDragLeave={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget)) setHover("");
            }}
            onDrop={(e) => {
              e.preventDefault();
              setHover("");
              const id = e.dataTransfer.getData("application/id");
              if (jobs.some((j) => j._id === id && j.stage !== stage))
                update(id, { stage });
            }}
          >
            <div className="row">
              <h3>
                <i />
                {stage}
                <small>{group.length}</small>
              </h3>
              <button
                aria-label={"Add to " + stage}
                onClick={() => edit({ stage })}
              >
                <Plus />
              </button>
            </div>
            {group.map((job) => (
              <Card key={job._id} {...{ job, edit, update }} />
            ))}
            {!group.length && (
              <button className="empty" onClick={() => edit({ stage })}>
                <Plus />
                Add application
              </button>
            )}
          </section>
        );
      })}
    </div>
  );
}
