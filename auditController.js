import pool from "./db.js";

export async function getAuditLog(request, response, next) {
  try {
    const [entries] = await pool.execute(
      `SELECT
        a.id_auditoria,
        a.fecha,
        a.accion,
        a.detalle,
        u.nombre AS usuario,
        u.email
      FROM Auditoria AS a
      LEFT JOIN Usuario AS u ON u.id_usuario = a.id_usuario
      ORDER BY a.fecha DESC, a.id_auditoria DESC
      LIMIT 500`,
    );
    return response.json(entries);
  } catch (error) {
    return next(error);
  }
}
