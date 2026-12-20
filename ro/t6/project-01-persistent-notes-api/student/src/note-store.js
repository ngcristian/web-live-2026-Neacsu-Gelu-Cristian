import { DataTypes, Sequelize } from "sequelize";

const toPlainNote = (record) => {
  if (!record) return null;
  const plain = record.get({ plain: true });
  return {
    id: plain.id,
    title: plain.title,
    body: plain.body,
    archived: Boolean(plain.archived),
    createdAt: plain.createdAt,
    updatedAt: plain.updatedAt,
  };
};

const parseNoteId = (id) => {
  if (typeof id === "number") {
    return Number.isInteger(id) && id > 0 ? id : null;
  }
  if (typeof id === "string" && /^\d+$/.test(id.trim())) {
    const parsed = Number.parseInt(id.trim(), 10);
    return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : null;
  }
  return null;
};

const normalizeTitle = (value) => {
  if (typeof value !== "string") return value;
  return value.trim();
};

export function createUnavailableStore() {
  const unavailable = async () => {
    throw new Error("depozitul de notițe nu este implementat");
  };
  return {
    initialize: unavailable,
    list: unavailable,
    findById: unavailable,
    create: unavailable,
    update: unavailable,
    remove: unavailable,
    close: async () => {},
  };
}

export function createNoteStore({ storage, logging = false }) {
  const sequelize = new Sequelize({
    dialect: "sqlite",
    storage,
    logging,
  });

  const Note = sequelize.define(
    "Note",
    {
      id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      title: {
        type: DataTypes.STRING,
        allowNull: false,
        validate: {
          notEmpty: { msg: "title nu poate fi gol" },
        },
      },
      body: {
        type: DataTypes.TEXT,
        allowNull: false,
        defaultValue: "",
      },
      archived: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: false,
      },
    },
    {
      tableName: "notes",
      timestamps: true,
    }
  );

  let initialized = false;

  const ensureInitialized = async () => {
    if (!initialized) {
      await sequelize.sync();
      initialized = true;
    }
  };

  return {
    Note,
    sequelize,
    async initialize({ reset = false, seed = [] } = {}) {
      if (reset) {
        await sequelize.sync({ force: true });
        if (Array.isArray(seed) && seed.length > 0) {
          const normalizedSeed = seed.map((item) => ({
            title: normalizeTitle(item.title),
            body: item.body ?? "",
            archived: Boolean(item.archived ?? false),
          }));
          await Note.bulkCreate(normalizedSeed, { validate: true });
        }
        initialized = true;
        return;
      }

      await sequelize.sync();
      const count = await Note.count();
      if (count === 0 && Array.isArray(seed) && seed.length > 0) {
        const normalizedSeed = seed.map((item) => ({
          title: normalizeTitle(item.title),
          body: item.body ?? "",
          archived: Boolean(item.archived ?? false),
        }));
        await Note.bulkCreate(normalizedSeed, { validate: true });
      }
      initialized = true;
    },

    async list() {
      await ensureInitialized();
      const rows = await Note.findAll({
        order: [["id", "ASC"]],
      });
      return rows.map(toPlainNote);
    },

    async findById(id) {
      await ensureInitialized();
      const noteId = parseNoteId(id);
      if (!noteId) return null;
      const record = await Note.findByPk(noteId);
      return toPlainNote(record);
    },

    async create({ title, body = "", archived = false }) {
      await ensureInitialized();
      const record = await Note.create({
        title: normalizeTitle(title),
        body,
        archived,
      });
      return toPlainNote(record);
    },

    async update(id, changes) {
      await ensureInitialized();
      const noteId = parseNoteId(id);
      if (!noteId) return null;

      const record = await Note.findByPk(noteId);
      if (!record) return null;

      const nextValues = {};
      if (Object.hasOwn(changes, "title")) {
        nextValues.title = normalizeTitle(changes.title);
      }
      if (Object.hasOwn(changes, "body")) {
        nextValues.body = changes.body;
      }
      if (Object.hasOwn(changes, "archived")) {
        nextValues.archived = changes.archived;
      }

      await record.update(nextValues);
      return toPlainNote(record);
    },

    async remove(id) {
      await ensureInitialized();
      const noteId = parseNoteId(id);
      if (!noteId) return false;
      const deletedCount = await Note.destroy({ where: { id: noteId } });
      return deletedCount > 0;
    },

    async close() {
      await sequelize.close();
      initialized = false;
    },
  };
}