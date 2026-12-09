import "dotenv/config";
import jwt from "jsonwebtoken";
import pool from "./db.js";
import { publicUser } from "./authUtils.js";

const userRoles = new Set(["ADMIN", "OPERADOR"]);

function normalizeRole(rol) {
  return String(rol || "").trim().toUpperCase();
}

export default async function authenticateToken(request, response, next) {
  const authorization = request.get("authorization");
  const [scheme, token, ...extraParts] = authorization?.split(" ") ?? [];

  if (scheme !== "Bearer" || !token || extraParts.length > 0) {
    return response.status(401).json({ message: "Se requiere un token de acceso válido." });
  }

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET, {
      algorithms: ["HS256"],
      issuer: "cestino-api",
      audience: "cestino-admin",
    });
    const role = payload && typeof payload === "object"
      ? normalizeRole(payload.rol)
      : "";

    if (
      !payload ||
      typeof payload !== "object" ||
      !Number.isSafeInteger(payload.id) ||
      payload.id < 1 ||
      typeof payload.nombre !== "string" ||
      typeof payload.email !== "string" ||
      !userRoles.has(role) ||
      typeof payload.exp !== "number"
    ) {
      return response.status(401).json({ message: "El token no contiene una identidad válida." });
    }

    const [users] = await pool.execute(
      `SELECT id_usuario, nombre, email, rol, activo
      FROM Usuario
      WHERE id_usuario = ?
      LIMIT 1`,
      [payload.id],
    );
    const user = users[0];
    if (!user || !user.activo) {
      return response.status(401).json({ message: "La cuenta está inactiva o ya no existe." });
    }

    request.user = {
      ...publicUser({ ...user, rol: normalizeRole(user.rol) }),
      expiresAt: payload.exp * 1000,
    };
    return next();
  } catch (error) {
    if (error instanceof jwt.JsonWebTokenError) {
      return response.status(401).json({ message: "El token es inválido o ha expirado." });
    }
    return next(error);
  }
}

export function requireAdmin(request, response, next) {
  if (normalizeRole(request.user?.rol) !== "ADMIN") {
    return response.status(403).json({ message: "Se requiere el rol ADMIN para esta operación." });
  }
  return next();
}
