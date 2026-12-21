import express from "express";
import { extname, resolve } from "node:path";

function isSpaNavigation(request) {
  if (request.method !== "GET" && request.method !== "HEAD") {
    return false;
  }

  if (request.path === "/api" || request.path.startsWith("/api/")) {
    return false;
  }

  if (extname(request.path) !== "") {
    return false;
  }

  return request.accepts("html") === "html";
}

export function createProductionApp({
  clientDirectory,
  apiRouter,
  requestLog = [],
}) {
  const app = express();
  const rootDirectory = resolve(clientDirectory);
  const indexFile = resolve(rootDirectory, "index.html");

  app.use((request, _response, next) => {
    requestLog.push(`request:${request.method} ${request.path}`);
    next();
  });

  app.get("/health", (_request, response) => {
    response.json({ data: { status: "ok" } });
  });

  app.use(
    "/api",
    (_request, _response, next) => {
      requestLog.push("api-boundary");
      next();
    },
    apiRouter
  );

  app.use((_request, _response, next) => {
    requestLog.push("static");
    next();
  });

  app.use(
    express.static(rootDirectory, {
      index: false,
      maxAge: "1y",
      immutable: true,
    })
  );

  app.use((request, response, next) => {
    if (!isSpaNavigation(request)) {
      return next();
    }

    requestLog.push("spa-fallback");
    return response.sendFile(indexFile, (error) => {
      if (error) {
        next(error);
      }
    });
  });

  app.use((_request, response) => {
    requestLog.push("final-404");
    response.status(404).json({
      error: {
        code: "not_found",
        message: "Resursa nu a fost găsită",
      },
    });
  });

  app.use((_error, _request, response, next) => {
    if (response.headersSent) {
      return next(_error);
    }

    requestLog.push("error-500");
    return response.status(500).json({
      error: {
        code: "delivery_failed",
        message: "Livrarea clientului a eșuat",
      },
    });
  });

  return app;
}