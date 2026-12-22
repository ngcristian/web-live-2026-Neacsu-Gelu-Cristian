const BEARER_HEADER_PATTERN = /^Bearer ([A-Za-z0-9_-]{43})$/i;

function deny(response) {
  return response
    .status(401)
    .set("WWW-Authenticate", "Bearer")
    .json({
      error: {
        code: "authentication_required",
        message: "Autentificarea este necesară",
      },
    });
}

export function createAuthentication({ repository, now = () => new Date() }) {
  return async function authenticate(request, response, next) {
    const header = request.get("Authorization");
    if (typeof header !== "string") {
      return deny(response);
    }

    const match = BEARER_HEADER_PATTERN.exec(header);
    if (!match) {
      return deny(response);
    }

    const rawToken = match[1];

    try {
      const tokenRecord = await repository.findToken(rawToken);
      if (!tokenRecord || tokenRecord.revokedAt) {
        return deny(response);
      }

      const expiresAt = new Date(tokenRecord.expiresAt);
      if (Number.isNaN(expiresAt.getTime()) || expiresAt.getTime() <= now().getTime()) {
        return deny(response);
      }

      const user = await repository.findUserById(tokenRecord.userId);
      if (!user || !user.enabled) {
        return deny(response);
      }

      request.principal = Object.freeze({
        id: user.id,
        email: user.email,
        displayName: user.displayName,
        role: user.role,
      });
      request.authenticatedTokenId = tokenRecord.id;

      return next();
    } catch (error) {
      return next(error);
    }
  };
}