import React, { useState } from "react";
import {
  Link,
  Navigate,
  Route,
  Routes,
  useNavigate,
  useParams,
} from "react-router-dom";

function NoteNotFound() {
  return (
    <main>
      <h1>Notița nu a fost găsită</h1>
      <p role="status">Notița solicitată nu există.</p>
      <nav>
        <Link to="/notes">Înapoi la notițe</Link>
      </nav>
    </main>
  );
}

function PageNotFound() {
  return (
    <main>
      <h1>Pagina nu a fost găsită</h1>
      <p role="status">Adresa solicitată nu există.</p>
      <nav>
        <Link to="/notes">Înapoi la notițe</Link>
      </nav>
    </main>
  );
}

function NoteForm({
  heading,
  initialTitle = "",
  initialBody = "",
  cancelTo,
  onSubmit,
}) {
  const [title, setTitle] = useState(initialTitle);
  const [body, setBody] = useState(initialBody);
  const [error, setError] = useState("");

  function handleSubmit(event) {
    event.preventDefault();
    const trimmedTitle = title.trim();
    const trimmedBody = body.trim();

    if (!trimmedTitle) {
      setError("Titlul este obligatoriu.");
      return;
    }

    setError("");
    onSubmit({ title: trimmedTitle, body: trimmedBody });
  }

  return (
    <main>
      <h1>{heading}</h1>
      <form onSubmit={handleSubmit} noValidate>
        <label htmlFor="note-title">Titlu</label>
        <input
          id="note-title"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
        />
        <label htmlFor="note-body">Conținut</label>
        <textarea
          id="note-body"
          value={body}
          onChange={(event) => setBody(event.target.value)}
        />
        {error && <p role="alert">{error}</p>}
        <p>
          <button type="submit">Salvează notița</button>{" "}
          <Link to={cancelTo}>Anulează</Link>
        </p>
      </form>
    </main>
  );
}

function NotesListPage({ store }) {
  const notes = store.list();

  return (
    <main>
      <h1>Notițe</h1>
      <nav>
        <Link to="/notes/new">Notiță nouă</Link>
      </nav>
      {notes.length === 0 ? (
        <p role="status">Nu există încă notițe.</p>
      ) : (
        <ul>
          {notes.map((note) => (
            <li key={note.id}>
              <Link to={`/notes/${note.id}`}>{note.title}</Link>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}

function NoteDetailPage({ store }) {
  const { noteId } = useParams();
  const note = store.get(noteId);

  if (!note) {
    return <NoteNotFound />;
  }

  return (
    <main>
      <h1>{note.title}</h1>
      <p>{note.body}</p>
      <nav>
        <Link to={`/notes/${note.id}/edit`}>Editează notița</Link>{" "}
        <Link to="/notes">Înapoi la notițe</Link>
      </nav>
    </main>
  );
}

function NewNotePage({ store }) {
  const navigate = useNavigate();

  function handleCreate(input) {
    const created = store.create(input);
    navigate(`/notes/${created.id}`, { replace: true });
  }

  return (
    <NoteForm
      heading="Notiță nouă"
      cancelTo="/notes"
      onSubmit={handleCreate}
    />
  );
}

function EditNotePage({ store }) {
  const { noteId } = useParams();
  const navigate = useNavigate();
  const note = store.get(noteId);

  if (!note) {
    return <NoteNotFound />;
  }

  function handleUpdate(input) {
    store.update(note.id, input);
    navigate(`/notes/${note.id}`, { replace: true });
  }

  return (
    <NoteForm
      key={note.id}
      heading="Editează notița"
      initialTitle={note.title}
      initialBody={note.body}
      cancelTo={`/notes/${note.id}`}
      onSubmit={handleUpdate}
    />
  );
}

export default function NotesApp({ store }) {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/notes" replace />} />
      <Route path="/notes" element={<NotesListPage store={store} />} />
      <Route path="/notes/new" element={<NewNotePage store={store} />} />
      <Route path="/notes/:noteId" element={<NoteDetailPage store={store} />} />
      <Route
        path="/notes/:noteId/edit"
        element={<EditNotePage store={store} />}
      />
      <Route path="*" element={<PageNotFound />} />
    </Routes>
  );
}