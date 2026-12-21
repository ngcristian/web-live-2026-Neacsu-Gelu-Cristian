import React from "react";

export default function AttendeeRow({ registration, onRemove }) {
  return (
    <tr>
      <th scope="row">{registration.name}</th>
      <td>{registration.seats}</td>
      <td>
        <button
          type="button"
          onClick={() => onRemove(registration.id)}
          aria-label={`Elimină ${registration.name}`}
        >
          Elimină
        </button>
      </td>
    </tr>
  );
}