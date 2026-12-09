ALTER TABLE Usuario
    ADD COLUMN nombre VARCHAR(100) NOT NULL DEFAULT '' AFTER id_usuario,
    ADD COLUMN activo TINYINT(1) NOT NULL DEFAULT 1 AFTER rol,
    ADD COLUMN pregunta_seguridad VARCHAR(255) NULL AFTER activo,
    ADD COLUMN respuesta_seguridad_hash VARCHAR(60) NULL AFTER pregunta_seguridad;

UPDATE Usuario
SET nombre = SUBSTRING_INDEX(email, '@', 1)
WHERE nombre = '';

UPDATE Usuario
SET rol = CASE
    WHEN UPPER(rol) = 'ADMIN' THEN 'ADMIN'
    ELSE 'OPERADOR'
END;

ALTER TABLE Usuario
    MODIFY COLUMN rol ENUM('ADMIN', 'OPERADOR') NOT NULL DEFAULT 'OPERADOR';

CREATE TABLE IF NOT EXISTS Auditoria (
    id_auditoria BIGINT AUTO_INCREMENT PRIMARY KEY,
    id_usuario INT NULL,
    accion VARCHAR(80) NOT NULL,
    detalle VARCHAR(255) NULL,
    fecha DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_auditoria_usuario_fecha (id_usuario, fecha),
    FOREIGN KEY (id_usuario) REFERENCES Usuario(id_usuario) ON DELETE SET NULL
) ENGINE=InnoDB;
