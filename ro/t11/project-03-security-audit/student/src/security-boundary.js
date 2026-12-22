const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);
const AVATAR_PLACEHOLDER = "/assets/avatar-placeholder.svg";
const PROFILE_SEARCH_SQL =
  "SELECT id, name, biography, avatar_url AS avatarUrl FROM profiles WHERE name LIKE ? ORDER BY name";
const MAX_SEARCH_LENGTH = 80;

function createHttpError(status, code, message) {
  const error = new Error(message);
  error.status = status;
  error.code = code;
  return error;
}

function parseExactOrigin(value) {
  const trimmed = value.trim();
  if (!trimmed) {
    throw new Error("Originea de încredere nu poate fi goală");
  }

  let parsed;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw new Error("Originea de încredere este invalidă");
  }

  if (
    (parsed.protocol !== "https:" && parsed.protocol !== "http:") ||
    parsed.origin !== trimmed
  ) {
    throw new Error("Originea de încredere trebuie să fie o origine exactă");
  }

  return parsed.origin;
}

function escapeHtmlText(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

function escapeHtmlAttribute(value) {
  return escapeHtmlText(value)
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function resolveSafeAvatarUrl(avatarUrl) {
  if (typeof avatarUrl !== "string") {
    return AVATAR_PLACEHOLDER;
  }

  try {
    const parsed = new URL(avatarUrl.trim());
    if (parsed.protocol === "https:") {
      return parsed.href;
    }
  } catch {
    // Fallback la placeholder-ul local fix.
  }

  return AVATAR_PLACEHOLDER;
}

export function loadSecurityConfig(env = {}) {
  const sessionSecret = env?.APP_SESSION_SECRET;
  if (
    typeof sessionSecret !== "string" ||
    Buffer.byteLength(sessionSecret, "utf8") < 32
  ) {
    throw new Error(
      "APP_SESSION_SECRET este obligatoriu și trebuie să aibă minimum 32 de octeți"
    );
  }

  const rawOrigins = env?.APP_TRUSTED_ORIGINS;
  if (typeof rawOrigins !== "string" || rawOrigins.trim() === "") {
    throw new Error("APP_TRUSTED_ORIGINS este obligatoriu");
  }

  const origins = rawOrigins.split(",").map(parseExactOrigin);
  if (origins.length === 0) {
    throw new Error("APP_TRUSTED_ORIGINS trebuie să conțină cel puțin o origine");
  }

  return Object.freeze({
    sessionSecret,
    trustedOrigins: new Set(origins),
  });
}

export function corsForTrustedOrigin({ trustedOrigins }) {
  const allowedOrigins =
    trustedOrigins instanceof Set ? trustedOrigins : new Set(trustedOrigins);

  return function enforceCors(request, response, next) {
    const origin = request.get("origin");
    if (!origin) {
      return next();
    }

    if (!allowedOrigins.has(origin)) {
      return response.status(403).json({
        error: {
          code: "origin_forbidden",
          message: "Originea cererii nu este permisă",
        },
      });
    }

    response.set("Access-Control-Allow-Origin", origin);
    response.set("Access-Control-Allow-Credentials", "true");
    response.vary("Origin");

    if (request.method === "OPTIONS") {
      response.set(
        "Access-Control-Allow-Methods",
        "GET, HEAD, POST, PATCH, PUT, DELETE, OPTIONS"
      );
      response.set(
        "Access-Control-Allow-Headers",
        "Content-Type, Authorization, X-CSRF-Token"
      );
      return response.status(204).end();
    }

    return next();
  };
}

export function requireCsrf({ compareTokens }) {
  return function enforceCsrf(request, response, next) {
    if (
      SAFE_METHODS.has(request.method) ||
      request.authMethod !== "cookie"
    ) {
      return next();
    }

    const expected = request.sessionCsrfToken;
    const supplied = request.get("x-csrf-token");
    const valid =
      typeof expected === "string" &&
      compareTokens(expected, typeof supplied === "string" ? supplied : "");

    if (!valid) {
      return response.status(403).json({
        error: {
          code: "csrf_failed",
          message: "Verificarea CSRF a eșuat",
        },
      });
    }

    return next();
  };
}

export function buildProfileSearch(term) {
  if (typeof term !== "string") {
    throw createHttpError(
      400,
      "invalid_search_term",
      "Termenul de căutare este obligatoriu"
    );
  }

  const normalized = term.trim();
  if (normalized.length === 0 || normalized.length > MAX_SEARCH_LENGTH) {
    throw createHttpError(
      400,
      "invalid_search_term",
      "Termenul de căutare trebuie să aibă între 1 și 80 de caractere"
    );
  }

  return {
    sql: PROFILE_SEARCH_SQL,
    parameters: [`%${normalized}%`],
  };
}

export function renderProfileCard(profile) {
  const safeName = escapeHtmlText(profile?.name);
  const safeBiography = escapeHtmlText(profile?.biography);
  const safeAvatarUrl = escapeHtmlAttribute(
    resolveSafeAvatarUrl(profile?.avatarUrl)
  );

  return [
    "<article class=\"profile-card\">",
    `  <img src="${safeAvatarUrl}" alt="${escapeHtmlAttribute(profile?.name)}" />`,
    `  <h1>${safeName}</h1>`,
    `  <p>${safeBiography}</p>`,
    "</article>",
  ].join("\n");
}