
-- Migración 001: tabla de usuarios
-- Sistema Albergue Municipal de Yurúa
-- No seleccionamos una base con USE para evitar
-- ejecutar accidentalmente sobre bd_recepcion.

CREATE TABLE usuarios (
    id_usuario INT NOT NULL AUTO_INCREMENT,
    identificador_login VARCHAR(100) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    rol ENUM(
        'ALBERGADO',
        'ADMINISTRADOR',
        'COCINA',
        'OPERADOR_APOYO'
    ) NOT NULL,
    estado_cuenta ENUM(
        'ACTIVO',
        'BLOQUEADO'
    ) NOT NULL DEFAULT 'ACTIVO',
    id_albergado INT DEFAULT NULL,
    fecha_creacion DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,

    PRIMARY KEY (id_usuario),

    UNIQUE KEY uq_usuarios_login (identificador_login),
    UNIQUE KEY uq_usuarios_albergado (id_albergado),

    CONSTRAINT fk_usuarios_albergados
        FOREIGN KEY (id_albergado)
        REFERENCES albergados(id_albergado)
        ON DELETE RESTRICT
        ON UPDATE CASCADE
) ENGINE=InnoDB
  DEFAULT CHARSET=utf8mb4
  COLLATE=utf8mb4_0900_ai_ci;
