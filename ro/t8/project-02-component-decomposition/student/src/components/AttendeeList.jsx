import React from "react";
import AttendeeRow from "./AttendeeRow.jsx";

export default function AttendeeList({ registrations, onRemove }) {
  return (
    <section>
      <h2>Participanți</h2>
      {registrations.length === 0 ? (
        <p>Nu există încă înregistrări.</p>
      ) : (
        <table>
          <thead>
            <tr>
              <th>Nume</th>
              <th>Locuri</th>
              <th>Acțiune</th>
            </tr>
          </thead>
          <tbody>
            {registrations.map((registration) => (
              <AttendeeRow
                key={registration.id}
                registration={registration}
                onRemove={onRemove}
              />
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}