import { Op, Sequelize } from "sequelize";

const ALLOWED_PARAMS = new Set(["owner", "archived", "search", "sort", "fields"]);
const ALLOWED_FIELDS = new Set(["title", "owner", "archived", "updatedAt"]);

const SORT_MAP = {
  updated_desc: ["updatedAt", "DESC"],
  updated_asc: ["updatedAt", "ASC"],
  title_asc: ["title", "ASC"],
};

export class QueryValidationError extends Error {
  constructor(parameter) {
    super(`Parametru de interogare invalid: ${parameter}`);
    this.name = "QueryValidationError";
    this.code = "invalid_query";
  }
}

const escapeLikeLiteral = (value) => value.replace(/[\\%_]/g, "\\$&");

const assertSingleString = (query, key) => {
  const value = query[key];
  if (typeof value !== "string") {
    throw new QueryValidationError(key);
  }
  return value;
};

export function buildNoteQuery(query = {}) {
  if (query === null || typeof query !== "object" || Array.isArray(query)) {
    throw new QueryValidationError("query");
  }

  for (const key of Object.keys(query)) {
    if (!ALLOWED_PARAMS.has(key)) {
      throw new QueryValidationError(key);
    }
  }

  const conditions = [];

  if (Object.hasOwn(query, "owner")) {
    const owner = assertSingleString(query, "owner").trim();
    if (!owner) {
      throw new QueryValidationError("owner");
    }
    conditions.push({ owner });
  }

  if (Object.hasOwn(query, "archived")) {
    const archivedRaw = assertSingleString(query, "archived");
    if (archivedRaw !== "true" && archivedRaw !== "false") {
      throw new QueryValidationError("archived");
    }
    conditions.push({ archived: archivedRaw === "true" });
  }

  if (Object.hasOwn(query, "search")) {
    const search = assertSingleString(query, "search").trim();
    if (!search) {
      throw new QueryValidationError("search");
    }
    const lowerSearch = search.toLowerCase();
    const hasWildcard = /[\\%_]/.test(lowerSearch);

    if (hasWildcard) {
      const escapedPattern = `%${escapeLikeLiteral(lowerSearch).replace(/'/g, "''")}%`;
      conditions.push(
        Sequelize.and(
          Sequelize.where(
            Sequelize.fn("lower", Sequelize.col("title")),
            Op.like,
            Sequelize.literal(`'${escapedPattern}' ESCAPE '\\'`)
          )
        )
      );
    } else {
      conditions.push(
        Sequelize.where(Sequelize.fn("lower", Sequelize.col("title")), {
          [Op.like]: `%${lowerSearch}%`,
        })
      );
    }
  }

  let sortKey = "updated_desc";
  if (Object.hasOwn(query, "sort")) {
    const sortValue = assertSingleString(query, "sort");
    if (!Object.hasOwn(SORT_MAP, sortValue)) {
      throw new QueryValidationError("sort");
    }
    sortKey = sortValue;
  }

  const order = [SORT_MAP[sortKey], ["id", "ASC"]];
  const options = { order };

  if (conditions.length > 0) {
    options.where = { [Op.and]: conditions };
  }

  if (Object.hasOwn(query, "fields")) {
    const fieldsRaw = assertSingleString(query, "fields");
    const parts = fieldsRaw.split(",").map((part) => part.trim());
    if (parts.length === 0 || parts.some((part) => part.length === 0)) {
      throw new QueryValidationError("fields");
    }

    const seen = new Set();
    for (const field of parts) {
      if (!ALLOWED_FIELDS.has(field) || seen.has(field)) {
        throw new QueryValidationError("fields");
      }
      seen.add(field);
    }

    const attributes = Array.from(seen);
    if (!attributes.includes("id")) {
      attributes.unshift("id");
    }
    options.attributes = attributes;
  }

  return options;
}