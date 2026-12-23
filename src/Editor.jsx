import React, { useRef, useEffect, useState } from "react";
import { X, Trash2 } from "lucide-react";
import { stages, modes, types, today } from "../shared";

export function Modal({ title, close, children }) {
  const ref = useRef(null);
  useEffect(() => {
    ref.current.showModal();
  }, []);
  return (
    <dialog
      ref={ref}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      aria-label={title}
    >
      <div className="row">
        <h2>{title}</h2>
        <button aria-label="Close" onClick={close}>
          <X />
        </button>
      </div>
      {children}
    </dialog>
  );
}
export function Editor({ job, close, save, busy, error }) {
  const [deleting, setDeleting] = useState(false);
  function submit(e) {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.currentTarget));
    save(
      job._id ? (deleting ? "DELETE" : "PATCH") : "POST",
      job._id,
      job._id ? data : { ...data, starred: false },
    );
  }
  return (
    <Modal
      title={
        deleting
          ? "Delete application?"
          : job._id
            ? "Edit application"
            : "Add application"
      }
      close={close}
    >
      <form onSubmit={submit}>
        {deleting && (
          <p>
            Remove {job.role} at {job.company}? This cannot be undone.
          </p>
        )}
        <div hidden={deleting}>
          <div className="fields">
            {["company", "role", "location"].map((name) => (
              <label key={name}>
                {name === "role"
                  ? "Job title"
                  : name[0].toUpperCase() + name.slice(1)}
                <input
                  required
                  pattern=".*\S.*"
                  name={name}
                  defaultValue={job[name]}
                  maxLength={80}
                />
              </label>
            ))}
            <label>
              Applied on
              <input
                type="date"
                name="date"
                required
                defaultValue={job.date || today()}
              />
            </label>
            {Object.entries({ stage: stages, mode: modes, type: types }).map(
              ([key, values]) => (
                <label key={key}>
                  {key === "mode"
                    ? "Work mode"
                    : key[0].toUpperCase() + key.slice(1)}
                  <select name={key} defaultValue={job[key]}>
                    {values.map((v) => (
                      <option key={v}>{v}</option>
                    ))}
                  </select>
                </label>
              ),
            )}
            <label className="wide">
              Notes
              <textarea
                name="notes"
                rows={3}
                defaultValue={job.notes}
                maxLength={2000}
                placeholder="Next steps, contacts, or interview details"
              />
            </label>
          </div>
        </div>
        {error && <p role="alert">{error}</p>}
        <footer>
          {job._id && !deleting && (
            <button
              type="button"
              className="danger"
              onClick={() => setDeleting(true)}
            >
              <Trash2 />
              Delete
            </button>
          )}
          <button
            type="button"
            onClick={deleting ? () => setDeleting(false) : close}
          >
            Cancel
          </button>
          <button
            formNoValidate={deleting}
            disabled={busy}
            className={"primary " + (deleting ? "red" : "")}
          >
            {deleting
              ? "Confirm delete"
              : job._id
                ? "Save changes"
                : "Add application"}
          </button>
        </footer>
      </form>
    </Modal>
  );
}
