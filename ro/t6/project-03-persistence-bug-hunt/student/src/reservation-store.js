import { UniqueConstraintError, ValidationError } from "sequelize";
import { PersistenceConflictError, PersistenceValidationError } from "./errors.js";

const isPlainObject = (value) =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const normalizeInput = (input) => {
  if (!isPlainObject(input)) {
    throw new PersistenceValidationError();
  }

  const normalized = {};
  if (Object.hasOwn(input, "code")) {
    normalized.code = typeof input.code === "string" ? input.code.trim() : input.code;
  }
  if (Object.hasOwn(input, "guestName")) {
    normalized.guestName =
      typeof input.guestName === "string" ? input.guestName.trim() : input.guestName;
  }
  if (Object.hasOwn(input, "seats")) {
    normalized.seats =
      typeof input.seats === "number" && Number.isInteger(input.seats)
        ? input.seats
        : input.seats;
  }
  return normalized;
};

export async function createReservation(Reservation, input) {
  const payload = normalizeInput(input);

  try {
    const record = await Reservation.create(payload);
    const plain = record.get({ plain: true });
    return {
      id: plain.id,
      code: plain.code,
      guestName: plain.guestName,
      seats: plain.seats,
      createdAt: plain.createdAt,
      updatedAt: plain.updatedAt,
    };
  } catch (error) {
    if (error instanceof UniqueConstraintError) {
      throw new PersistenceConflictError();
    }
    if (error instanceof ValidationError || error instanceof PersistenceValidationError) {
      throw new PersistenceValidationError();
    }
    throw error;
  }
}