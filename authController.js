import "dotenv/config";
import bcrypt from "bcrypt";
import pool from "./db.js";
import {
  HttpError,
  createAuthToken,
  normalizeEmail,
  normalizeName,
  normalizeSecurityAnswer,
  publicUser,
  rethrowDuplicateEmail,
  validatePasswordConfirmation,
  withTransaction,
  writeAudit,
} from "./authUtils.js";

const bcryptHashPattern = /^\$2[aby]\$\d{2}\$[./A-Za-z0-9]{53}$/;

function normalizeRole(rol) {
  return String(rol || "").trim().toUpperCase();
}

function sessionResponse(user) {
  const sessionUser = {
    ...user,
    rol: normalizeRole(user.rol),
  };
  const { token, expiresAt } = createAuthToken(sessionUser);
  return {
    token,
    tokenType: "Bearer",
    expiresIn: 900,
    user: { ...publicUser(sessionUser), expiresAt },
  };
}

function readSecurityQuestion(value) {
  if (typeof value !== "string" || value.trim().length > 255) {
    throw new HttpError(400, "La pregunta de seguridad debe tener hasta 255 caracteres.");
  }
  return value.trim() || null;
}

function publicProfile(user) {
  return {
    ...publicUser({ ...user, rol: normalizeRole(user.rol) }),
    pregunta_seguridad: user.pregunta_seguridad,
  };
}

export async function login(request, response) {
  const { email, password } = request.body ?? {};
  const normalizedEmail = normalizeEmail(email);

  if (
    typeof password !== "string" ||
    password.length === 0 ||
    Buffer.byteLength(password, "utf8") > 72
  ) {
    throw new HttpError(400, "Correo o contraseña inválidos.");
  }

  const [users] = await pool.execute(
    `SELECT id_usuario, nombre, email, password_hash, rol, activo
    FROM Usuario
    WHERE LOWER(email) = ?
    LIMIT 1`,
    [normalizedEmail],
  );
  const user = users[0];
  if (!user || !user.activo) {
    throw new HttpError(401, "Credenciales incorrectas.");
  }
  if (!bcryptHashPattern.test(user.password_hash)) {
    throw new HttpError(503, "La credencial de la cuenta no está configurada correctamente.");
  }
  if (!(await bcrypt.compare(password, user.password_hash))) {
    throw new HttpError(401, "Credenciales incorrectas.");
  }

  await writeAudit(pool, user.id_usuario, "AUTH_LOGIN", "Inicio de sesión");
  return response.json(sessionResponse(user));
}

export async function getProfile(request, response) {
  const [users] = await pool.execute(
    `SELECT id_usuario, nombre, email, rol, activo, pregunta_seguridad
    FROM Usuario
    WHERE id_usuario = ?
    LIMIT 1`,
    [request.user.id],
  );
  if (users.length === 0) {
    throw new HttpError(404, "No se encontró el perfil.");
  }
  return response.json({ user: publicProfile(users[0]) });
}

export async function updateProfile(request, response) {
  const body = request.body ?? {};
  const nombre = normalizeName(body.nombre);
  const email = normalizeEmail(body.email);
  const pregunta = readSecurityQuestion(body.pregunta_seguridad);
  const answer = typeof body.respuesta_seguridad === "string"
    ? body.respuesta_seguridad.trim()
    : "";
  if (Buffer.byteLength(answer, "utf8") > 72) {
    throw new HttpError(400, "La respuesta de seguridad debe tener hasta 72 bytes.");
  }

  try {
    const user = await withTransaction(async (connection) => {
      const [currentUsers] = await connection.execute(
        `SELECT id_usuario, nombre, email, rol, activo,
          pregunta_seguridad, respuesta_seguridad_hash
        FROM Usuario
        WHERE id_usuario = ?
        FOR UPDATE`,
        [request.user.id],
      );
      const current = currentUsers[0];
      if (!current) {
        throw new HttpError(404, "No se encontró el perfil.");
      }

      let answerHash = current.respuesta_seguridad_hash;
      if (!pregunta) {
        answerHash = null;
      } else if (answer) {
        answerHash = await bcrypt.hash(normalizeSecurityAnswer(answer), 12);
      } else if (
        pregunta !== current.pregunta_seguridad ||
        !current.respuesta_seguridad_hash
      ) {
        throw new HttpError(400, "Ingresa una respuesta para configurar la pregunta de seguridad.");
      }

      await connection.execute(
        `UPDATE Usuario
        SET nombre = ?, email = ?, pregunta_seguridad = ?, respuesta_seguridad_hash = ?
        WHERE id_usuario = ?`,
        [nombre, email, pregunta, answerHash, request.user.id],
      );
      const updated = {
        ...current,
        nombre,
        email,
        pregunta_seguridad: pregunta,
      };
      await writeAudit(connection, request.user.id, "PROFILE_UPDATE", "Perfil actualizado");
      return updated;
    });

    const session = sessionResponse(user);
    return response.json({
      ...session,
      user: { ...session.user, pregunta_seguridad: user.pregunta_seguridad },
    });
  } catch (error) {
    return rethrowDuplicateEmail(error);
  }
}

export async function changePassword(request, response) {
  const { currentPassword, newPassword, confirmPassword } = request.body ?? {};
  validatePasswordConfirmation(newPassword, confirmPassword);
  if (
    typeof currentPassword !== "string" ||
    currentPassword.length === 0 ||
    Buffer.byteLength(currentPassword, "utf8") > 72
  ) {
    throw new HttpError(400, "Ingresa tu contraseña actual.");
  }
  if (currentPassword === newPassword) {
    throw new HttpError(400, "La nueva contraseña debe ser diferente a la actual.");
  }

  const user = await withTransaction(async (connection) => {
    const [users] = await connection.execute(
      `SELECT id_usuario, nombre, email, rol, activo, password_hash
      FROM Usuario
      WHERE id_usuario = ?
      FOR UPDATE`,
      [request.user.id],
    );
    const current = users[0];
    if (!current || !current.activo) {
      throw new HttpError(404, "No se encontró una cuenta activa.");
    }
    if (!(await bcrypt.compare(currentPassword, current.password_hash))) {
      throw new HttpError(401, "La contraseña actual es incorrecta.");
    }

    const passwordHash = await bcrypt.hash(newPassword, 12);
    await connection.execute(
      "UPDATE Usuario SET password_hash = ? WHERE id_usuario = ?",
      [passwordHash, request.user.id],
    );
    await writeAudit(connection, request.user.id, "PASSWORD_CHANGE", "Contraseña actualizada");
    return current;
  });

  return response.json(sessionResponse(user));
}

export async function getRecoveryQuestion(request, response) {
  const email = normalizeEmail(request.body?.email);
  const [users] = await pool.execute(
    `SELECT pregunta_seguridad, respuesta_seguridad_hash
    FROM Usuario
    WHERE LOWER(email) = ? AND activo = 1
    LIMIT 1`,
    [email],
  );
  const user = users[0];
  if (!user) {
    throw new HttpError(404, "No existe una cuenta activa con ese correo.");
  }
  if (!user.pregunta_seguridad || !user.respuesta_seguridad_hash) {
    throw new HttpError(409, "Esta cuenta no tiene una pregunta de seguridad configurada.");
  }
  return response.json({ pregunta_seguridad: user.pregunta_seguridad });
}

export async function resetRecoveredPassword(request, response) {
  const body = request.body ?? {};
  const email = normalizeEmail(body.email);
  const answer = normalizeSecurityAnswer(body.respuesta_seguridad);
  const newPassword = validatePasswordConfirmation(body.newPassword, body.confirmPassword);

  await withTransaction(async (connection) => {
    const [users] = await connection.execute(
      `SELECT id_usuario, nombre, email, rol, activo,
        pregunta_seguridad, respuesta_seguridad_hash
      FROM Usuario
      WHERE LOWER(email) = ? AND activo = 1
      FOR UPDATE`,
      [email],
    );
    const current = users[0];
    if (!current) {
      throw new HttpError(404, "No existe una cuenta activa con ese correo.");
    }
    if (!current.pregunta_seguridad || !current.respuesta_seguridad_hash) {
      throw new HttpError(409, "Esta cuenta no tiene una pregunta de seguridad configurada.");
    }
    if (!(await bcrypt.compare(answer, current.respuesta_seguridad_hash))) {
      throw new HttpError(401, "La respuesta de seguridad es incorrecta.");
    }

    const passwordHash = await bcrypt.hash(newPassword, 12);
    await connection.execute(
      "UPDATE Usuario SET password_hash = ? WHERE id_usuario = ?",
      [passwordHash, current.id_usuario],
    );
    await writeAudit(connection, current.id_usuario, "PASSWORD_RECOVERY", "Contraseña restablecida");
  });

  return response.json({ message: "La contraseña fue restablecida." });
}
