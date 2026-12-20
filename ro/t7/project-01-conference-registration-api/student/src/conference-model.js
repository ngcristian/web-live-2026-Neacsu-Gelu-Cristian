import { DataTypes, UniqueConstraintError } from "sequelize";
import {
  ConferenceEntityNotFoundError,
  RegistrationExistsError,
} from "./errors.js";

const ALLOWED_TICKET_TYPES = ["standard", "student", "speaker"];

export function defineConferenceModel(sequelize) {
  const Conference = sequelize.define(
    "Conference",
    {
      id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      slug: {
        type: DataTypes.STRING,
        allowNull: false,
        unique: true,
      },
    },
    {
      tableName: "conferences",
      timestamps: true,
    }
  );

  const Session = sequelize.define(
    "Session",
    {
      id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      conferenceId: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      title: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      startsAt: {
        type: DataTypes.DATE,
        allowNull: false,
      },
    },
    {
      tableName: "sessions",
      timestamps: true,
    }
  );

  const Attendee = sequelize.define(
    "Attendee",
    {
      id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      email: {
        type: DataTypes.STRING,
        allowNull: false,
        unique: true,
      },
    },
    {
      tableName: "attendees",
      timestamps: true,
    }
  );

  const Registration = sequelize.define(
    "Registration",
    {
      id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      sessionId: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      attendeeId: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      ticketType: {
        type: DataTypes.STRING,
        allowNull: false,
        validate: {
          isIn: {
            args: [ALLOWED_TICKET_TYPES],
            msg: "ticketType trebuie să fie standard, student sau speaker",
          },
        },
      },
      registeredAt: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: DataTypes.NOW,
      },
    },
    {
      tableName: "registrations",
      timestamps: true,
      indexes: [
        {
          unique: true,
          fields: ["sessionId", "attendeeId"],
        },
      ],
    }
  );

  Conference.hasMany(Session, {
    foreignKey: { name: "conferenceId", allowNull: false },
    as: "sessions",
    onDelete: "CASCADE",
  });
  Session.belongsTo(Conference, {
    foreignKey: { name: "conferenceId", allowNull: false },
    as: "conference",
    onDelete: "CASCADE",
  });

  Session.belongsToMany(Attendee, {
    through: Registration,
    foreignKey: "sessionId",
    otherKey: "attendeeId",
    as: "attendees",
  });
  Attendee.belongsToMany(Session, {
    through: Registration,
    foreignKey: "attendeeId",
    otherKey: "sessionId",
    as: "sessions",
  });

  Session.hasMany(Registration, {
    foreignKey: { name: "sessionId", allowNull: false },
    as: "registrations",
    onDelete: "CASCADE",
  });
  Registration.belongsTo(Session, {
    foreignKey: { name: "sessionId", allowNull: false },
    as: "session",
    onDelete: "CASCADE",
  });

  Attendee.hasMany(Registration, {
    foreignKey: { name: "attendeeId", allowNull: false },
    as: "registrations",
    onDelete: "CASCADE",
  });
  Registration.belongsTo(Attendee, {
    foreignKey: { name: "attendeeId", allowNull: false },
    as: "attendee",
    onDelete: "CASCADE",
  });

  return { Conference, Session, Attendee, Registration };
}

export async function listSessionsWithRegistrations(models, { conferenceId }) {
  const { Session, Attendee } = models;
  return Session.findAll({
    where: { conferenceId: Number(conferenceId) },
    attributes: ["id", "conferenceId", "title", "startsAt"],
    include: [
      {
        model: Attendee,
        as: "attendees",
        attributes: ["id", "email"],
        through: {
          attributes: ["ticketType", "registeredAt"],
        },
      },
    ],
    order: [
      ["startsAt", "ASC"],
      ["id", "ASC"],
      [{ model: Attendee, as: "attendees" }, "id", "ASC"],
    ],
  });
}

export async function registerAttendee(
  models,
  { sessionId, attendeeId, ticketType }
) {
  const { Session, Attendee, Registration } = models;

  const session = await Session.findByPk(sessionId);
  if (!session) {
    throw new ConferenceEntityNotFoundError("session");
  }

  const attendee = await Attendee.findByPk(attendeeId);
  if (!attendee) {
    throw new ConferenceEntityNotFoundError("attendee");
  }

  try {
    const registration = await Registration.create({
      sessionId: session.id,
      attendeeId: attendee.id,
      ticketType,
    });
    return registration.get({ plain: true });
  } catch (error) {
    if (error instanceof UniqueConstraintError) {
      throw new RegistrationExistsError();
    }
    throw error;
  }
}