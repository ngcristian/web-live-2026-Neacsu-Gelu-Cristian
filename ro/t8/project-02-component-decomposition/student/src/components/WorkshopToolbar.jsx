import React from "react";

export default function WorkshopToolbar({
  filter,
  onFilterChange,
  workshops,
  selectedId,
  onSelectWorkshop,
}) {
  return (
    <section aria-label="Selectarea atelierului">
      <label htmlFor="workshop-filter">Filtrează atelierele</label>
      <input
        id="workshop-filter"
        value={filter}
        onChange={(event) => onFilterChange(event.target.value)}
      />
      <label htmlFor="workshop">Atelier</label>
      <select
        id="workshop"
        value={selectedId}
        onChange={(event) => onSelectWorkshop(event.target.value)}
      >
        {workshops.map((workshop) => (
          <option key={workshop.id} value={workshop.id}>
            {workshop.title}
          </option>
        ))}
      </select>
    </section>
  );
}