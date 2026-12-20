import { DataTypes } from "sequelize";

const CODE_PATTERN = /^[A-Z0-9-]{4,16}$/;

export function defineReservation(sequelize) {
  return sequelize.define(
    "Reservation",
    {
      id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      code: {
        type: DataTypes.STRING,
        allowNull: false,
        unique: true,
        set(value) {
          if (typeof value === "string") {
            this.setDataValue("code", value.trim());
          } else {
            this.setDataValue("code", value);
          }
        },
        validate: {
          notNull: { msg: "Codul este obligatoriu" },
          notEmpty: { msg: "Codul este obligatoriu" },
          isValidCode(value) {
            if (typeof value !== "string" || !CODE_PATTERN.test(value)) {
              throw new Error("Codul trebuie să conțină 4-16 caractere A-Z, 0-9 sau -");
            }
          },
        },
      },
      guestName: {
        type: DataTypes.STRING,
        allowNull: false,
        set(value) {
          if (typeof value === "string") {
            this.setDataValue("guestName", value.trim());
          } else {
            this.setDataValue("guestName", value);
          }
        },
        validate: {
          notNull: { msg: "Numele oaspetelui este obligatoriu" },
          notEmpty: { msg: "Numele oaspetelui nu poate fi gol" },
        },
      },
      seats: {
        type: DataTypes.INTEGER,
        allowNull: false,
        validate: {
          notNull: { msg: "Numărul locurilor este obligatoriu" },
          isInt: { msg: "Numărul locurilor trebuie să fie întreg" },
          min: { args: [1], msg: "Numărul locurilor trebuie să fie cel puțin 1" },
          max: { args: [8], msg: "Numărul locurilor poate fi cel mult 8" },
        },
      },
    },
    {
      tableName: "reservations",
      timestamps: true,
    }
  );
}