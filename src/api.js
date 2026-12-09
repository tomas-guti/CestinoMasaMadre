import axios from "axios";

const apiBaseUrl = (import.meta.env.VITE_API_URL || "http://localhost:3000")
  .replace(/\/+$/, "");

export function parseAuthSession(payload, tokenOverride) {
  const rawUser = payload?.user ?? payload?.usuario;
  const token = tokenOverride ?? payload?.token;
  const id = Number(rawUser?.id ?? rawUser?.id_usuario);
  const role = typeof rawUser?.rol === "string" ? rawUser.rol.trim().toUpperCase() : "";
  const expiresAt = Number(
    rawUser?.expiresAt ??
      payload?.expiresAt ??
      (typeof payload?.expiresIn === "number"
        ? Date.now() + payload.expiresIn * 1000
        : NaN),
  );

  if (
    typeof token !== "string" ||
    token.trim().length === 0 ||
    !Number.isSafeInteger(id) ||
    id < 1 ||
    typeof rawUser?.nombre !== "string" ||
    rawUser.nombre.trim().length === 0 ||
    typeof rawUser?.email !== "string" ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(rawUser.email.trim()) ||
    !["ADMIN", "OPERADOR"].includes(role) ||
    !Number.isFinite(expiresAt) ||
    expiresAt <= Date.now()
  ) {
    throw new Error("El servidor devolvió una sesión de usuario no válida.");
  }

  return {
    token: token.trim(),
    user: {
      ...rawUser,
      id,
      nombre: rawUser.nombre.trim(),
      email: rawUser.email.trim(),
      rol: role,
      expiresAt,
    },
  };
}

const api = axios.create({
  baseURL: apiBaseUrl,
  headers: {
    "Content-Type": "application/json",
  },
});

api.interceptors.request.use((config) => {
  if (config.skipAuth) {
    delete config.skipAuth;
    return config;
  }

  const token = localStorage.getItem("cestino_admin_token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export default api;
