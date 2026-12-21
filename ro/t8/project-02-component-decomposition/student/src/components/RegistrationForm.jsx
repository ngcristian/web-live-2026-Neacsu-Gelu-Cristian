import React, { useState } from "react";

export default function RegistrationForm({ remainingSeats, onRegister }) {
  const [name, setName] = useState("");
  const [seats, setSeats] = useState("1");
  const [error, setError] = useState("");

  function handleSubmit(event) {
    event.preventDefault();
    const normalized = name.trim();
    const count = Number(seats);

    if (!normalized || !Number.isInteger(count) || count < 1) {
      setError("Introduceți un nume și un număr valid de locuri.");
      return;
    }

    if (count > remainingSeats) {
      setError("Nu au rămas suficiente locuri.");
      return;
    }

    onRegister({ name: normalized, seats: count });
    setName("");
    setSeats("1");
    setError("");
  }

  return (
    <form onSubmit={handleSubmit}>
      <h2>Adaugă înregistrarea</h2>
      <label htmlFor="attendee-name">Numele participantului</label>
      <input
        id="attendee-name"
        value={name}
        onChange={(event) => setName(event.target.value)}
      />
      <label htmlFor="seat-count">Locuri</label>
      <input
        id="seat-count"
        type="number"
        min="1"
        value={seats}
        onChange={(event) => setSeats(event.target.value)}
      />
      <button type="submit">Înregistrează participantul</button>
      {error && <p role="alert">{error}</p>}
    </form>
  );
}