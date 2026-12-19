const ALLOWED_SEVERITIES = new Set(["low", "medium", "high"]);

const isPlainObject = (value) =>
  typeof value === "object" && value !== null && !Array.isArray(value);

export function createReportPipeline({
  clock,
  createRequestId,
  logger,
}) {
  const requestContext = (request, response, next) => {
    let requestId;
    let startTime;

    try {
      const incomingId = request.get("x-request-id");
      requestId =
        typeof incomingId === "string" && incomingId.trim().length > 0
          ? incomingId.trim()
          : createRequestId();

      startTime = clock.now();
    } catch (error) {
      return next(error);
    }

    request.requestId = requestId;
    response.setHeader("X-Request-Id", requestId);

    let durationMs = 0;
    let durationCaptured = false;
    let settled = false;

    const captureDuration = () => {
      if (durationCaptured) return durationMs;
      const now = clock.now();
      durationMs = Math.max(0, now - startTime);
      durationCaptured = true;
      return durationMs;
    };

    const originalWriteHead = response.writeHead.bind(response);
    response.writeHead = function patchedWriteHead(statusCode, ...args) {
      if (!response.headersSent) {
        const elapsed = captureDuration();
        response.setHeader("X-Response-Time-Ms", String(elapsed));
      }
      return originalWriteHead(statusCode, ...args);
    };

    const cleanup = () => {
      response.removeListener("finish", onFinish);
      response.removeListener("close", onClose);
    };

    const finalize = (outcome) => {
      if (settled) return;
      settled = true;
      cleanup();

      const elapsed = captureDuration();
      logger.info({
        requestId,
        method: request.method,
        path: request.originalUrl?.split("?")[0] ?? request.path,
        status: response.statusCode,
        durationMs: elapsed,
        outcome,
      });
    };

    const onFinish = () => finalize("completed");
    const onClose = () => finalize("aborted");

    response.on("finish", onFinish);
    response.on("close", onClose);

    return next();
  };

  const requireJson = (request, response, next) => {
    if (!request.is("application/json")) {
      return response.status(415).json({
        error: {
          code: "json_required",
          message: "Content-Type trebuie să fie application/json",
          requestId: request.requestId,
        },
      });
    }
    return next();
  };

  const validateReportBody = (request, response, next) => {
    const body = request.body;

    if (!isPlainObject(body)) {
      return response.status(400).json({
        error: {
          code: "validation_failed",
          message: "Body-ul cererii trebuie să fie un obiect JSON",
          requestId: request.requestId,
        },
      });
    }

    const keys = Object.keys(body);
    const hasExactKeys =
      keys.length === 2 &&
      Object.hasOwn(body, "summary") &&
      Object.hasOwn(body, "severity");

    if (!hasExactKeys) {
      return response.status(400).json({
        error: {
          code: "validation_failed",
          message: "Body-ul trebuie să conțină exact câmpurile summary și severity",
          requestId: request.requestId,
        },
      });
    }

    if (typeof body.summary !== "string" || body.summary.trim().length === 0) {
      return response.status(400).json({
        error: {
          code: "validation_failed",
          message: "Câmpul summary trebuie să fie un text nevid",
          requestId: request.requestId,
        },
      });
    }

    if (
      typeof body.severity !== "string" ||
      !ALLOWED_SEVERITIES.has(body.severity)
    ) {
      return response.status(400).json({
        error: {
          code: "validation_failed",
          message: "Câmpul severity trebuie să fie low, medium sau high",
          requestId: request.requestId,
        },
      });
    }

    request.body = Object.freeze({
      summary: body.summary.trim(),
      severity: body.severity,
    });

    return next();
  };

  return [requestContext, requireJson, validateReportBody];
}