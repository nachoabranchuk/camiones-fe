import { useEffect, useState } from "react";
import { Pencil, Trash2 } from "lucide-react";
import Modal from "../components/Modal";
import { useAuth } from "../contexts/AuthContext";
import { conceptosApi } from "../services/api";
import type { Concepto, CreateConceptoDto } from "../types";
import { mensajeError } from "../utils/formato";
import { NOMBRE_MODO } from "../utils/reciboSueldo";

const VACIO: CreateConceptoDto = { nombre: "", tipo: "DESCUENTO", modoCalculo: "MONTO_FIJO", activo: true };

/** ABM del catálogo de adicionales y descuentos que se usan al liquidar sueldos */
const ConceptosPage = () => {
  const { hasAccessToAccion } = useAuth();
  const [items, setItems] = useState<Concepto[]>([]);
  const [loading, setLoading] = useState(true);
  const [incluirInactivos, setIncluirInactivos] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editando, setEditando] = useState<Concepto | null>(null);
  const [form, setForm] = useState<CreateConceptoDto>(VACIO);
  const [error, setError] = useState<string | null>(null);
  const [aEliminar, setAEliminar] = useState<Concepto | null>(null);

  const cargar = () => {
    setLoading(true);
    conceptosApi
      .getAll(!incluirInactivos)
      .then(setItems)
      .catch(() => setItems([]))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    cargar();
  }, [incluirInactivos]);

  const abrir = (c: Concepto | null) => {
    setEditando(c);
    setForm(c ? { nombre: c.nombre, tipo: c.tipo, modoCalculo: c.modoCalculo, activo: c.activo } : VACIO);
    setError(null);
    setModalOpen(true);
  };

  const guardar = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      if (editando) await conceptosApi.update(editando.id, form);
      else await conceptosApi.create(form);
      setModalOpen(false);
      cargar();
    } catch (err) {
      setError(mensajeError(err, "Error al guardar"));
    }
  };

  const eliminar = async () => {
    if (!aEliminar) return;
    try {
      await conceptosApi.delete(aEliminar.id);
      setAEliminar(null);
      cargar();
    } catch (err) {
      setError(mensajeError(err, "No se pudo eliminar"));
    }
  };

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-black">Conceptos de liquidación</h1>
          <p className="mt-2 text-sm text-gray-600">Adicionales y descuentos que se pueden aplicar al calcular un sueldo</p>
        </div>
        <div className="flex items-center gap-4">
          <label className="flex items-center gap-2 text-sm text-gray-700">
            <input type="checkbox" checked={incluirInactivos} onChange={(e) => setIncluirInactivos(e.target.checked)} />
            Incluir inactivos
          </label>
          {hasAccessToAccion("Sueldos.Crear Concepto") && (
            <button type="button" onClick={() => abrir(null)} className="rounded bg-brandRed-dark px-4 py-2 text-white hover:bg-brandRed">
              Nuevo concepto
            </button>
          )}
        </div>
      </div>

      {loading ? (
        <p className="py-8 text-center text-gray-500">Cargando...</p>
      ) : (
        <div className="overflow-hidden bg-white shadow sm:rounded-md">
          <ul className="divide-y divide-gray-200">
            {items.length === 0 ? (
              <li className="px-6 py-4 text-center text-gray-500">No hay conceptos</li>
            ) : (
              items.map((c) => (
                <li key={c.id} className="flex items-center justify-between px-6 py-4 hover:bg-gray-50">
                  <div>
                    <p className="font-medium text-black">{c.nombre}</p>
                    <p className="text-sm text-gray-500">
                      <span className={c.tipo === "ADICIONAL" ? "text-green-700" : "text-red-700"}>
                        {c.tipo === "ADICIONAL" ? "Adicional" : "Descuento"}
                      </span>
                      {" · "}
                      {NOMBRE_MODO[c.modoCalculo]} · {c.activo ? "Activo" : "Inactivo"}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    {hasAccessToAccion("Sueldos.Editar Concepto") && (
                      <button type="button" onClick={() => abrir(c)} className="text-brandRed hover:text-brandRed-dark" aria-label="Editar concepto">
                        <Pencil className="h-4 w-4" aria-hidden="true" />
                      </button>
                    )}
                    {hasAccessToAccion("Sueldos.Eliminar Concepto") && (
                      <button type="button" onClick={() => setAEliminar(c)} className="text-red-600 hover:text-red-800" aria-label="Eliminar concepto">
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                </li>
              ))
            )}
          </ul>
        </div>
      )}

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title={editando ? "Editar concepto" : "Nuevo concepto"}>
        <form onSubmit={guardar} className="space-y-4">
          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">Nombre *</label>
            <input
              type="text"
              required
              maxLength={255}
              value={form.nombre}
              onChange={(e) => setForm((f) => ({ ...f, nombre: e.target.value }))}
              className="w-full rounded border border-gray-300 px-3 py-2"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">Tipo *</label>
            <select
              value={form.tipo}
              onChange={(e) => setForm((f) => ({ ...f, tipo: e.target.value as CreateConceptoDto["tipo"] }))}
              className="w-full rounded border border-gray-300 px-3 py-2"
            >
              <option value="DESCUENTO">Descuento (resta del sueldo)</option>
              <option value="ADICIONAL">Adicional (suma al sueldo)</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">Forma de cálculo *</label>
            <select
              value={form.modoCalculo}
              onChange={(e) => setForm((f) => ({ ...f, modoCalculo: e.target.value as CreateConceptoDto["modoCalculo"] }))}
              className="w-full rounded border border-gray-300 px-3 py-2"
            >
              <option value="MONTO_FIJO">Monto fijo en $</option>
              <option value="PORCENTAJE_BRUTO">Porcentaje del sueldo bruto</option>
              <option value="COMBUSTIBLE">Combustible: litros x precio por litro</option>
            </select>
          </div>
          <label className="flex items-center gap-2 text-sm text-gray-700">
            <input type="checkbox" checked={form.activo ?? true} onChange={(e) => setForm((f) => ({ ...f, activo: e.target.checked }))} />
            Activo
          </label>
          {error && <p className="text-sm text-red-600">{error}</p>}
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setModalOpen(false)} className="rounded border border-gray-300 px-4 py-2 text-gray-700 hover:bg-gray-50">
              Cancelar
            </button>
            <button type="submit" className="rounded bg-brandRed-dark px-4 py-2 text-white hover:bg-brandRed">
              Guardar
            </button>
          </div>
        </form>
      </Modal>

      <Modal isOpen={!!aEliminar} onClose={() => setAEliminar(null)} title="Eliminar concepto">
        <p className="mb-4 text-sm text-gray-700">
          ¿Eliminar <strong>{aEliminar?.nombre}</strong>? Las liquidaciones ya hechas lo conservan.
        </p>
        {error && <p className="mb-2 text-sm text-red-600">{error}</p>}
        <div className="flex justify-end gap-2">
          <button type="button" onClick={() => setAEliminar(null)} className="rounded border border-gray-300 px-4 py-2">
            Cancelar
          </button>
          <button type="button" onClick={() => void eliminar()} className="rounded bg-red-600 px-4 py-2 text-white hover:bg-red-700">
            Eliminar
          </button>
        </div>
      </Modal>
    </div>
  );
};

export default ConceptosPage;
