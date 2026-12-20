import { Router } from "express";
import {
  InvalidQueryError,
  JsonRequiredError,
  RegistrationBodyError,
} from "./errors.js";

const ALLOWED_QUERY_PARAMS = new Set(["ticketType", "limit", "offset"]);
const ALLOWED_TICKET_TYPES = new Set(["standard", "student", "speaker"]);
const DECIMAL_INTEGER = /^(?:0|[1-9]\d*)$/;

const isPlainObject = (value) =>
  typeof value === "object" && value !== null && !Array.isArray(value);

function parseListQuery(query) {
  for (const key of Object.keys(query)) {
    if (!ALLOWED_QUERY_PARAMS.has(key)) {
      throw new InvalidQueryError();
    }
  }

  let ticketType;
  if (Object.hasOwn(query, "ticketType")) {
    const raw = query.ticketType;
    if (typeof raw !== "string" || !ALLOWED_TICKET_TYPES.has(raw)) {
      throw new InvalidQueryError();
    }
    ticketType = raw;
  }

  let limit = 20;
  if (Object.hasOwn(query, "limit")) {
    const raw = query.limit;
    if (typeof raw !== "string" || !DECIMAL_INTEGER.test(raw)) {
      throw new InvalidQueryError();
    }
    const parsed = Number.parseInt(raw, 10);
    if (parsed < 1 || parsed > 50) {
      throw new InvalidQueryError();
    }
    limit = parsed;
  }

  let offset = 0;
  if (Object.hasOwn(query, "offset")) {
    const raw = query.offset;
    if (typeof raw !== "string" || !DECIMAL_INTEGER.test(raw)) {
      throw new InvalidQueryError();
    }
    offset = Number.parseInt(raw, 10);
  }

  return { ticketType, limit, offset };
}

function parseRegistrationBody(request) {
  if (!request.is("application/json")) {
    throw new JsonRequiredError();
  }

  const body = request.body;
  if (
    !isPlainObject(body) ||
    Object.keys(body).length !== 1 ||
    !Object.hasOwn(body, "ticketType") ||
    typeof body.ticketType !== "string" ||
    !ALLOWED_TICKET_TYPES.has(body.ticketType)
  ) {
    throw new RegistrationBodyError();
  }

  return body.ticketType;
}

export function createRegistrationRouter({ service }) {
  const router = Router({ mergeParams: true });

  router.get("/", async (request, response) => {
    const { ticketType, limit, offset } = parseListQuery(request.query);
    const { data, count } = await service.list({
      sessionId: request.params.sessionId,
      ticketType,
      limit,
      offset,
    });

    return response.status(200).json({
      data,
      page: { limit, offset, count },
    });
  });

  router.put("/:attendeeId", async (request, response) => {
    const ticketType = parseRegistrationBody(request);
    const { sessionId, attendeeId } = request.params;
    const { outcome, registration } = await service.put({
      sessionId,
      attendeeId,
      ticketType,
    });

    if (outcome === "created") {
      return response
        .status(201)
        .location(`/api/sessions/${sessionId}/registrations/${attendeeId}`)
        .json({ data: registration });
    }

    return response.status(200).json({ data: registration });
  });

  router.delete("/:attendeeId", async (request, response) => {
    const { sessionId, attendeeId } = request.params;
    await service.remove({ sessionId, attendeeId });
    return response.status(204).end();
  });

  return router;
}