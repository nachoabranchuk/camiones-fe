import { useState } from "react";
import { authApi } from "../services/api";
import { mensajeError } from "../utils/formato";

/** El usuario logueado cambia su propia contraseña (requerimiento de seguridad "Cambiar Clave") */
const CambiarClavePage = () => {
  const [actual, setActual] = useState("");
  const [nueva, setNueva] = useState("");
  const [repetida, setRepetida] = useState("");
  const [guardando, setGuardando] = useState(false);
  const [mensaje, setMensaje] = useState<{ ok: boolean; texto: string } | null>(null);

  const guardar = async (e: React.FormEvent) => {
    e.preventDefault();
    setMensaje(null);
    if (nueva.length < 8) {
      setMensaje({ ok: false, texto: "La contraseña nueva debe tener al menos 8 caracteres" });
      return;
    }
    if (nueva !== repetida) {
      setMensaje({ ok: false, texto: "La contraseña nueva y su repetición no coinciden" });
      return;
    }
    if (nueva === actual) {
      setMensaje({ ok: false, texto: "La contraseña nueva tiene que ser distinta de la actual" });
      return;
    }
    setGuardando(true);
    try {
      await authApi.changePassword(actual, nueva);
      setMensaje({ ok: true, texto: "Contraseña actualizada correctamente." });
      setActual("");
      setNueva("");
      setRepetida("");
    } catch (err) {
      setMensaje({ ok: false, texto: mensajeError(err, "No se pudo cambiar la contraseña") });
    } finally {
      setGuardando(false);
    }
  };

  return (
    <div className="max-w-md">
      <h1 className="text-3xl font-bold text-black">Cambiar clave</h1>
      <p className="mt-2 mb-6 text-sm text-gray-600">
        La contraseña nueva debe tener al menos 8 caracteres.
      </p>
      <form onSubmit={guardar} className="space-y-4 rounded-lg bg-white p-6 shadow">
        <div>
          <label htmlFor="actual" className="block text-sm font-medium text-gray-700">
            Contraseña actual
          </label>
          <input
            id="actual"
            type="password"
            required
            autoComplete="current-password"
            value={actual}
            onChange={(e) => setActual(e.target.value)}
            className="mt-1 w-full rounded border border-gray-300 px-3 py-2"
          />
        </div>
        <div>
          <label htmlFor="nueva" className="block text-sm font-medium text-gray-700">
            Contraseña nueva
          </label>
          <input
            id="nueva"
            type="password"
            required
            minLength={8}
            maxLength={72}
            autoComplete="new-password"
            value={nueva}
            onChange={(e) => setNueva(e.target.value)}
            className="mt-1 w-full rounded border border-gray-300 px-3 py-2"
          />
        </div>
        <div>
          <label htmlFor="repetida" className="block text-sm font-medium text-gray-700">
            Repetir contraseña nueva
          </label>
          <input
            id="repetida"
            type="password"
            required
            autoComplete="new-password"
            value={repetida}
            onChange={(e) => setRepetida(e.target.value)}
            className="mt-1 w-full rounded border border-gray-300 px-3 py-2"
          />
        </div>
        {mensaje && (
          <p className={`rounded p-2 text-sm ${mensaje.ok ? "bg-green-50 text-green-800" : "bg-red-50 text-red-700"}`}>
            {mensaje.texto}
          </p>
        )}
        <button
          type="submit"
          disabled={guardando}
          className="w-full rounded bg-brandRed-dark px-4 py-2 text-white hover:bg-brandRed disabled:opacity-50"
        >
          {guardando ? "Guardando..." : "Cambiar clave"}
        </button>
      </form>
    </div>
  );
};

export default CambiarClavePage;
