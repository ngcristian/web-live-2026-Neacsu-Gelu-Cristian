import { Router } from "express";

const isPlainObject = (value) =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const sendValidationError = (response, message) =>
  response.status(400).json({
    error: { code: "validation_failed", message },
  });

const sendNotFound = (response) =>
  response.status(404).json({
    error: { code: "task_not_found", message: "Sarcina nu a fost găsită" },
  });

export function createTaskRouter({ repository }) {
  const router = Router();

  const requireJson = (request, response, next) => {
    if (!request.is("application/json")) {
      return response.status(415).json({
        error: {
          code: "json_required",
          message: "Content-Type trebuie să fie application/json",
        },
      });
    }
    return next();
  };

  router.get("/", async (_request, response, next) => {
    try {
      const data = await repository.list();
      return response.status(200).json({ data });
    } catch (error) {
      return next(error);
    }
  });

  router.get("/:taskId", async (request, response, next) => {
    try {
      const task = await repository.findById(request.params.taskId);
      if (!task) return sendNotFound(response);
      return response.status(200).json({ data: task });
    } catch (error) {
      return next(error);
    }
  });

  router.post("/", requireJson, async (request, response, next) => {
    const body = request.body;
    if (!isPlainObject(body)) {
      return sendValidationError(response, "Corpul cererii trebuie să fie un obiect JSON");
    }

    const keys = Object.keys(body);
    if (keys.length !== 1 || !Object.hasOwn(body, "title")) {
      return sendValidationError(response, "Sunt permise doar câmpul title");
    }

    if (typeof body.title !== "string") {
      return sendValidationError(response, "Câmpul title trebuie să fie text");
    }

    const title = body.title.trim();
    if (!title) {
      return sendValidationError(response, "Câmpul title nu poate fi gol");
    }

    try {
      const task = await repository.create({ title, completed: false });
      return response
        .status(201)
        .location(`/api/tasks/${task.id}`)
        .json({ data: task });
    } catch (error) {
      return next(error);
    }
  });

  router.patch("/:taskId", requireJson, async (request, response, next) => {
    const body = request.body;
    if (!isPlainObject(body)) {
      return sendValidationError(response, "Corpul cererii trebuie să fie un obiect JSON");
    }

    const allowedKeys = new Set(["title", "completed"]);
    const keys = Object.keys(body);
    if (keys.length === 0 || keys.some((key) => !allowedKeys.has(key))) {
      return sendValidationError(
        response,
        "Sunt permise doar câmpurile title și/sau completed"
      );
    }

    const changes = {};
    if (Object.hasOwn(body, "title")) {
      if (typeof body.title !== "string") {
        return sendValidationError(response, "Câmpul title trebuie să fie text");
      }
      const title = body.title.trim();
      if (!title) {
        return sendValidationError(response, "Câmpul title nu poate fi gol");
      }
      changes.title = title;
    }

    if (Object.hasOwn(body, "completed")) {
      if (typeof body.completed !== "boolean") {
        return sendValidationError(
          response,
          "Câmpul completed trebuie să fie boolean"
        );
      }
      changes.completed = body.completed;
    }

    try {
      const task = await repository.update(request.params.taskId, changes);
      if (!task) return sendNotFound(response);
      return response.status(200).json({ data: task });
    } catch (error) {
      return next(error);
    }
  });

  router.delete("/:taskId", async (request, response, next) => {
    try {
      const removed = await repository.remove(request.params.taskId);
      if (!removed) return sendNotFound(response);
      return response.status(204).end();
    } catch (error) {
      return next(error);
    }
  });

  return router;
}