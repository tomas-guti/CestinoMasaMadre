import "dotenv/config";
import bcrypt from "bcrypt";
import pool from "./db.js";

const adminEmail = "admin@cestino.cl";
const adminPassword = "P4c0-t0m";
const products = [
  {
    nombre: "Hogaza Masa Madre Tradicional",
    categoria: "Masa Madre",
    precio: 4500,
    stock: 10,
    tag: "Más Vendido",
  },
  {
    nombre: "Focaccia Romero y Sal de Mar",
    categoria: "Especialidades",
    precio: 5200,
    stock: 2,
    tag: "Últimas Unidades",
  },
  {
    nombre: "Ciabatta Artesanal Integral",
    categoria: "Masa Madre",
    precio: 3800,
    stock: 0,
    tag: "Agotado",
  },
];

async function seed() {
  const [admins] = await pool.execute(
    "SELECT id_usuario FROM Usuario WHERE email = ? LIMIT 1",
    [adminEmail],
  );

  if (admins.length === 0) {
    const passwordHash = await bcrypt.hash(adminPassword, 12);
    await pool.execute(
      "INSERT INTO Usuario (nombre, email, password_hash, rol, activo) VALUES (?, ?, ?, 'ADMIN', 1)",
      ["Administrador", adminEmail, passwordHash],
    );
    console.info(`Administrador creado: ${adminEmail}`);
  } else {
    console.info(`Administrador existente, se conserva: ${adminEmail}`);
  }

  for (const product of products) {
    const [existingProducts] = await pool.execute(
      "SELECT id_producto FROM Producto WHERE nombre = ? LIMIT 1",
      [product.nombre],
    );

    if (existingProducts.length > 0) {
      console.info(`Producto existente, se conserva: ${product.nombre}`);
      continue;
    }

    await pool.execute(
      `INSERT INTO Producto (nombre, categoria, precio, stock, tag)
      VALUES (?, ?, ?, ?, ?)`,
      [product.nombre, product.categoria, product.precio, product.stock, product.tag],
    );
    console.info(`Producto creado: ${product.nombre}`);
  }
}

try {
  await seed();
} catch (error) {
  console.error("Error ejecutando el seed:", error);
  process.exitCode = 1;
} finally {
  await pool.end();
}
