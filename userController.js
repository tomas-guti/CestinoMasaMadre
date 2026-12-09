import bcrypt from "bcrypt";
import pool from "./db.js";
import {
  HttpError,
  normalizeEmail,
  normalizeName,
  publicUser,
  rethrowDuplicateEmail,
  validatePasswordConfirmation,
  withTransaction,
  writeAudit,
} from "./authUtils.js";

const allowedRoles = new Set(["ADMIN", "OPERADOR"]);

function normalizeRole(rol) {
  return String(rol || "").trim().toUpperCase();
}

function toPublicUser(user) {
  return publicUser({ ...user, rol: normalizeRole(user.rol) });
}

function readUserId(value) {
  if (!/^[1-9]\d*$/.test(value)) {
    throw new HttpError(400, "El identificador de usuario no es válido.");
  }
  const id = Number(value);
  if (!Number.isSafeInteger(id) || id > 2147483647) {
    throw new HttpError(400, "El identificador de usuario no es válido.");
  }
  return id;
}

function readRole(value) {
  const role = normalizeRole(value);
  if (!allowedRoles.has(role)) {
    throw new HttpError(400, "El rol debe ser ADMIN u OPERADOR.");
  }
  return role;
}

async function lockActiveAdmins(connection) {
  const [admins] = await connection.execute(
    "SELECT id_usuario FROM Usuario WHERE UPPER(TRIM(rol)) = 'ADMIN' AND activo = 1 FOR UPDATE",
  );
  return admins;
}

export async function listUsers(request, response) {
  const [users] = await pool.execute(
    `SELECT id_usuario, nombre, email, rol, activo
    FROM Usuario
    ORDER BY nombre, id_usuario`,
  );
  return response.json(users.map(toPublicUser));
}

export async function createUser(request, response) {
  const body = request.body ?? {};
  const nombre = normalizeName(body.nombre);
  const email = normalizeEmail(body.email);
  const rol = readRole(body.rol);
  const password = validatePasswordConfirmation(body.password, body.confirmPassword);
  const passwordHash = await bcrypt.hash(password, 12);

  try {
    const user = await withTransaction(async (connection) => {
      const [result] = await connection.execute(
        `INSERT INTO Usuario (nombre, email, password_hash, rol, activo)
        VALUES (?, ?, ?, ?, 1)`,
        [nombre, email, passwordHash, rol],
      );
      await writeAudit(
        connection,
        request.user.id,
        "USER_CREATE",
        `Usuario ${result.insertId} creado`,
      );
      return {
        id_usuario: result.insertId,
        nombre,
        email,
        rol,
        activo: 1,
      };
    });
    return response.status(201).json(toPublicUser(user));
  } catch (error) {
    return rethrowDuplicateEmail(error);
  }
}

export async function updateUser(request, response) {
  const id = readUserId(request.params.id);
  const body = request.body ?? {};
  const nombre = normalizeName(body.nombre);
  const email = normalizeEmail(body.email);
  const rol = readRole(body.rol);

  if (id === request.user.id && rol !== "ADMIN") {
    throw new HttpError(403, "No puedes degradar tu propio rol de ADMIN.");
  }

  try {
    const user = await withTransaction(async (connection) => {
      const activeAdmins = rol !== "ADMIN"
        ? await lockActiveAdmins(connection)
        : [];
      const [rows] = await connection.execute(
        `SELECT id_usuario, nombre, email, rol, activo
        FROM Usuario
        WHERE id_usuario = ?
        FOR UPDATE`,
        [id],
      );
      const current = rows[0];
      if (!current) {
        throw new HttpError(404, "El usuario indicado no existe.");
      }
      const currentRole = normalizeRole(current.rol);
      if (
        current.activo &&
        currentRole === "ADMIN" &&
        rol !== "ADMIN" &&
        activeAdmins.length <= 1
      ) {
        throw new HttpError(409, "No puedes degradar al último ADMIN activo.");
      }

      await connection.execute(
        `UPDATE Usuario
        SET nombre = ?, email = ?, rol = ?
        WHERE id_usuario = ?`,
        [nombre, email, rol, id],
      );
      await writeAudit(connection, request.user.id, "USER_UPDATE", `Usuario ${id} actualizado`);
      return { ...current, nombre, email, rol };
    });
    return response.json(toPublicUser(user));
  } catch (error) {
    return rethrowDuplicateEmail(error);
  }
}

export async function updateUserStatus(request, response) {
  const id = readUserId(request.params.id);
  const { activo } = request.body ?? {};
  if (typeof activo !== "boolean") {
    throw new HttpError(400, "activo debe ser true o false.");
  }
  if (id === request.user.id && !activo) {
    throw new HttpError(403, "No puedes desactivar tu propia cuenta.");
  }

  const user = await withTransaction(async (connection) => {
    const activeAdmins = !activo ? await lockActiveAdmins(connection) : [];
    const [rows] = await connection.execute(
      `SELECT id_usuario, nombre, email, rol, activo
      FROM Usuario
      WHERE id_usuario = ?
      FOR UPDATE`,
      [id],
    );
    const current = rows[0];
    if (!current) {
      throw new HttpError(404, "El usuario indicado no existe.");
    }
    const currentRole = normalizeRole(current.rol);
    if (
      !activo &&
      current.activo &&
      currentRole === "ADMIN" &&
      activeAdmins.length <= 1
    ) {
      throw new HttpError(409, "No puedes desactivar al último ADMIN activo.");
    }

    await connection.execute(
      "UPDATE Usuario SET activo = ? WHERE id_usuario = ?",
      [activo ? 1 : 0, id],
    );
    await writeAudit(
      connection,
      request.user.id,
      "USER_STATUS",
      `Usuario ${id} ${activo ? "activado" : "desactivado"}`,
    );
    return { ...current, activo: activo ? 1 : 0 };
  });
  return response.json(toPublicUser(user));
}

export async function resetUserPassword(request, response) {
  const id = readUserId(request.params.id);
  const { password, confirmPassword } = request.body ?? {};
  const validPassword = validatePasswordConfirmation(password, confirmPassword);
  const passwordHash = await bcrypt.hash(validPassword, 12);

  await withTransaction(async (connection) => {
    const [users] = await connection.execute(
      "SELECT id_usuario FROM Usuario WHERE id_usuario = ? FOR UPDATE",
      [id],
    );
    if (users.length === 0) {
      throw new HttpError(404, "El usuario indicado no existe.");
    }
    await connection.execute(
      "UPDATE Usuario SET password_hash = ? WHERE id_usuario = ?",
      [passwordHash, id],
    );
    await writeAudit(
      connection,
      request.user.id,
      "USER_PASSWORD_RESET",
      `Contraseña restablecida para usuario ${id}`,
    );
  });
  return response.json({ message: "La contraseña del usuario fue restablecida." });
}
