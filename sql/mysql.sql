-- Ejecutar como administrador en phpMyAdmin. Tablas nuevas para la práctica.
CREATE DATABASE IF NOT EXISTS guia_tablon CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE guia_tablon;
CREATE TABLE IF NOT EXISTS board_messages (
 id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
 alias VARCHAR(40) NOT NULL,
 message VARCHAR(500) NOT NULL,
 created_at TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6)
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS board_lock (
 id TINYINT NOT NULL PRIMARY KEY,
 window_start DATETIME NOT NULL,
 attempts INT NOT NULL DEFAULT 0
) ENGINE=InnoDB;
INSERT IGNORE INTO board_lock VALUES (1, UTC_TIMESTAMP(), 0);
-- Crear el usuario con contraseña aleatoria desde phpMyAdmin, host 127.0.0.1.
-- Aplicar después como administrador. La aplicación nunca usa root.
GRANT SELECT, INSERT, DELETE ON guia_tablon.board_messages TO 'guia_app'@'127.0.0.1';
GRANT SELECT, UPDATE ON guia_tablon.board_lock TO 'guia_app'@'127.0.0.1';
