import React, { useEffect, useRef, useState } from "react";

export default function NotesWorkspace({ api }) {
  const [notes, setNotes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [refreshToken, setRefreshToken] = useState(0);

  const [selectedId, setSelectedId] = useState(null);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitStatus, setSubmitStatus] = useState("");
  const [formError, setFormError] = useState("");

  const latestLoad = useRef(0);
  const selectedIdRef = useRef(selectedId);
  selectedIdRef.current = selectedId;

  useEffect(() => {
    const requestId = ++latestLoad.current;
    const controller = new AbortController();
    let active = true;

    setLoading(true);
    setLoadError("");

    api
      .list({ signal: controller.signal })
      .then((nextNotes) => {
        if (
          !active ||
          controller.signal.aborted ||
          requestId !== latestLoad.current
        ) {
          return;
        }

        const list = Array.isArray(nextNotes) ? nextNotes : [];
        setNotes(list);
        setLoading(false);

        const currentId = selectedIdRef.current;
        if (currentId !== null) {
          const stillExists = list.find((note) => note.id === currentId);
          if (!stillExists) {
            setSelectedId(null);
            setTitle("");
            setBody("");
          }
        }
      })
      .catch((err) => {
        if (
          !active ||
          controller.signal.aborted ||
          requestId !== latestLoad.current ||
          err?.name === "AbortError"
        ) {
          return;
        }

        setLoading(false);
        setLoadError("Notițele nu au putut fi încărcate.");
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [api, refreshToken]);

  function handleSelectNote(note) {
    setSelectedId(note.id);
    setTitle(note.title);
    setBody(note.body);
    setFormError("");
    setSubmitStatus("");
  }

  function handleNewNote() {
    setSelectedId(null);
    setTitle("");
    setBody("");
    setFormError("");
    setSubmitStatus("");
  }

  function handleRefresh() {
    setRefreshToken((count) => count + 1);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (submitting) {
      return;
    }

    const trimmedTitle = title.trim();
    const trimmedBody = body.trim();

    if (!trimmedTitle) {
      setFormError("Titlul este obligatoriu.");
      return;
    }

    setSubmitting(true);
    setFormError("");
    setSubmitStatus("Se salvează notița...");

    try {
      if (selectedId === null) {
        const created = await api.create({
          title: trimmedTitle,
          body: trimmedBody,
        });
        setNotes((current) => [...current, created]);
        setSelectedId(created.id);
        setTitle(created.title);
        setBody(created.body);
      } else {
        const updated = await api.update(selectedId, {
          title: trimmedTitle,
          body: trimmedBody,
        });
        setNotes((current) =>
          current.map((note) => (note.id === updated.id ? updated : note))
        );
        setSelectedId(updated.id);
        setTitle(updated.title);
        setBody(updated.body);
      }
      setSubmitStatus("");
    } catch {
      setSubmitStatus("");
      setFormError("Notița nu a putut fi salvată.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete() {
    if (selectedId === null || submitting) {
      return;
    }

    setSubmitting(true);
    setFormError("");
    setSubmitStatus("Se șterge notița...");

    try {
      await api.remove(selectedId);
      setNotes((current) => current.filter((note) => note.id !== selectedId));
      setSelectedId(null);
      setTitle("");
      setBody("");
      setSubmitStatus("");
    } catch {
      setSubmitStatus("");
      setFormError("Notița nu a putut fi ștearsă.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main>
      <h1>Notițe full-stack</h1>

      <div>
        <button type="button" onClick={handleNewNote} disabled={submitting}>
          Notiță nouă
        </button>{" "}
        <button type="button" onClick={handleRefresh} disabled={submitting}>
          Reîmprospătează notițele
        </button>
      </div>

      {loading && <p role="status">Se încarcă notițele...</p>}
      {loadError && <p role="alert">{loadError}</p>}

      {!loading && notes.length === 0 ? (
        <p role="status">Nu există încă notițe.</p>
      ) : (
        <ul>
          {notes.map((note) => (
            <li key={note.id}>
              <button
                type="button"
                aria-pressed={selectedId === note.id}
                onClick={() => handleSelectNote(note)}
                disabled={submitting}
              >
                {note.title}
              </button>
            </li>
          ))}
        </ul>
      )}

      <form onSubmit={handleSubmit} noValidate>
        <h2>{selectedId === null ? "Notiță nouă" : "Editează notița"}</h2>

        <label htmlFor="note-title">Titlu</label>
        <input
          id="note-title"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          disabled={submitting}
        />

        <label htmlFor="note-body">Conținut</label>
        <textarea
          id="note-body"
          value={body}
          onChange={(event) => setBody(event.target.value)}
          disabled={submitting}
        />

        {submitStatus && <p role="status">{submitStatus}</p>}
        {formError && <p role="alert">{formError}</p>}

        <div>
          <button type="submit" disabled={submitting}>
            Salvează notița
          </button>
          {selectedId !== null && (
            <>
              {" "}
              <button
                type="button"
                onClick={handleDelete}
                disabled={submitting}
              >
                Șterge notița
              </button>
            </>
          )}
        </div>
      </form>
    </main>
  );
}