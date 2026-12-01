-- =====================================================
-- BASE DE DATOS: inkasabores
-- Proyecto final - Desarrollo de Interfaces 2 (IDAT)
-- Restaurante Inka Sabores: mesas, platos, clientes,
-- reservas y bloqueos de mesas (incidentes)
-- =====================================================

DROP DATABASE IF EXISTS inkasabores;
CREATE DATABASE inkasabores CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci;
USE inkasabores;

-- -----------------------------------------------------
-- Tabla mesa
-- -----------------------------------------------------
CREATE TABLE mesa (
  idmesa INT(11) NOT NULL AUTO_INCREMENT,
  nombremesa VARCHAR(20) NOT NULL,
  capacidad INT(2) NOT NULL,
  ubicacion VARCHAR(100) NOT NULL,
  estadomesa VARCHAR(20) NOT NULL DEFAULT 'Disponible', -- Disponible / Fuera de servicio
  PRIMARY KEY (idmesa),
  UNIQUE KEY nombremesa (nombremesa)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

INSERT INTO mesa (nombremesa, capacidad, ubicacion, estadomesa) VALUES
('Mesa 1', 2, 'Ventana izquierda', 'Disponible'),
('Mesa 2', 4, 'Ventana izquierda', 'Disponible'),
('Mesa 3', 4, 'Centro del salón', 'Disponible'),
('Mesa 4', 6, 'Centro del salón', 'Disponible'),
('Mesa 5', 4, 'Centro del salón', 'Disponible'),
('Mesa 6', 2, 'Terraza', 'Disponible'),
('Mesa 7', 2, 'Terraza', 'Disponible'),
('Mesa 8', 6, 'Salón privado', 'Disponible'),
('Mesa 9', 8, 'Salón privado', 'Disponible');

-- -----------------------------------------------------
-- Tabla plato (carta del restaurante)
-- -----------------------------------------------------
CREATE TABLE plato (
  idplato INT(11) NOT NULL AUTO_INCREMENT,
  nombreplato VARCHAR(100) NOT NULL,
  descripcion VARCHAR(255) NOT NULL,
  categoria VARCHAR(50) NOT NULL,
  precio DECIMAL(8,2) NOT NULL,
  imagen VARCHAR(255) NOT NULL,
  estadoplato INT(1) NOT NULL DEFAULT 1, -- 1 = activo, 0 = inactivo
  PRIMARY KEY (idplato),
  UNIQUE KEY nombreplato (nombreplato)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

INSERT INTO plato (nombreplato, descripcion, categoria, precio, imagen, estadoplato) VALUES
('ARROZ CON MARISCOS', 'Arroz cremoso al ají panca y coral de camarones con mariscos frescos de nuestro litoral.', 'Especialidades', 55.00, 'https://images.unsplash.com/photo-1534422298391-e4f8c172dddb?auto=format&fit=crop&w=400&q=80', 1),
('AJÍ DE GALLINA TRADICIONAL', 'Pechuga deshilachada en crema de ají amarillo, pecanas, queso parmesano y papas amarillas.', 'Especialidades', 45.00, 'https://images.unsplash.com/photo-1604908176997-125f25cc6f3d?auto=format&fit=crop&w=400&q=80', 1),
('SECO DE RES A LA NORTEÑA', 'Asado de tira cocido lentamente en chicha de jora y culantro, acompañado de frejoles y yuca.', 'Especialidades', 58.00, 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?auto=format&fit=crop&w=500&q=80', 1),
('ANTICUCHOS DE CORAZÓN', 'Brochetas marinadas en ají panca y especias andinas, servidas con papa dorada y choclo.', 'Carnes y Brasas', 42.00, 'https://images.unsplash.com/photo-1529193591184-b1d58069ecdd?auto=format&fit=crop&w=400&q=80', 1),
('PACHAMANCA A LA OLLA', 'Tres carnes maceradas en chincho y huacatay con habas, camote y humita dulce.', 'Carnes y Brasas', 65.00, 'https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=400&q=80', 1),
('PISCO SOUR CATEDRAL', 'Pisco quebranta seleccionado, jugo de limón fresco, jarabe de goma y amargo de angostura.', 'Cócteles', 32.00, 'https://images.unsplash.com/photo-1514362545857-3bc16c4c7d1b?auto=format&fit=crop&w=400&q=80', 1),
('CHILCANO DE MARACUYÁ', 'Refrescante combinación de pisco acholado, macerado de maracuyá, ginger ale y hielo.', 'Cócteles', 28.00, 'https://images.unsplash.com/photo-1551024709-8f23befc6f87?auto=format&fit=crop&w=400&q=80', 1);

-- -----------------------------------------------------
-- Tabla cliente
-- -----------------------------------------------------
CREATE TABLE cliente (
  idcliente INT(11) NOT NULL AUTO_INCREMENT,
  nombres VARCHAR(150) NOT NULL,
  telefono VARCHAR(20) NOT NULL,
  correo VARCHAR(100) NOT NULL,
  PRIMARY KEY (idcliente),
  UNIQUE KEY correo (correo)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

INSERT INTO cliente (nombres, telefono, correo) VALUES
('Carlos Mendoza', '+51 987 654 321', 'cmendoza@email.com'),
('Lucía Paredes', '+51 912 345 678', 'lucia.p@email.com');

-- -----------------------------------------------------
-- Tabla reserva
-- -----------------------------------------------------
CREATE TABLE reserva (
  idreserva INT(11) NOT NULL AUTO_INCREMENT,
  idcliente INT(11) NOT NULL,
  idmesa INT(11) NOT NULL,
  fecha DATE NOT NULL,
  hora VARCHAR(5) NOT NULL,
  personas VARCHAR(20) NOT NULL,
  notas VARCHAR(255) NULL,
  estado VARCHAR(30) NOT NULL DEFAULT 'Pendiente de validación',
  mediopago VARCHAR(50) NULL,
  nrooperacion VARCHAR(30) NULL,
  montogarantia DECIMAL(8,2) NOT NULL DEFAULT 100,
  PRIMARY KEY (idreserva),
  FOREIGN KEY (idcliente) REFERENCES cliente (idcliente),
  FOREIGN KEY (idmesa) REFERENCES mesa (idmesa)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

INSERT INTO reserva (idcliente, idmesa, fecha, hora, personas, notas, estado, mediopago, nrooperacion, montogarantia) VALUES
(1, 2, CURDATE(), '13:00', '4 personas', 'Cerca a la ventana', 'Confirmada', 'Yape', '08472194', 100),
(2, 7, CURDATE(), '20:00', '2 personas', 'Aniversario', 'En Mesa', 'Transferencia BCP', '09918231', 100);

-- -----------------------------------------------------
-- Tabla bloqueo (incidentes: mesa fuera de servicio un día)
-- -----------------------------------------------------
CREATE TABLE bloqueo (
  idbloqueo INT(11) NOT NULL AUTO_INCREMENT,
  idmesa INT(11) NOT NULL,
  fecha DATE NOT NULL,
  motivo VARCHAR(200) NOT NULL,
  PRIMARY KEY (idbloqueo),
  FOREIGN KEY (idmesa) REFERENCES mesa (idmesa)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

INSERT INTO bloqueo (idmesa, fecha, motivo) VALUES
(9, CURDATE(), 'Rotura de copa de cristal y limpieza profunda');

-- -----------------------------------------------------
-- Procedimientos almacenados
-- -----------------------------------------------------
DELIMITER $$

-- Lista las reservas uniendo cliente y mesa
CREATE PROCEDURE sp_listar_reservas()
BEGIN
  SELECT r.idreserva AS id, r.idmesa, r.idcliente,
         DATE_FORMAT(r.fecha, '%Y-%m-%d') AS fecha, r.hora, r.personas,
         m.nombremesa AS mesa, c.nombres AS nombre, c.telefono, c.correo AS email,
         r.notas, r.estado, r.mediopago AS medioPago, r.nrooperacion AS nroOperacion,
         r.montogarantia AS montoGarantia
  FROM reserva r
  INNER JOIN cliente c ON c.idcliente = r.idcliente
  INNER JOIN mesa m ON m.idmesa = r.idmesa
  ORDER BY r.fecha DESC, r.hora;
END$$

-- Lista los bloqueos con el nombre de la mesa
CREATE PROCEDURE sp_listar_bloqueos()
BEGIN
  SELECT b.idbloqueo AS id, b.idmesa, DATE_FORMAT(b.fecha, '%Y-%m-%d') AS fecha,
         m.nombremesa AS mesa, b.motivo
  FROM bloqueo b
  INNER JOIN mesa m ON m.idmesa = b.idmesa
  ORDER BY b.fecha DESC;
END$$

DELIMITER ;
