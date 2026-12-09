import "dotenv/config";
import cors from "cors";
import { rateLimit } from "express-rate-limit";
import express from "express";
import helmet from "helmet";
import pool from "./db.js";
import { getAuditLog } from "./auditController.js";
import {
  changePassword,
  getProfile,
  getRecoveryQuestion,
  login,
  resetRecoveredPassword,
  updateProfile,
} from "./authController.js";
import authenticateToken, { requireAdmin } from "./authMiddleware.js";
import {
  createUser,
  listUsers,
  resetUserPassword,
  updateUser,
  updateUserStatus,
} from "./userController.js";
import {
  cleanupAbandonedOrders,
  createOrder,
  confirmOrderPayment,
  deleteOrder,
  getAdminOrders,
  trackOrder,
  updateOrderStatus,
} from "./orderController.js";
import {
  createProduct,
  deleteProduct,
  getAdminProducts,
  getProducts,
  toggleProduct,
  updateProduct,
} from "./productController.js";

const frontendOrigin = (process.env.FRONTEND_URL || process.env.FRONTEND_ORIGIN)
  ?.trim()
  .replace(/\/+$/, "");
const allowedOrigins = new Set(
  ["http://localhost:5173", frontendOrigin].filter(Boolean),
);

if (!process.env.JWT_SECRET || Buffer.byteLength(process.env.JWT_SECRET) < 32) {
  throw new Error("JWT_SECRET debe tener al menos 32 bytes.");
}

const app = express();
app.set("trust proxy", 1);
const port = Number(process.env.PORT) || 3000;

app.use(helmet());
app.use(
  cors({
    origin: (origin, callback) => {
      callback(null, !origin || allowedOrigins.has(origin.replace(/\/+$/, "")));
    },
  }),
);
app.use(express.json({ limit: "10kb" }));

app.get("/api/health", async (request, response, next) => {
  try {
    await pool.execute("SELECT 1");
    return response.status(200).json({
      status: "ok",
      database: "connected",
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    return next(error);
  }
});

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: { message: "Demasiados intentos. Intenta de nuevo más tarde." },
});

const recoveryLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: { message: "Demasiados intentos de recuperación. Intenta de nuevo más tarde." },
});

const orderTrackingLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 60,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: { message: "Demasiadas consultas de pedidos. Intenta de nuevo más tarde." },
});

app.post("/api/auth/login", loginLimiter, login);
app.get("/api/auth/profile", authenticateToken, getProfile);
app.put("/api/auth/profile", authenticateToken, updateProfile);
app.put("/api/auth/profile/password", authenticateToken, changePassword);
app.post("/api/auth/recover/question", recoveryLimiter, getRecoveryQuestion);
app.post("/api/auth/recover/reset", recoveryLimiter, resetRecoveredPassword);

app.get("/api/users", authenticateToken, requireAdmin, listUsers);
app.post("/api/users", authenticateToken, requireAdmin, createUser);
app.put("/api/users/:id", authenticateToken, requireAdmin, updateUser);
app.patch("/api/users/:id/status", authenticateToken, requireAdmin, updateUserStatus);
app.patch("/api/users/:id/reset-password", authenticateToken, requireAdmin, resetUserPassword);

app.get("/api/products", authenticateToken, getAdminProducts);
app.post("/api/products", authenticateToken, createProduct);
app.put("/api/products/:id", authenticateToken, updateProduct);
app.delete("/api/products/:id", authenticateToken, deleteProduct);
app.patch("/api/products/:id/toggle", authenticateToken, toggleProduct);
app.get("/api/productos", getProducts);
app.post("/api/productos", authenticateToken, createProduct);
app.put("/api/productos/:id", authenticateToken, updateProduct);
app.delete("/api/productos/:id", authenticateToken, deleteProduct);
app.get("/api/audit", authenticateToken, getAuditLog);
app.get("/api/pedidos/admin", authenticateToken, getAdminOrders);
app.put("/api/pedidos/:id/estado", authenticateToken, updateOrderStatus);
app.patch("/api/orders/:id/status", authenticateToken, updateOrderStatus);
app.post("/api/orders/track", orderTrackingLimiter, trackOrder);
app.post("/api/orders", createOrder);
app.put("/api/pedidos/:id/confirmar-pago", confirmOrderPayment);
app.delete("/api/pedidos/:id", authenticateToken, deleteOrder);
app.post("/api/pedidos", createOrder);
app.get("/api/admin/session", authenticateToken, (request, response) => {
  response.json({ user: request.user });
});

app.use((error, request, response, next) => {
  console.error("Error procesando solicitud:", error);
  if (response.headersSent) {
    return next(error);
  }
  return response.status(error.status ?? 500).json({
    message: error.status ? error.message : "Error interno del servidor.",
  });
});

app.listen(port, () => {
  console.log(`Servidor escuchando en el puerto ${port}`);
});

let cleanupInProgress = false;
setInterval(async () => {
  if (cleanupInProgress) return;

  cleanupInProgress = true;
  try {
    const deletedOrders = await cleanupAbandonedOrders();
    if (deletedOrders > 0) {
      console.log(`Limpieza automática: ${deletedOrders} pedidos pendientes expirados.`);
    }
  } catch (error) {
    console.error("Error limpiando pedidos pendientes expirados:", error);
  } finally {
    cleanupInProgress = false;
  }
}, 60 * 1000);
