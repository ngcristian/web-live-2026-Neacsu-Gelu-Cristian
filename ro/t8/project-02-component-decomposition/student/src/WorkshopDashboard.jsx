import React, { useState } from "react";
import WorkshopToolbar from "./components/WorkshopToolbar.jsx";
import CapacitySummary from "./components/CapacitySummary.jsx";
import RegistrationForm from "./components/RegistrationForm.jsx";
import AttendeeList from "./components/AttendeeList.jsx";

export default function WorkshopDashboard({
  initialWorkshops,
  createRegistrationId,
}) {
  const [workshops, setWorkshops] = useState(() =>
    structuredClone(initialWorkshops)
  );
  const [selectedId, setSelectedId] = useState(initialWorkshops[0].id);
  const [filter, setFilter] = useState("");

  const filtered = workshops.filter((workshop) =>
    workshop.title.toLowerCase().includes(filter.toLowerCase())
  );
  const selected = workshops.find((workshop) => workshop.id === selectedId);
  const usedSeats = selected.registrations.reduce(
    (sum, registration) => sum + registration.seats,
    0
  );
  const remainingSeats = selected.capacity - usedSeats;

  function handleFilterChange(value) {
    setFilter(value);
    const matches = workshops.filter((workshop) =>
      workshop.title.toLowerCase().includes(value.toLowerCase())
    );
    if (matches.length && !matches.some((workshop) => workshop.id === selectedId)) {
      setSelectedId(matches[0].id);
    }
  }

  function handleRegister({ name, seats }) {
    const registration = {
      id: createRegistrationId(),
      name,
      seats,
    };
    setWorkshops((current) =>
      current.map((workshop) =>
        workshop.id === selectedId
          ? {
              ...workshop,
              registrations: [...workshop.registrations, registration],
            }
          : workshop
      )
    );
  }

  function handleRemove(id) {
    setWorkshops((current) =>
      current.map((workshop) =>
        workshop.id === selectedId
          ? {
              ...workshop,
              registrations: workshop.registrations.filter(
                (registration) => registration.id !== id
              ),
            }
          : workshop
      )
    );
  }

  return (
    <main>
      <h1>Panoul atelierelor</h1>
      <WorkshopToolbar
        filter={filter}
        onFilterChange={handleFilterChange}
        workshops={filtered}
        selectedId={selectedId}
        onSelectWorkshop={setSelectedId}
      />
      {filtered.length === 0 ? (
        <p role="status">Niciun atelier nu corespunde.</p>
      ) : (
        <>
          <CapacitySummary
            title={selected.title}
            usedSeats={usedSeats}
            capacity={selected.capacity}
            remainingSeats={remainingSeats}
          />
          <RegistrationForm
            remainingSeats={remainingSeats}
            onRegister={handleRegister}
          />
          <AttendeeList
            registrations={selected.registrations}
            onRemove={handleRemove}
          />
        </>
      )}
    </main>
  );
}