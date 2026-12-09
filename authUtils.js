import jwt from "jsonwebtoken";
import pool from "./db.js";

export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export const passwordRequirementsMessage =
  "La contraseña debe tener al menos 8 caracteres, una mayúscula, una minúscula, un número y un carácter especial.";

export function normalizeEmail(value) {
  if (typeof value !== "string") {
    throw new HttpError(400, "Ingresa un correo electrónico válido.");
  }

  const email = value.trim().toLowerCase();
  if (
    email.length > 254 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
  ) {
    throw new HttpError(400, "Ingresa un correo electrónico válido.");
  }
  return email;
}

export function normalizeName(value) {
  if (typeof value !== "string" || value.trim().length === 0 || value.trim().length > 100) {
    throw new HttpError(400, "El nombre debe tener entre 1 y 100 caracteres.");
  }
  return value.trim();
}

export function validatePassword(password) {
  if (
    typeof password !== "string" ||
    password.length < 8 ||
    Buffer.byteLength(password, "utf8") > 72 ||
    !/\p{Lu}/u.test(password) ||
    !/\p{Ll}/u.test(password) ||
    !/\p{N}/u.test(password) ||
    !/[^\p{L}\p{N}]/u.test(password)
  ) {
    throw new HttpError(400, passwordRequirementsMessage);
  }
  return password;
}

export function validatePasswordConfirmation(password, confirmation) {
  validatePassword(password);
  if (typeof confirmation !== "string" || password !== confirmation) {
    throw new HttpError(400, "Las contraseñas no coinciden.");
  }
  return password;
}

export function normalizeSecurityAnswer(value) {
  if (
    typeof value !== "string" ||
    value.trim().length === 0 ||
    Buffer.byteLength(value.trim(), "utf8") > 72
  ) {
    throw new HttpError(400, "La respuesta debe tener entre 1 y 72 bytes.");
  }
  return value.trim().toLocaleLowerCase("es");
}

export function createAuthToken(user) {
  const secret = process.env.JWT_SECRET;
  if (!secret || Buffer.byteLength(secret) < 32) {
    throw new HttpError(503, "La autenticación no está configurada.");
  }

  const id = Number(user.id_usuario ?? user.id);
  if (
    !Number.isSafeInteger(id) ||
    id < 1 ||
    typeof user.nombre !== "string" ||
    typeof user.email !== "string" ||
    !["ADMIN", "OPERADOR"].includes(user.rol)
  ) {
    throw new HttpError(500, "No se pudo crear una sesión de usuario válida.");
  }

  const token = jwt.sign(
    {
      id,
      nombre: user.nombre,
      email: user.email,
      rol: user.rol,
    },
    secret,
    {
      algorithm: "HS256",
      subject: user.email,
      issuer: "cestino-api",
      audience: "cestino-admin",
      expiresIn: "15m",
    },
  );
  const { exp } = jwt.decode(token);
  return { token, expiresAt: exp * 1000 };
}

export function publicUser(user) {
  return {
    id: Number(user.id_usuario ?? user.id),
    nombre: user.nombre,
    email: user.email,
    rol: user.rol,
    activo: Boolean(user.activo),
  };
}

export async function writeAudit(connection, userId, action, detail = null) {
  await connection.execute(
    `INSERT INTO Auditoria (id_usuario, accion, detalle)
    VALUES (?, ?, ?)`,
    [userId ?? null, action, detail],
  );
}

export async function registrarAuditoria(db, email, accion, detalle = null) {
  if (
    !db ||
    typeof db.execute !== "function" ||
    typeof email !== "string" ||
    !email.trim() ||
    typeof accion !== "string" ||
    !accion.trim() ||
    (detalle !== null && typeof detalle !== "string")
  ) {
    throw new TypeError("Los datos para registrar la auditoría no son válidos.");
  }

  const [users] = await db.execute(
    "SELECT id_usuario FROM Usuario WHERE LOWER(email) = ? LIMIT 1",
    [email.trim().toLowerCase()],
  );
  if (!users[0]) {
    throw new Error("No se pudo asociar la auditoría con el usuario solicitante.");
  }

  await db.execute(
    `INSERT INTO Auditoria (id_usuario, accion, detalle)
    VALUES (?, ?, ?)`,
    [users[0].id_usuario, accion.trim(), detalle],
  );
}

export async function withTransaction(callback) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const result = await callback(connection);
    await connection.commit();
    return result;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

export function rethrowDuplicateEmail(error) {
  if (error.code === "ER_DUP_ENTRY") {
    throw new HttpError(409, "Ya existe un usuario con ese correo.");
  }
  throw error;
}
