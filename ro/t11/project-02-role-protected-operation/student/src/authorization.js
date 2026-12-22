import { knownPermissions, permissionsByRole } from "./permissions.js";

const knownPermissionSet = new Set(knownPermissions);

function unauthenticated(response) {
  return response
    .status(401)
    .set("WWW-Authenticate", "Bearer")
    .json({
      error: {
        code: "authentication_required",
        message: "Autentificare Bearer necesară",
      },
    });
}

function forbidden(response) {
  return response.status(403).json({
    error: {
      code: "forbidden",
      message: "Acces interzis",
    },
  });
}

export function requireRole(...roles) {
  if (
    roles.length === 0 ||
    roles.some(
      (role) =>
        typeof role !== "string" || !Object.hasOwn(permissionsByRole, role)
    )
  ) {
    throw new TypeError("requireRole necesită unul sau mai multe roluri cunoscute");
  }

  const allowedRoles = new Set(roles);

  return function checkRole(request, response, next) {
    if (!request.principal) {
      return unauthenticated(response);
    }

    const { role } = request.principal;
    if (typeof role !== "string" || !allowedRoles.has(role)) {
      return forbidden(response);
    }

    return next();
  };
}

export function requirePermission(...permissions) {
  if (
    permissions.length === 0 ||
    permissions.some(
      (permission) =>
        typeof permission !== "string" || !knownPermissionSet.has(permission)
    )
  ) {
    throw new TypeError(
      "requirePermission necesită una sau mai multe permisiuni cunoscute"
    );
  }

  const requiredPermissions = [...new Set(permissions)];

  return function checkPermission(request, response, next) {
    if (!request.principal) {
      return unauthenticated(response);
    }

    const { role } = request.principal;
    const granted =
      typeof role === "string" && Object.hasOwn(permissionsByRole, role)
        ? permissionsByRole[role]
        : null;

    if (
      !granted ||
      !requiredPermissions.every((permission) => granted.includes(permission))
    ) {
      return forbidden(response);
    }

    return next();
  };
}