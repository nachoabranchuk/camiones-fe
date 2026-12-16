import { useState, useEffect } from "react";
import { ubicacionesApi } from "../services/api";
import { Pencil, Trash2 } from "lucide-react";
import type { Ubicacion, CreateUbicacionDto } from "../types";
import Modal from "../components/Modal";
import { useAuth } from "../contexts/AuthContext";

const UbicacionesPage = () => {
  const { hasAccessToAccion } = useAuth();
  const [items, setItems] = useState<Ubicacion[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Ubicacion | null>(null);
  const [form, setForm] = useState<CreateUbicacionDto>({ nombre: "", provincia: "", activo: true });
  const [error, setError] = useState<string | null>(null);
  const [includeInactivos, setIncludeInactivos] = useState(false);
  const [ubicacionAEliminar, setUbicacionAEliminar] = useState<Ubicacion | null>(null);

  const load = () => {
    setLoading(true);
    ubicacionesApi
      .getAll(!includeInactivos)
      .then(setItems)
      .catch(() => setItems([]))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, [includeInactivos]);

  const openCreate = () => {
    setEditing(null);
    setForm({ nombre: "", provincia: "", activo: true });
    setError(null);
    setModalOpen(true);
  };

  const openEdit = (m: Ubicacion) => {
    setEditing(m);
    setForm({ nombre: m.nombre, provincia: m.provincia ?? "", activo: m.activo });
    setError(null);
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      if (editing) {
        await ubicacionesApi.update(editing.id, form);
      } else {
        await ubicacionesApi.create(form);
      }
      setModalOpen(false);
      load();
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string | string[] } } })?.response?.data?.message;
      setError(Array.isArray(msg) ? msg.join(", ") : msg ?? "Error al guardar");
    }
  };

  const handleRequestDelete = (m: Ubicacion) => {
    setUbicacionAEliminar(m);
    setError(null);
  };

  const handleConfirmDelete = async () => {
    if (!ubicacionAEliminar) return;
    setError(null);
    try {
      await ubicacionesApi.delete(ubicacionAEliminar.id);
      setUbicacionAEliminar(null);
      load();
    } catch {
      setError("No se pudo eliminar");
    }
  };

  return (
    <div>
      <div className="mb-6 flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-black">Ubicaciones</h1>
          <p className="mt-2 text-sm text-gray-600">Orígenes y destinos que se eligen al registrar un viaje</p>
        </div>
        <div className="flex items-center gap-4">
          <label className="flex items-center gap-2 text-sm text-gray-700">
            <input
              type="checkbox"
              checked={includeInactivos}
              onChange={(e) => setIncludeInactivos(e.target.checked)}
            />
            Incluir inactivos
          </label>
          {hasAccessToAccion("Ubicaciones.Crear Ubicacion") && (
            <button
              type="button"
              onClick={openCreate}
              className="bg-brandRed-dark text-white px-4 py-2 rounded hover:bg-brandRed"
            >
              Nueva ubicación
            </button>
          )}
        </div>
      </div>

      {loading ? (
        <p className="text-center py-8 text-gray-500">Cargando...</p>
      ) : (
        <div className="bg-white shadow overflow-hidden sm:rounded-md">
          <ul className="divide-y divide-gray-200">
            {items.length === 0 ? (
              <li className="px-6 py-4 text-center text-gray-500">No hay ubicaciones</li>
            ) : (
              items.map((m) => (
                <li key={m.id} className="px-6 py-4 flex justify-between items-center hover:bg-gray-50">
                  <div>
                    <p className="font-medium text-black">{m.nombre}</p>
                    <p className="text-sm text-gray-500">
                      {m.provincia ? `${m.provincia} · ` : ""}
                      {m.activo ? "Activo" : "Inactivo"}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    {hasAccessToAccion("Ubicaciones.Editar Ubicacion") && (
                      <button
                        type="button"
                        onClick={() => openEdit(m)}
                        className="text-brandRed hover:text-brandRed-dark text-sm"
                        aria-label="Editar ubicación"
                      >
                        <Pencil className="w-4 h-4" aria-hidden="true" />
                      </button>
                    )}
                    {hasAccessToAccion("Ubicaciones.Eliminar Ubicacion") && (
                      <button
                        type="button"
                        onClick={() => handleRequestDelete(m)}
                        className="text-red-600 hover:text-red-800 text-sm"
                        aria-label="Eliminar ubicación"
                      >
                        <Trash2 className="w-4 h-4" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                </li>
              ))
            )}
          </ul>
        </div>
      )}

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? "Editar ubicación" : "Nueva ubicación"}
      >
        <form onSubmit={handleSubmit}>
          {error && (
            <div className="mb-4 p-2 bg-red-50 text-red-700 text-sm rounded">
              {error}
            </div>
          )}
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Nombre *
            </label>
            <input
              type="text"
              value={form.nombre}
              onChange={(e) => setForm((f) => ({ ...f, nombre: e.target.value }))}
              className="w-full border border-gray-300 rounded px-3 py-2"
              required
            />
          </div>
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Provincia
            </label>
            <input
              type="text"
              value={form.provincia ?? ""}
              onChange={(e) => setForm((f) => ({ ...f, provincia: e.target.value }))}
              className="w-full border border-gray-300 rounded px-3 py-2"
            />
          </div>
          <div className="mb-4">
            <label className="flex items-center gap-2 text-sm text-gray-700">
              <input
                type="checkbox"
                checked={form.activo ?? true}
                onChange={(e) => setForm((f) => ({ ...f, activo: e.target.checked }))}
              />
              Activo
            </label>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 border border-gray-300 rounded hover:bg-gray-50"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-brandRed-dark text-white rounded hover:bg-brandRed"
            >
              {editing ? "Guardar" : "Crear"}
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={ubicacionAEliminar != null}
        onClose={() => setUbicacionAEliminar(null)}
        title="Confirmar eliminación"
      >
        <p className="mb-4 text-sm text-gray-700">
          ¿Seguro que querés eliminar la ubicación{" "}
          {ubicacionAEliminar ? ubicacionAEliminar.nombre : ""}?
        </p>
        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={() => setUbicacionAEliminar(null)}
            className="px-4 py-2 border border-gray-300 rounded hover:bg-gray-50"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={handleConfirmDelete}
            className="px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700"
          >
            Eliminar
          </button>
        </div>
      </Modal>
    </div>
  );
};

export default UbicacionesPage;
