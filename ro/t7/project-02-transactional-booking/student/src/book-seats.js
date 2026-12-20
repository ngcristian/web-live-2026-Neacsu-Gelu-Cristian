import { UniqueConstraintError } from "sequelize";
import {
  BookingExistsError,
  BookingValidationError,
  EventNotFoundError,
  SoldOutError,
} from "./errors.js";

export async function bookSeats(
  { sequelize, Event, Booking, BookingAudit },
  { eventId, attendeeId, seats, afterBookingCreated = async () => {} } = {},
) {
  if (!Number.isInteger(seats) || seats <= 0) {
    throw new BookingValidationError();
  }

  try {
    return await sequelize.transaction(async (transaction) => {
      const event = await Event.findByPk(eventId, { transaction });
      if (!event) {
        throw new EventNotFoundError();
      }

      if (event.availableSeats < seats) {
        throw new SoldOutError();
      }

      const existingBooking = await Booking.findOne({
        where: { eventId, attendeeId },
        transaction,
      });
      if (existingBooking) {
        throw new BookingExistsError();
      }

      event.availableSeats -= seats;
      await event.save({ transaction });

      const booking = await Booking.create(
        { eventId, attendeeId, seats },
        { transaction },
      );

      await afterBookingCreated({ booking, transaction });

      await BookingAudit.create(
        {
          bookingId: booking.id,
          eventId,
          attendeeId,
          seats,
          action: "created",
        },
        { transaction },
      );

      return {
        booking: booking.get({ plain: true }),
        event: event.get({ plain: true }),
      };
    });
  } catch (error) {
    if (error instanceof UniqueConstraintError) {
      throw new BookingExistsError();
    }
    throw error;
  }
}