import { useState, useEffect } from "react";
import {
  viajesApi,
  choferesApi,
  camionesApi,
  tiposCargaApi,
  ubicacionesApi,
} from "../services/api";
import { Pencil, Trash2 } from "lucide-react";
import type {
  Viaje,
  Chofer,
  Camion,
  TipoCarga,
  Ubicacion,
  CreateViajeDto,
  EstadoViaje,
} from "../types";
import Modal from "../components/Modal";
import SearchableSelect from "../components/SearchableSelect";
import { useAuth } from "../contexts/AuthContext";

const ESTADOS: EstadoViaje[] = ["PENDIENTE", "EN_CURSO", "FINALIZADO", "CANCELADO"];

/** Fecha de hoy en hora local (toISOString usa UTC y después de las 21 hs daba el día siguiente) */
const getToday = () => {
  const d = new Date();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${mm}-${dd}`;
};
const getErrorMessage = (err: unknown, fallback: string) => {
  const msg = (err as { response?: { data?: { message?: string | string[] } } })
    ?.response?.data?.message;
  return Array.isArray(msg) ? msg.join(", ") : msg ?? fallback;
};
const formatMoney = (value: number) =>
  Number(value || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const ViajesPage = () => {
  const { hasAccessToAccion } = useAuth();
  const [items, setItems] = useState<Viaje[]>([]);
  const [choferes, setChoferes] = useState<Chofer[]>([]);
  const [camiones, setCamiones] = useState<Camion[]>([]);
  const [tiposCarga, setTiposCarga] = useState<TipoCarga[]>([]);
  const [ubicaciones, setUbicaciones] = useState<Ubicacion[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [finalizarModalOpen, setFinalizarModalOpen] = useState(false);
  const [editing, setEditing] = useState<Viaje | null>(null);
  const [viajeAFinalizar, setViajeAFinalizar] = useState<Viaje | null>(null);
  const [pesoFinal, setPesoFinal] = useState("");
  const [viajeAEliminar, setViajeAEliminar] = useState<Viaje | null>(null);
  const [viajeACancelar, setViajeACancelar] = useState<Viaje | null>(null);
  const [form, setForm] = useState<CreateViajeDto>({
    fecha: getToday(),
    origenId: "",
    destinoId: "",
    choferId: "",
    camionId: "",
    tipoCargaId: "",
    kilometrosEstimados: 0,
    pesoEstimado: 0,
    valor: 0,
  });
  const [filters, setFilters] = useState<{
    fechaDesde?: string;
    fechaHasta?: string;
    choferId?: string;
    estado?: string;
    origen?: string;
    destino?: string;
  }>({ fechaDesde: getToday(), fechaHasta: getToday() });
  const [error, setError] = useState<string | null>(null);

  const opcionesChoferes = choferes.map((c) => ({
    value: c.id,
    label: `${c.apellido}, ${c.nombre}`,
    detalle: `DNI ${c.dni}`,
  }));
  const opcionesCamiones = camiones.map((c) => ({
    value: c.id,
    label: c.patente,
    detalle: `${c.marca?.nombre ?? ""} ${c.modelo}`.trim(),
  }));
  const opcionesTiposCarga = tiposCarga.map((t) => ({
    value: t.id,
    label: t.nombre,
    detalle: t.unidadMedida,
  }));
  const opcionesUbicaciones = ubicaciones.map((u) => ({
    value: u.id,
    label: u.nombre,
    detalle: u.provincia ?? undefined,
  }));

  const loadViajes = () => {
    setLoading(true);
    viajesApi
      .getAll(filters)
      .then(setItems)
      .catch(() => setItems([]))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadViajes();
  }, [filters.fechaDesde, filters.fechaHasta, filters.choferId, filters.estado, filters.origen, filters.destino]);

  useEffect(() => {
    choferesApi.getAll(true).then(setChoferes).catch(() => setChoferes([]));
    camionesApi.getAll(true).then(setCamiones).catch(() => setCamiones([]));
    tiposCargaApi.getAll(true).then(setTiposCarga).catch(() => setTiposCarga([]));
    ubicacionesApi.getAll(true).then(setUbicaciones).catch(() => setUbicaciones([]));
  }, []);

  const openCreate = () => {
    setEditing(null);
    setForm({
      fecha: getToday(),
      origenId: "",
      destinoId: "",
      choferId: "",
      camionId: "",
      tipoCargaId: "",
      kilometrosEstimados: 0,
      pesoEstimado: 0,
      valor: 0,
    });
    setError(null);
    setModalOpen(true);
  };

  const openEdit = (v: Viaje) => {
    if (v.estado === "FINALIZADO" || v.estado === "CANCELADO") return;
    setEditing(v);
    setForm({
      fecha: v.fecha.slice(0, 10),
      origenId: v.origen?.id ?? "",
      destinoId: v.destino?.id ?? "",
      choferId: v.chofer?.id ?? v.choferId ?? "",
      camionId: v.camion?.id ?? v.camionId ?? "",
      tipoCargaId: v.tipoCarga?.id ?? v.tipoCargaId ?? "",
      kilometrosEstimados: Number(v.kilometrosEstimados),
      pesoEstimado: Number(v.pesoEstimado),
      valor: Number(v.valor),
    });
    setError(null);
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const payload = {
      ...form,
      fecha: (form.fecha && String(form.fecha).trim().length === 10)
        ? String(form.fecha).trim()
        : getToday(),
    };
    if (payload.origenId === payload.destinoId) {
      setError("El origen y el destino deben ser distintos");
      return;
    }
    try {
      if (editing) {
        await viajesApi.update(editing.id, payload);
      } else {
        await viajesApi.create(payload);
      }
      setModalOpen(false);
      loadViajes();
    } catch (err: unknown) {
      setError(getErrorMessage(err, "Error al guardar"));
    }
  };

  const openFinalizar = (v: Viaje) => {
    setViajeAFinalizar(v);
    setPesoFinal("");
    setFinalizarModalOpen(true);
  };

  const handleFinalizar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!viajeAFinalizar || !pesoFinal || Number(pesoFinal) <= 0) return;
    setError(null);
    try {
      await viajesApi.finalizar(viajeAFinalizar.id, {
        pesoFinal: Number(pesoFinal),
      });
      setFinalizarModalOpen(false);
      loadViajes();
    } catch (err: unknown) {
      setError(getErrorMessage(err, "Error al finalizar"));
    }
  };

  const handleIniciar = async (v: Viaje) => {
    try {
      await viajesApi.iniciar(v.id);
      loadViajes();
    } catch (err: unknown) {
      setError(getErrorMessage(err, "Error al iniciar viaje"));
    }
  };

  const handleRequestDelete = (v: Viaje) => {
    setViajeAEliminar(v);
    setError(null);
  };

  const handleRequestCancel = (v: Viaje) => {
    setViajeACancelar(v);
    setError(null);
  };

  const handleConfirmDelete = async () => {
    if (!viajeAEliminar) return;
    setError(null);
    try {
      await viajesApi.delete(viajeAEliminar.id);
      setViajeAEliminar(null);
      loadViajes();
    } catch (err: unknown) {
      setViajeAEliminar(null);
      setError(getErrorMessage(err, "No se pudo eliminar"));
    }
  };

  return (
    <div>
      <div className="mb-6 flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Viajes</h1>
          <p className="mt-2 text-sm text-gray-600">
            Registrar y gestionar viajes. Estado: PENDIENTE → EN_CURSO → FINALIZADO (con peso final).
          </p>
        </div>
        {hasAccessToAccion("Viajes.Registrar Viaje") && (
          <button
            type="button"
            onClick={openCreate}
            className="bg-brandRed-dark text-white px-4 py-2 rounded hover:bg-brandRed"
          >
            Registrar viaje
          </button>
        )}
      </div>

      {/* Filtros */}
      <div className="mb-4 p-4 bg-white rounded-lg shadow border border-gray-200 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
        <div>
          <label className="block text-xs text-gray-500 mb-1">Desde</label>
          <input
            type="date"
            value={filters.fechaDesde ?? ""}
            onChange={(e) => setFilters((f) => ({ ...f, fechaDesde: e.target.value || undefined }))}
            className="w-full border border-gray-300 rounded px-2 py-1 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs text-gray-500 mb-1">Hasta</label>
          <input
            type="date"
            value={filters.fechaHasta ?? ""}
            onChange={(e) => setFilters((f) => ({ ...f, fechaHasta: e.target.value || undefined }))}
            className="w-full border border-gray-300 rounded px-2 py-1 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs text-gray-500 mb-1">Estado</label>
          <select
            value={filters.estado ?? ""}
            onChange={(e) => setFilters((f) => ({ ...f, estado: e.target.value || undefined }))}
            className="w-full border border-gray-300 rounded px-2 py-1 text-sm"
          >
            <option value="">Todos</option>
            {ESTADOS.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs text-gray-500 mb-1">Chofer</label>
          <SearchableSelect
            size="sm"
            emptyLabel="Todos"
            options={opcionesChoferes}
            value={filters.choferId ?? ""}
            onChange={(id) => setFilters((f) => ({ ...f, choferId: id || undefined }))}
          />
        </div>
        <div>
          <label className="block text-xs text-gray-500 mb-1">Origen</label>
          <input
            type="text"
            placeholder="Búsqueda parcial"
            value={filters.origen ?? ""}
            onChange={(e) => setFilters((f) => ({ ...f, origen: e.target.value || undefined }))}
            className="w-full border border-gray-300 rounded px-2 py-1 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs text-gray-500 mb-1">Destino</label>
          <input
            type="text"
            placeholder="Búsqueda parcial"
            value={filters.destino ?? ""}
            onChange={(e) => setFilters((f) => ({ ...f, destino: e.target.value || undefined }))}
            className="w-full border border-gray-300 rounded px-2 py-1 text-sm"
          />
        </div>
      </div>

      {error && (
        <div className="mb-4 p-2 bg-red-50 text-red-700 text-sm rounded">{error}</div>
      )}

      {loading ? (
        <p className="text-center py-8 text-gray-500">Cargando...</p>
      ) : (
        <div className="bg-white shadow overflow-hidden sm:rounded-md">
          <ul className="divide-y divide-gray-200">
            {items.length === 0 ? (
              <li className="px-6 py-4 text-center text-gray-500">No hay viajes</li>
            ) : (
              items.map((v) => (
                <li key={v.id} className="px-6 py-4 hover:bg-gray-50">
                  <div className="flex justify-between items-start">
                    <div>
                      <p className="font-medium text-black">
                        {v.fecha} · {v.origen?.nombre} → {v.destino?.nombre}
                      </p>
                      <p className="text-sm text-gray-500">
                        Chofer: {v.chofer?.apellido}, {v.chofer?.nombre} · Camión: {v.camion?.patente} · Tipo: {v.tipoCarga?.nombre}
                      </p>
                      <p className="text-sm text-gray-600">
                        KM: {v.kilometrosEstimados} · Peso est.: {v.pesoEstimado}
                        {v.pesoFinal != null ? ` · Peso final: ${v.pesoFinal}` : ""}
                        {" · Valor unit.: $"}
                        {formatMoney(Number(v.valor))}
                        {" · Total: $"}
                        {formatMoney(
                          v.valorTotal ??
                          Number(v.valor) *
                            Number(
                              v.pesoFinal != null ? v.pesoFinal : v.pesoEstimado,
                            ),
                        )}
                      </p>
                      <span
                        className={`inline-block mt-1 px-2 py-0.5 text-xs rounded ${
                          v.estado === "FINALIZADO"
                            ? "bg-green-100 text-green-800"
                            : v.estado === "EN_CURSO"
                            ? "bg-gray-200 text-gray-800"
                            : v.estado === "CANCELADO"
                            ? "bg-red-100 text-red-800"
                            : "bg-amber-100 text-amber-800"
                        }`}
                      >
                        {v.estado}
                      </span>
                    </div>
                    <div className="flex gap-2 flex-shrink-0">
                      {v.estado === "PENDIENTE" &&
                        hasAccessToAccion("Viajes.Editar Viaje") && (
                        <button
                          type="button"
                          onClick={() => handleIniciar(v)}
                          className="text-sm text-brandRed hover:text-brandRed-dark"
                        >
                          Iniciar
                        </button>
                      )}
                      {v.estado === "EN_CURSO" &&
                        hasAccessToAccion("Viajes.Finalizar Viaje") && (
                        <button
                          type="button"
                          onClick={() => openFinalizar(v)}
                          className="text-sm text-green-600 hover:text-green-800"
                        >
                          Finalizar
                        </button>
                      )}
                      {v.estado !== "FINALIZADO" &&
                        v.estado !== "CANCELADO" &&
                        hasAccessToAccion("Viajes.Editar Viaje") && (
                        <button
                          type="button"
                          onClick={() => openEdit(v)}
                          className="text-sm text-brandRed hover:text-brandRed-dark"
                          aria-label="Editar viaje"
                        >
                          <Pencil className="w-4 h-4" aria-hidden="true" />
                        </button>
                      )}
                      {v.estado !== "FINALIZADO" &&
                        v.estado !== "CANCELADO" &&
                        hasAccessToAccion("Viajes.Editar Viaje") && (
                        <button
                          type="button"
                          onClick={() => handleRequestCancel(v)}
                          className="text-sm text-amber-600 hover:text-amber-800"
                        >
                          Cancelar
                        </button>
                      )}
                      {v.estado !== "FINALIZADO" &&
                        hasAccessToAccion("Viajes.Eliminar Viaje") && (
                        <button
                          type="button"
                          onClick={() => handleRequestDelete(v)}
                          className="text-sm text-red-600 hover:text-red-800"
                          aria-label="Eliminar viaje"
                        >
                          <Trash2 className="w-4 h-4" aria-hidden="true" />
                        </button>
                      )}
                    </div>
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
        title={editing ? "Editar viaje" : "Registrar viaje"}
      >
        <form onSubmit={handleSubmit}>
          {error && (
            <div className="mb-4 p-2 bg-red-50 text-red-700 text-sm rounded">{error}</div>
          )}
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-1">Fecha *</label>
            <input
              type="date"
              max={getToday()}
              value={form.fecha && form.fecha.length === 10 ? form.fecha : getToday()}
              onChange={(e) => setForm((f) => ({ ...f, fecha: e.target.value || getToday() }))}
              className="w-full border border-gray-300 rounded px-3 py-2"
              required
            />
          </div>
          <div className="grid grid-cols-2 gap-4 mb-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Origen *</label>
              <SearchableSelect
                required
                placeholder="Buscar origen..."
                options={opcionesUbicaciones}
                value={form.origenId}
                onChange={(id) => setForm((f) => ({ ...f, origenId: id }))}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Destino *</label>
              <SearchableSelect
                required
                placeholder="Buscar destino..."
                options={opcionesUbicaciones.filter((o) => o.value !== form.origenId)}
                value={form.destinoId}
                onChange={(id) => setForm((f) => ({ ...f, destinoId: id }))}
              />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-4 mb-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Chofer *</label>
              <SearchableSelect
                required
                placeholder="Buscar chofer..."
                options={opcionesChoferes}
                value={form.choferId}
                onChange={(id) => setForm((f) => ({ ...f, choferId: id }))}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Camión *</label>
              <SearchableSelect
                required
                placeholder="Buscar patente..."
                options={opcionesCamiones}
                value={form.camionId}
                onChange={(id) => setForm((f) => ({ ...f, camionId: id }))}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Tipo carga *</label>
              <SearchableSelect
                required
                placeholder="Buscar tipo..."
                options={opcionesTiposCarga}
                value={form.tipoCargaId}
                onChange={(id) => setForm((f) => ({ ...f, tipoCargaId: id }))}
              />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-4 mb-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">KM estimados *</label>
              <input
                type="number"
                min={0.01}
                step={0.01}
                value={form.kilometrosEstimados || ""}
                onChange={(e) => setForm((f) => ({ ...f, kilometrosEstimados: Number(e.target.value) }))}
                className="w-full border border-gray-300 rounded px-3 py-2"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Peso estimado *</label>
              <input
                type="number"
                min={0.01}
                step={0.01}
                value={form.pesoEstimado || ""}
                onChange={(e) => setForm((f) => ({ ...f, pesoEstimado: Number(e.target.value) }))}
                className="w-full border border-gray-300 rounded px-3 py-2"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Valor por unidad de peso *</label>
              <input
                type="number"
                min={0}
                step={0.01}
                value={form.valor || ""}
                onChange={(e) => setForm((f) => ({ ...f, valor: Number(e.target.value) }))}
                className="w-full border border-gray-300 rounded px-3 py-2"
                required
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 border border-gray-300 rounded hover:bg-gray-50">
              Cancelar
            </button>
            <button type="submit" className="px-4 py-2 bg-brandRed-dark text-white rounded hover:bg-brandRed">
              {editing ? "Guardar" : "Crear"}
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={viajeAEliminar != null}
        onClose={() => setViajeAEliminar(null)}
        title="Confirmar eliminación"
      >
        <p className="mb-4 text-sm text-gray-700">
          ¿Seguro que querés eliminar este viaje{" "}
          {viajeAEliminar ? `${viajeAEliminar.origen?.nombre} → ${viajeAEliminar.destino?.nombre} (${viajeAEliminar.fecha})` : ""}?
        </p>
        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={() => setViajeAEliminar(null)}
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

      <Modal
        isOpen={viajeACancelar != null}
        onClose={() => setViajeACancelar(null)}
        title="Confirmar cancelación"
      >
        <p className="mb-4 text-sm text-gray-700">
          ¿Seguro que querés cancelar este viaje{" "}
          {viajeACancelar ? `${viajeACancelar.origen?.nombre} → ${viajeACancelar.destino?.nombre} (${viajeACancelar.fecha})` : ""}?
        </p>
        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={() => setViajeACancelar(null)}
            className="px-4 py-2 border border-gray-300 rounded hover:bg-gray-50"
          >
            Volver
          </button>
          <button
            type="button"
            onClick={async () => {
              if (!viajeACancelar) return;
              setError(null);
              try {
                await viajesApi.cancelar(viajeACancelar.id);
                setViajeACancelar(null);
                loadViajes();
              } catch (err: unknown) {
                setViajeACancelar(null);
                setError(getErrorMessage(err, "No se pudo cancelar el viaje"));
              }
            }}
            className="px-4 py-2 bg-amber-600 text-white rounded hover:bg-amber-700"
          >
            Cancelar viaje
          </button>
        </div>
      </Modal>

      <Modal
        isOpen={finalizarModalOpen}
        onClose={() => setFinalizarModalOpen(false)}
        title="Finalizar viaje"
      >
        <form onSubmit={handleFinalizar}>
          {error && (
            <div className="mb-4 p-2 bg-red-50 text-red-700 text-sm rounded">{error}</div>
          )}
          <p className="mb-4 text-sm text-gray-600">
            Ingresá el peso final para marcar el viaje como finalizado.
          </p>
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-1">Peso final *</label>
            <input
              type="number"
              min={0.01}
              step={0.01}
              value={pesoFinal}
              onChange={(e) => setPesoFinal(e.target.value)}
              className="w-full border border-gray-300 rounded px-3 py-2"
              required
            />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setFinalizarModalOpen(false)} className="px-4 py-2 border border-gray-300 rounded hover:bg-gray-50">
              Cancelar
            </button>
            <button type="submit" className="px-4 py-2 bg-brandRed-dark text-white rounded hover:bg-brandRed">
              Finalizar
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default ViajesPage;
