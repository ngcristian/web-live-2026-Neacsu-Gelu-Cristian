import React from "react";

export default function CapacitySummary({
  title,
  usedSeats,
  capacity,
  remainingSeats,
}) {
  return (
    <>
      <h2>{title}</h2>
      <p role="status">
        {usedSeats} din {capacity} locuri ocupate; {remainingSeats} rămase.
      </p>
    </>
  );
}