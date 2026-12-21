import React, { useEffect, useId, useRef, useState } from "react";

const INITIAL_REQUEST_STATE = {
  status: "idle",
  results: [],
  error: null,
};

export default function SearchPanel({
  search,
  debounceMs = 300,
  minimumLength = 2,
  onUnexpectedError = () => {},
}) {
  const [query, setQuery] = useState("");
  const [requestState, setRequestState] = useState(INITIAL_REQUEST_STATE);
  const latestRequest = useRef(0);
  const inputId = useId();

  const trimmedQuery = query.trim();

  useEffect(() => {
    const requestId = ++latestRequest.current;

    if (trimmedQuery.length < minimumLength) {
      setRequestState(INITIAL_REQUEST_STATE);
      return undefined;
    }

    const controller = new AbortController();
    let active = true;

    const timerId = setTimeout(async () => {
      if (!active || requestId !== latestRequest.current) {
        return;
      }

      setRequestState({ status: "loading", results: [], error: null });

      try {
        const nextResults = await search(trimmedQuery, {
          signal: controller.signal,
        });

        if (
          !active ||
          controller.signal.aborted ||
          requestId !== latestRequest.current
        ) {
          return;
        }

        setRequestState({
          status: "ready",
          results: Array.isArray(nextResults) ? nextResults : [],
          error: null,
        });
      } catch (error) {
        if (
          !active ||
          controller.signal.aborted ||
          requestId !== latestRequest.current ||
          error?.name === "AbortError"
        ) {
          return;
        }

        onUnexpectedError(error);
        setRequestState({
          status: "error",
          results: [],
          error: "Căutarea nu este disponibilă.",
        });
      }
    }, debounceMs);

    return () => {
      active = false;
      clearTimeout(timerId);
      controller.abort();
    };
  }, [trimmedQuery, minimumLength, debounceMs, search, onUnexpectedError]);

  const visibleResults = requestState.results;

  return (
    <section>
      <h1>Căutare în curs</h1>
      <label htmlFor={inputId}>Caută subiecte</label>
      <input
        id={inputId}
        value={query}
        onChange={(event) => setQuery(event.target.value)}
      />

      {requestState.status === "idle" && (
        <p role="status">Introduceți cel puțin {minimumLength} caractere.</p>
      )}
      {requestState.status === "loading" && <p role="status">Se caută...</p>}
      {requestState.status === "error" && (
        <p role="alert">{requestState.error}</p>
      )}
      {requestState.status === "ready" && visibleResults.length === 0 && (
        <p role="status">Niciun rezultat.</p>
      )}
      {requestState.status === "ready" && visibleResults.length > 0 && (
        <>
          <p role="status">{visibleResults.length} rezultate.</p>
          <ul>
            {visibleResults.map((result) => (
              <li key={result.id}>{result.title}</li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}