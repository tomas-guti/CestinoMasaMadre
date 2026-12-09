import { useEffect, useState } from "react";
import { Check, X } from "lucide-react";
import api from "./api.js";

const passwordRules = [
  { label: "Al menos 8 caracteres", matches: (value) => value.length >= 8 },
  { label: "Una mayúscula", matches: (value) => /\p{Lu}/u.test(value) },
  { label: "Una minúscula", matches: (value) => /\p{Ll}/u.test(value) },
  { label: "Un número", matches: (value) => /\p{N}/u.test(value) },
  { label: "Un carácter especial", matches: (value) => /[^\p{L}\p{N}]/u.test(value) },
];

export function isValidPassword(value) {
  return (
    new TextEncoder().encode(value).length <= 72 &&
    passwordRules.every((rule) => rule.matches(value))
  );
}

export function PasswordRequirements({ password, confirmation }) {
  const passwordsMatch = password.length > 0 && password === confirmation;
  return (
    <div className="password-requirements">
      <ul>
        {passwordRules.map((rule) => {
          const matches = rule.matches(password);
          return (
            <li className={matches ? "requirement-met" : ""} key={rule.label}>
              {matches ? <Check size={12} /> : <span className="requirement-dot" />}
              {rule.label}
            </li>
          );
        })}
        <li className={passwordsMatch ? "requirement-met" : ""}>
          {passwordsMatch ? <Check size={12} /> : <span className="requirement-dot" />}
          Las contraseñas coinciden
        </li>
      </ul>
      {new TextEncoder().encode(password).length > 72 && (
        <p className="admin-error">La contraseña no puede superar 72 bytes.</p>
      )}
    </div>
  );
}

function DialogFrame({ title, eyebrow, onClose, children, className = "" }) {
  return (
    <div
      className="admin-modal-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        className={`admin-modal account-modal ${className}`}
        role="dialog"
        aria-modal="true"
        aria-label={title}
      >
        <div className="admin-modal-heading">
          <div>
            <span className="eyebrow">{eyebrow}</span>
            <h2>{title}</h2>
          </div>
          <button className="icon-button" type="button" aria-label="Cerrar" onClick={onClose}>
            <X size={17} />
          </button>
        </div>
        {children}
      </section>
    </div>
  );
}

export function ProfileDialog({ user, onClose, onUserUpdated }) {
  const [profile, setProfile] = useState({
    nombre: user.nombre ?? "",
    email: user.email ?? "",
    pregunta_seguridad: "",
  });
  const [respuesta, setRespuesta] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(true);
  const [savingProfile, setSavingProfile] = useState(false);
  const [changingPassword, setChangingPassword] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    let active = true;
    api.get("/api/auth/profile")
      .then(({ data }) => {
        if (active) {
          setProfile({
            nombre: data.user.nombre,
            email: data.user.email,
            pregunta_seguridad: data.user.pregunta_seguridad ?? "",
          });
        }
      })
      .catch((requestError) => {
        if (active) {
          setError(requestError.response?.data?.message || "No se pudo cargar el perfil.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const saveProfile = async (event) => {
    event.preventDefault();
    setSavingProfile(true);
    setError("");
    setSuccess("");
    try {
      const { data } = await api.put("/api/auth/profile", {
        ...profile,
        respuesta_seguridad: respuesta,
      });
      onUserUpdated(data);
      setRespuesta("");
      setSuccess("Perfil actualizado.");
    } catch (requestError) {
      setError(requestError.response?.data?.message || "No se pudo actualizar el perfil.");
    } finally {
      setSavingProfile(false);
    }
  };

  const savePassword = async (event) => {
    event.preventDefault();
    setError("");
    setSuccess("");
    if (!isValidPassword(newPassword)) {
      setError("La nueva contraseña no cumple todos los requisitos.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("Las contraseñas no coinciden.");
      return;
    }
    setChangingPassword(true);
    try {
      const { data } = await api.put("/api/auth/profile/password", {
        currentPassword,
        newPassword,
        confirmPassword,
      });
      onUserUpdated(data);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setSuccess("Contraseña actualizada.");
    } catch (requestError) {
      setError(requestError.response?.data?.message || "No se pudo cambiar la contraseña.");
    } finally {
      setChangingPassword(false);
    }
  };

  return (
    <DialogFrame title="Modificar perfil" eyebrow="Cuenta" onClose={onClose}>
      {loading ? (
        <p className="admin-empty" role="status">Cargando perfil...</p>
      ) : (
        <>
          <form className="account-form" onSubmit={saveProfile}>
            <label className="field">
              <span>Nombre</span>
              <input
                required
                maxLength={100}
                value={profile.nombre}
                onChange={(event) => setProfile({ ...profile, nombre: event.target.value })}
              />
            </label>
            <label className="field">
              <span>Correo electrónico</span>
              <input
                required
                type="email"
                maxLength={254}
                value={profile.email}
                onChange={(event) => setProfile({ ...profile, email: event.target.value })}
              />
            </label>
            <label className="field">
              <span>Pregunta de seguridad</span>
              <input
                maxLength={255}
                value={profile.pregunta_seguridad}
                onChange={(event) => setProfile({ ...profile, pregunta_seguridad: event.target.value })}
                placeholder="¿Cuál era el nombre de tu primera mascota?"
              />
            </label>
            <label className="field">
              <span>Respuesta de seguridad</span>
              <input
                type="password"
                maxLength={72}
                autoComplete="new-password"
                value={respuesta}
                onChange={(event) => setRespuesta(event.target.value)}
                placeholder="Déjala vacía para conservar la respuesta actual"
              />
            </label>
            <p className="field-hint">La respuesta se guarda cifrada; no se puede consultar después.</p>
            {error && <p className="admin-error" role="alert">{error}</p>}
            {success && <p className="form-success" role="status">{success}</p>}
            <div className="product-form-actions">
              <button type="button" className="outline-button" onClick={onClose}>Cerrar</button>
              <button type="submit" className="primary-button" disabled={savingProfile}>
                {savingProfile ? "Guardando..." : "Guardar perfil"}
              </button>
            </div>
          </form>

          <form className="account-form account-password-form" onSubmit={savePassword}>
            <h3>Cambiar contraseña</h3>
            <label className="field">
              <span>Contraseña actual</span>
              <input
                type="password"
                autoComplete="current-password"
                required
                value={currentPassword}
                onChange={(event) => setCurrentPassword(event.target.value)}
              />
            </label>
            <label className="field">
              <span>Nueva contraseña</span>
              <input
                type="password"
                autoComplete="new-password"
                required
                value={newPassword}
                onChange={(event) => setNewPassword(event.target.value)}
              />
            </label>
            <label className="field">
              <span>Confirmar nueva contraseña</span>
              <input
                type="password"
                autoComplete="new-password"
                required
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
              />
            </label>
            <PasswordRequirements password={newPassword} confirmation={confirmPassword} />
            <button type="submit" className="outline-button" disabled={changingPassword}>
              {changingPassword ? "Actualizando..." : "Cambiar contraseña"}
            </button>
          </form>
        </>
      )}
    </DialogFrame>
  );
}

export function UsersDialog({ currentUser, onClose }) {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyUserId, setBusyUserId] = useState(null);
  const [error, setError] = useState("");
  const [creating, setCreating] = useState(false);
  const [resettingUser, setResettingUser] = useState(null);
  const [draft, setDraft] = useState({
    nombre: "",
    email: "",
    password: "",
    confirmPassword: "",
    rol: "OPERADOR",
  });
  const [resetPasswords, setResetPasswords] = useState({
    password: "",
    confirmPassword: "",
  });
  const [saving, setSaving] = useState(false);

  const loadUsers = async () => {
    setLoading(true);
    setError("");
    try {
      const { data } = await api.get("/api/users");
      setUsers(data);
    } catch (requestError) {
      setError(requestError.response?.data?.message || "No se pudieron cargar los usuarios.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUsers();
  }, []);

  const createUser = async (event) => {
    event.preventDefault();
    if (!isValidPassword(draft.password) || draft.password !== draft.confirmPassword) {
      setError("Revisa los requisitos y la coincidencia de la contraseña.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      await api.post("/api/users", draft);
      setCreating(false);
      setDraft({
        nombre: "",
        email: "",
        password: "",
        confirmPassword: "",
        rol: "OPERADOR",
      });
      await loadUsers();
    } catch (requestError) {
      setError(requestError.response?.data?.message || "No se pudo crear el usuario.");
    } finally {
      setSaving(false);
    }
  };

  const changeRole = async (user, rol) => {
    const previousRole = user.rol;
    setUsers((current) =>
      current.map((item) => item.id === user.id ? { ...item, rol } : item),
    );
    setBusyUserId(user.id);
    setError("");
    try {
      const { data } = await api.put(`/api/users/${user.id}`, {
        nombre: user.nombre,
        email: user.email,
        rol,
      });
      setUsers((current) => current.map((item) => item.id === data.id ? data : item));
    } catch (requestError) {
      setUsers((current) =>
        current.map((item) => item.id === user.id ? { ...item, rol: previousRole } : item),
      );
      setError(requestError.response?.data?.message || "No se pudo cambiar el rol.");
    } finally {
      setBusyUserId(null);
    }
  };

  const toggleStatus = async (user) => {
    setBusyUserId(user.id);
    setError("");
    try {
      const { data } = await api.patch(`/api/users/${user.id}/status`, {
        activo: !user.activo,
      });
      setUsers((current) => current.map((item) => item.id === data.id ? data : item));
    } catch (requestError) {
      setError(requestError.response?.data?.message || "No se pudo cambiar el estado.");
    } finally {
      setBusyUserId(null);
    }
  };

  const resetPassword = async (event) => {
    event.preventDefault();
    if (
      !isValidPassword(resetPasswords.password) ||
      resetPasswords.password !== resetPasswords.confirmPassword
    ) {
      setError("Revisa los requisitos y la coincidencia de la contraseña.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      await api.patch(`/api/users/${resettingUser.id}/reset-password`, resetPasswords);
      setResettingUser(null);
      setResetPasswords({ password: "", confirmPassword: "" });
    } catch (requestError) {
      setError(requestError.response?.data?.message || "No se pudo restablecer la contraseña.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <DialogFrame
      title="Administrar usuarios"
      eyebrow="Administración"
      onClose={onClose}
      className="users-dialog"
    >
      <div className="users-toolbar">
        <p>Gestiona accesos, roles y estado de las cuentas.</p>
        <button className="primary-button admin-new-button" onClick={() => setCreating(true)}>
          Nuevo usuario
        </button>
      </div>
      {error && <p className="admin-error" role="alert">{error}</p>}
      {loading ? (
        <p className="admin-empty" role="status">Cargando usuarios...</p>
      ) : users.length === 0 ? (
        <p className="admin-empty">No hay usuarios registrados.</p>
      ) : (
        <div className="table-scroll">
          <table>
            <thead>
              <tr><th>Nombre</th><th>Correo</th><th>Rol</th><th>Estado</th><th>Acciones</th></tr>
            </thead>
            <tbody>
              {users.map((user) => (
                <tr key={user.id}>
                  <td>{user.nombre}</td>
                  <td>{user.email}</td>
                  <td>
                    <label className="sr-only" htmlFor={`user-role-${user.id}`}>Editar rol de {user.nombre}</label>
                    <select
                      id={`user-role-${user.id}`}
                      className="status-select"
                      value={user.rol}
                      disabled={busyUserId === user.id || user.id === currentUser.id}
                      onChange={(event) => changeRole(user, event.target.value)}
                    >
                      <option value="ADMIN">ADMIN</option>
                      <option value="OPERADOR">OPERADOR</option>
                    </select>
                  </td>
                  <td>{user.activo ? "Activo" : "Inactivo"}</td>
                  <td>
                    <div className="product-actions user-actions">
                      <button
                        className="save-button"
                        type="button"
                        disabled={busyUserId === user.id || user.id === currentUser.id}
                        onClick={() => toggleStatus(user)}
                      >
                        {user.activo ? "Desactivar" : "Activar"}
                      </button>
                      <button
                        className="save-button"
                        type="button"
                        onClick={() => setResettingUser(user)}
                      >
                        Restablecer clave
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {creating && (
        <DialogFrame
          title="Crear usuario"
          eyebrow="Nueva cuenta"
          onClose={() => setCreating(false)}
        >
          <form className="account-form" onSubmit={createUser}>
            {error && <p className="admin-error" role="alert">{error}</p>}
            <label className="field"><span>Nombre</span><input required maxLength={100} value={draft.nombre} onChange={(event) => setDraft({ ...draft, nombre: event.target.value })} /></label>
            <label className="field"><span>Correo electrónico</span><input required type="email" maxLength={254} value={draft.email} onChange={(event) => setDraft({ ...draft, email: event.target.value })} /></label>
            <label className="field">
              <span>Rol</span>
              <select value={draft.rol} onChange={(event) => setDraft({ ...draft, rol: event.target.value })}>
                <option value="OPERADOR">OPERADOR</option>
                <option value="ADMIN">ADMIN</option>
              </select>
            </label>
            <label className="field"><span>Contraseña</span><input required type="password" autoComplete="new-password" value={draft.password} onChange={(event) => setDraft({ ...draft, password: event.target.value })} /></label>
            <label className="field"><span>Confirmar contraseña</span><input required type="password" autoComplete="new-password" value={draft.confirmPassword} onChange={(event) => setDraft({ ...draft, confirmPassword: event.target.value })} /></label>
            <PasswordRequirements password={draft.password} confirmation={draft.confirmPassword} />
            <div className="product-form-actions">
              <button type="button" className="outline-button" onClick={() => setCreating(false)}>Cancelar</button>
              <button type="submit" className="primary-button" disabled={saving}>
                {saving ? "Creando..." : "Crear usuario"}
              </button>
            </div>
          </form>
        </DialogFrame>
      )}

      {resettingUser && (
        <DialogFrame
          title="Restablecer contraseña"
          eyebrow={resettingUser.email}
          onClose={() => setResettingUser(null)}
        >
          <form className="account-form" onSubmit={resetPassword}>
            {error && <p className="admin-error" role="alert">{error}</p>}
            <label className="field"><span>Nueva contraseña</span><input required type="password" autoComplete="new-password" value={resetPasswords.password} onChange={(event) => setResetPasswords({ ...resetPasswords, password: event.target.value })} /></label>
            <label className="field"><span>Confirmar nueva contraseña</span><input required type="password" autoComplete="new-password" value={resetPasswords.confirmPassword} onChange={(event) => setResetPasswords({ ...resetPasswords, confirmPassword: event.target.value })} /></label>
            <PasswordRequirements password={resetPasswords.password} confirmation={resetPasswords.confirmPassword} />
            <div className="product-form-actions">
              <button type="button" className="outline-button" onClick={() => setResettingUser(null)}>Cancelar</button>
              <button type="submit" className="primary-button" disabled={saving}>
                {saving ? "Guardando..." : "Restablecer contraseña"}
              </button>
            </div>
          </form>
        </DialogFrame>
      )}
    </DialogFrame>
  );
}
