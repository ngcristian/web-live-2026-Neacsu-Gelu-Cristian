import React, { useEffect, useState } from "react";

const STORAGE_KEY = "reading-queue";

const FILTER_OPTIONS = [
  { name: "all", label: "Toate" },
  { name: "remaining", label: "Rămase" },
  { name: "read", label: "Citite" },
];

function isValidStoredItem(item) {
  return (
    item !== null &&
    typeof item === "object" &&
    !Array.isArray(item) &&
    typeof item.id === "string" &&
    item.id.trim().length > 0 &&
    typeof item.title === "string" &&
    item.title.trim().length > 0 &&
    typeof item.read === "boolean"
  );
}

function loadInitialItems(storage, initialItems) {
  const fallback = Array.isArray(initialItems)
    ? initialItems.map((item) => ({ ...item }))
    : [];

  try {
    const raw = storage?.getItem(STORAGE_KEY);
    if (typeof raw !== "string") {
      return fallback;
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || !parsed.every(isValidStoredItem)) {
      return fallback;
    }
    return parsed.map((item) => ({
      id: item.id,
      title: item.title,
      read: item.read,
    }));
  } catch {
    return fallback;
  }
}

function QueueForm({ onAdd }) {
  const [title, setTitle] = useState("");

  function handleSubmit(event) {
    event.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) {
      return;
    }
    onAdd(trimmed);
    setTitle("");
  }

  return (
    <form onSubmit={handleSubmit}>
      <div className="row">
        <label>
          Titlul cărții{" "}
          <input
            name="title"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
          />
        </label>
        <button type="submit">Adaugă cartea</button>
      </div>
    </form>
  );
}

function QueueFilter({ filter, counts, onSelectFilter }) {
  return (
    <div className="filters" aria-label="Filtre de lectură">
      {FILTER_OPTIONS.map(({ name, label }) => (
        <button
          key={name}
          type="button"
          aria-pressed={filter === name}
          onClick={() => onSelectFilter(name)}
        >
          {label} ({counts[name]})
        </button>
      ))}
    </div>
  );
}

function QueueItem({ item, onToggle, onRemove }) {
  return (
    <li>
      <label className={item.read ? "read" : undefined}>
        <input
          type="checkbox"
          checked={item.read}
          onChange={() => onToggle(item.id)}
        />
        {item.title}
      </label>
      <button type="button" onClick={() => onRemove(item.id)}>
        Elimină {item.title}
      </button>
    </li>
  );
}

function QueueList({ items, onToggle, onRemove }) {
  if (items.length === 0) {
    return <p role="status">Nu există cărți în această vedere.</p>;
  }

  return (
    <ul>
      {items.map((item) => (
        <QueueItem
          key={item.id}
          item={item}
          onToggle={onToggle}
          onRemove={onRemove}
        />
      ))}
    </ul>
  );
}

export default function ReadingQueue({ storage, initialItems = [], createItemId }) {
  const [items, setItems] = useState(() => loadInitialItems(storage, initialItems));
  const [filter, setFilter] = useState("all");

  useEffect(() => {
    storage?.setItem(STORAGE_KEY, JSON.stringify(items));
  }, [items, storage]);

  const counts = {
    all: items.length,
    remaining: items.filter((item) => !item.read).length,
    read: items.filter((item) => item.read).length,
  };

  const visibleItems = items.filter((item) => {
    if (filter === "read") return item.read;
    if (filter === "remaining") return !item.read;
    return true;
  });

  function handleAdd(title) {
    setItems((current) => [
      ...current,
      { id: createItemId(), title, read: false },
    ]);
  }

  function handleToggle(id) {
    setItems((current) =>
      current.map((item) =>
        item.id === id ? { ...item, read: !item.read } : item
      )
    );
  }

  function handleRemove(id) {
    setItems((current) => current.filter((item) => item.id !== id));
  }

  return (
    <main>
      <h1>Coada de lectură</h1>
      <QueueForm onAdd={handleAdd} />
      <QueueFilter
        filter={filter}
        counts={counts}
        onSelectFilter={setFilter}
      />
      <QueueList
        items={visibleItems}
        onToggle={handleToggle}
        onRemove={handleRemove}
      />
    </main>
  );
}