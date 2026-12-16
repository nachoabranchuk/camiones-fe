import { useEffect, useMemo, useState } from "react";
import { Eye, FileDown } from "lucide-react";
import Modal from "../components/Modal";
import SearchableSelect from "../components/SearchableSelect";
import ConceptosEditor from "../components/sueldos/ConceptosEditor";
import ResumenLiquidacion from "../components/sueldos/ResumenLiquidacion";
import { useAuth } from "../contexts/AuthContext";
import {
  auditoriaApi,
  choferesApi,
  conceptosApi,
  liquidacionesApi,
} from "../services/api";
import type {
  AuditoriaLiquidacion,
  CalculoLiquidacion,
  Chofer,
  Concepto,
  ConceptoAplicado,
  EstadoLiquidacion,
  Liquidacion,
  Viaje,
} from "../types";
import { MESES, dinero, fechaHora, mensajeError, periodo } from "../utils/formato";
import { descargarReciboSueldo } from "../utils/reciboSueldo";

const ESTILO_ESTADO: Record<EstadoLiquidacion, string> = {
  BORRADOR: "bg-yellow-100 text-yellow-800",
  CONFIRMADA: "bg-blue-100 text-blue-800",
  PAGADA: "bg-green-100 text-green-800",
  ANULADA: "bg-gray-200 text-gray-700",
};

const EstadoBadge = ({ estado }: { estado: EstadoLiquidacion }) => (
  <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${ESTILO_ESTADO[estado]}`}>
    {estado}
  </span>
);

/** Mes anterior al actual: es el que normalmente se liquida */
const mesAnterior = () => {
  const hoy = new Date();
  const d = new Date(hoy.getFullYear(), hoy.getMonth() - 1, 1);
  return { anio: d.getFullYear(), mes: d.getMonth() + 1 };
};

/** Saca del concepto los campos que no usa su modo de cálculo antes de mandarlo */
const limpiarConceptos = (items: ConceptoAplicado[], catalogo: Concepto[]) =>
  items.map((i) => {
    const c = catalogo.find((x) => x.id === i.conceptoId);
    return c?.modoCalculo === "COMBUSTIBLE"
      ? { conceptoId: i.conceptoId, descripcion: i.descripcion, litros: i.litros, precioLitro: i.precioLitro }
      : { conceptoId: i.conceptoId, descripcion: i.descripcion, valor: i.valor };
  });

const aEditables = (liq: Liquidacion): ConceptoAplicado[] =>
  liq.conceptos.map((c) => ({
    conceptoId: c.concepto.id,
    descripcion: c.descripcion ?? undefined,
    valor: c.valor ?? undefined,
    litros: c.litros ?? undefined,
    precioLitro: c.precioLitro ?? undefined,
  }));

const SueldosPage = () => {
  const { hasAccessToAccion } = useAuth();
  const puedeCalcular = hasAccessToAccion("Sueldos.Calcular Sueldos");
  const puedeConfirmar = hasAccessToAccion("Sueldos.Confirmar Liquidacion");
  const puedePagar = hasAccessToAccion("Sueldos.Pagar Liquidacion");
  const puedeAnular = hasAccessToAccion("Sueldos.Anular Liquidacion");
  const puedeAuditar = hasAccessToAccion("Seguridad.Ver Auditoria");

  const inicial = mesAnterior();
  const [filtros, setFiltros] = useState({
    anio: inicial.anio,
    mes: 0,
    choferId: "",
    estado: "" as "" | EstadoLiquidacion,
  });
  const [items, setItems] = useState<Liquidacion[]>([]);
  const [loading, setLoading] = useState(true);
  const [choferes, setChoferes] = useState<Chofer[]>([]);
  const [catalogo, setCatalogo] = useState<Concepto[]>([]);

  // Nueva liquidación
  const [nuevaOpen, setNuevaOpen] = useState(false);
  const [nueva, setNueva] = useState({ choferId: "", anio: inicial.anio, mes: inicial.mes });
  const [conceptosNueva, setConceptosNueva] = useState<ConceptoAplicado[]>([]);
  const [viajesLiquidables, setViajesLiquidables] = useState<Viaje[] | null>(null);
  const [calculo, setCalculo] = useState<CalculoLiquidacion | null>(null);
  const [errorNueva, setErrorNueva] = useState<string | null>(null);
  const [trabajando, setTrabajando] = useState(false);

  // Detalle
  const [detalle, setDetalle] = useState<Liquidacion | null>(null);
  const [editandoConceptos, setEditandoConceptos] = useState<ConceptoAplicado[] | null>(null);
  const [motivoAnulacion, setMotivoAnulacion] = useState<string | null>(null);
  const [historial, setHistorial] = useState<AuditoriaLiquidacion[]>([]);
  const [errorDetalle, setErrorDetalle] = useState<string | null>(null);

  const opcionesChofer = useMemo(
    () =>
      choferes.map((c) => ({
        value: c.id,
        label: `${c.apellido}, ${c.nombre}`,
        detalle: `DNI ${c.dni} · ${Number(c.porcentajeComision ?? 0)}%`,
      })),
    [choferes],
  );

  const cargar = () => {
    setLoading(true);
    liquidacionesApi
      .getAll({
        anio: filtros.anio || undefined,
        mes: filtros.mes || undefined,
        choferId: filtros.choferId || undefined,
        estado: filtros.estado || undefined,
      })
      .then(setItems)
      .catch(() => setItems([]))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    cargar();
  }, [filtros]);

  useEffect(() => {
    choferesApi.getAll(false).then(setChoferes).catch(() => setChoferes([]));
    if (puedeCalcular) conceptosApi.getAll(true).then(setCatalogo).catch(() => setCatalogo([]));
  }, []);

  // Al elegir chofer y período se muestran los viajes que entrarían
  useEffect(() => {
    setCalculo(null);
    setViajesLiquidables(null);
    if (!nuevaOpen || !nueva.choferId) return;
    liquidacionesApi
      .viajesLiquidables(nueva.choferId, nueva.anio, nueva.mes)
      .then(setViajesLiquidables)
      .catch(() => setViajesLiquidables([]));
  }, [nuevaOpen, nueva]);

  useEffect(() => {
    setCalculo(null);
  }, [conceptosNueva]);

  const abrirNueva = () => {
    setNueva({ choferId: "", anio: inicial.anio, mes: inicial.mes });
    setConceptosNueva([]);
    setCalculo(null);
    setErrorNueva(null);
    setNuevaOpen(true);
  };

  const previsualizar = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorNueva(null);
    setTrabajando(true);
    try {
      setCalculo(
        await liquidacionesApi.previsualizar({
          ...nueva,
          conceptos: limpiarConceptos(conceptosNueva, catalogo),
        }),
      );
    } catch (err) {
      setErrorNueva(mensajeError(err, "No se pudo calcular"));
    } finally {
      setTrabajando(false);
    }
  };

  const guardarNueva = async () => {
    setErrorNueva(null);
    setTrabajando(true);
    try {
      const creada = await liquidacionesApi.crear({
        ...nueva,
        conceptos: limpiarConceptos(conceptosNueva, catalogo),
      });
      setNuevaOpen(false);
      cargar();
      void abrirDetalle(creada.id);
    } catch (err) {
      setErrorNueva(mensajeError(err, "No se pudo guardar la liquidación"));
    } finally {
      setTrabajando(false);
    }
  };

  const abrirDetalle = async (id: string) => {
    setErrorDetalle(null);
    setEditandoConceptos(null);
    setMotivoAnulacion(null);
    setHistorial([]);
    try {
      setDetalle(await liquidacionesApi.getById(id));
      if (puedeAuditar) auditoriaApi.historialLiquidacion(id).then(setHistorial).catch(() => undefined);
    } catch (err) {
      setErrorDetalle(mensajeError(err, "No se pudo abrir la liquidación"));
    }
  };

  const accion = async (fn: () => Promise<Liquidacion>) => {
    if (!detalle) return;
    setErrorDetalle(null);
    setTrabajando(true);
    try {
      await fn();
      await abrirDetalle(detalle.id);
      cargar();
    } catch (err) {
      setErrorDetalle(mensajeError(err));
    } finally {
      setTrabajando(false);
    }
  };

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-black">Calcular sueldos</h1>
          <p className="mt-2 text-sm text-gray-600">
            Liquidación mensual de los choferes: % de comisión sobre los viajes finalizados, más adicionales y menos descuentos.
          </p>
        </div>
        {puedeCalcular && (
          <button
            type="button"
            onClick={abrirNueva}
            className="rounded bg-brandRed-dark px-4 py-2 text-white hover:bg-brandRed"
          >
            Calcular sueldo
          </button>
        )}
      </div>

      <div className="mb-4 grid grid-cols-1 gap-3 rounded-lg bg-white p-4 shadow sm:grid-cols-4">
        <div>
          <label className="mb-1 block text-xs text-gray-600">Año</label>
          <input
            type="number"
            min={2000}
            max={2100}
            value={filtros.anio || ""}
            onChange={(e) => setFiltros((f) => ({ ...f, anio: Number(e.target.value) }))}
            className="w-full rounded border border-gray-300 px-3 py-2"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs text-gray-600">Mes</label>
          <select
            value={filtros.mes}
            onChange={(e) => setFiltros((f) => ({ ...f, mes: Number(e.target.value) }))}
            className="w-full rounded border border-gray-300 px-3 py-2"
          >
            <option value={0}>Todos</option>
            {MESES.map((m, i) => (
              <option key={m} value={i + 1}>
                {m}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="mb-1 block text-xs text-gray-600">Chofer</label>
          <SearchableSelect
            options={opcionesChofer}
            value={filtros.choferId}
            onChange={(v) => setFiltros((f) => ({ ...f, choferId: v }))}
            emptyLabel="Todos"
            placeholder="Buscar chofer..."
          />
        </div>
        <div>
          <label className="mb-1 block text-xs text-gray-600">Estado</label>
          <select
            value={filtros.estado}
            onChange={(e) => setFiltros((f) => ({ ...f, estado: e.target.value as "" | EstadoLiquidacion }))}
            className="w-full rounded border border-gray-300 px-3 py-2"
          >
            <option value="">Todos</option>
            <option value="BORRADOR">Borrador</option>
            <option value="CONFIRMADA">Confirmada</option>
            <option value="PAGADA">Pagada</option>
            <option value="ANULADA">Anulada</option>
          </select>
        </div>
      </div>

      {loading ? (
        <p className="py-8 text-center text-gray-500">Cargando...</p>
      ) : (
        <div className="overflow-x-auto bg-white shadow sm:rounded-md">
          <table className="min-w-full divide-y divide-gray-200 text-sm">
            <thead className="bg-gray-50 text-left text-xs uppercase text-gray-600">
              <tr>
                <th className="px-4 py-3">Chofer</th>
                <th className="px-4 py-3">Período</th>
                <th className="px-4 py-3 text-right">Bruto</th>
                <th className="px-4 py-3 text-right">Adicionales</th>
                <th className="px-4 py-3 text-right">Descuentos</th>
                <th className="px-4 py-3 text-right">Neto</th>
                <th className="px-4 py-3">Estado</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {items.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-6 text-center text-gray-500">
                    No hay liquidaciones para el filtro elegido
                  </td>
                </tr>
              ) : (
                items.map((l) => (
                  <tr key={l.id} className="hover:bg-gray-50">
                    <td className="px-4 py-2 font-medium">
                      {l.chofer ? `${l.chofer.apellido}, ${l.chofer.nombre}` : "-"}
                    </td>
                    <td className="px-4 py-2">{periodo(l.anio, l.mes)}</td>
                    <td className="px-4 py-2 text-right">{dinero(l.bruto)}</td>
                    <td className="px-4 py-2 text-right">{dinero(l.totalAdicionales)}</td>
                    <td className="px-4 py-2 text-right">{dinero(l.totalDescuentos)}</td>
                    <td className="px-4 py-2 text-right font-semibold">{dinero(l.neto)}</td>
                    <td className="px-4 py-2">
                      <EstadoBadge estado={l.estado} />
                    </td>
                    <td className="px-4 py-2 text-right">
                      <button
                        type="button"
                        onClick={() => void abrirDetalle(l.id)}
                        className="text-brandRed hover:text-brandRed-dark"
                        aria-label="Ver liquidación"
                      >
                        <Eye className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* ---- Nueva liquidación ---- */}
      <Modal isOpen={nuevaOpen} onClose={() => setNuevaOpen(false)} title="Calcular sueldo" size="xl">
        <form onSubmit={previsualizar} className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">Chofer *</label>
              <SearchableSelect
                options={opcionesChofer.filter((o) => choferes.find((c) => c.id === o.value)?.activo)}
                value={nueva.choferId}
                onChange={(v) => setNueva((n) => ({ ...n, choferId: v }))}
                placeholder="Buscar chofer..."
                required
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">Mes *</label>
              <select
                value={nueva.mes}
                onChange={(e) => setNueva((n) => ({ ...n, mes: Number(e.target.value) }))}
                className="w-full rounded border border-gray-300 px-3 py-2"
              >
                {MESES.map((m, i) => (
                  <option key={m} value={i + 1}>
                    {m}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">Año *</label>
              <input
                type="number"
                min={2000}
                max={2100}
                required
                value={nueva.anio}
                onChange={(e) => setNueva((n) => ({ ...n, anio: Number(e.target.value) }))}
                className="w-full rounded border border-gray-300 px-3 py-2"
              />
            </div>
          </div>

          {viajesLiquidables && (
            <p className={`text-sm ${viajesLiquidables.length ? "text-gray-700" : "text-red-700"}`}>
              {viajesLiquidables.length
                ? `${viajesLiquidables.length} viaje(s) finalizado(s) sin liquidar en ${periodo(nueva.anio, nueva.mes)}, por ${dinero(
                    viajesLiquidables.reduce((s, v) => s + Number(v.valorTotal ?? 0), 0),
                  )}.`
                : "El chofer no tiene viajes finalizados sin liquidar en ese mes."}
            </p>
          )}

          <ConceptosEditor conceptos={catalogo} value={conceptosNueva} onChange={setConceptosNueva} />

          {errorNueva && <p className="rounded bg-red-50 p-2 text-sm text-red-700">{errorNueva}</p>}

          {calculo && <ResumenLiquidacion calculo={calculo} />}

          <div className="flex justify-end gap-2 border-t pt-4">
            <button
              type="button"
              onClick={() => setNuevaOpen(false)}
              className="rounded border border-gray-300 px-4 py-2 text-gray-700 hover:bg-gray-50"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={trabajando || !nueva.choferId}
              className="rounded border border-brandRed px-4 py-2 text-brandRed hover:bg-red-50 disabled:opacity-50"
            >
              Calcular
            </button>
            <button
              type="button"
              onClick={() => void guardarNueva()}
              disabled={trabajando || !calculo}
              title={calculo ? "" : "Primero calculá para revisar los montos"}
              className="rounded bg-brandRed-dark px-4 py-2 text-white hover:bg-brandRed disabled:opacity-50"
            >
              Guardar como borrador
            </button>
          </div>
        </form>
      </Modal>

      {/* ---- Detalle ---- */}
      <Modal
        isOpen={!!detalle}
        onClose={() => setDetalle(null)}
        title={detalle ? `Liquidación ${periodo(detalle.anio, detalle.mes)}` : ""}
        size="xl"
      >
        {detalle && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-lg font-semibold">
                  {detalle.chofer.apellido}, {detalle.chofer.nombre}
                </p>
                <p className="text-sm text-gray-600">
                  DNI {detalle.chofer.dni} · creada {fechaHora(detalle.createdAt)}
                  {detalle.fechaConfirmacion && ` · confirmada ${fechaHora(detalle.fechaConfirmacion)}`}
                  {detalle.fechaPago && ` · pagada ${fechaHora(detalle.fechaPago)}`}
                </p>
                {detalle.motivoAnulacion && (
                  <p className="text-sm text-red-700">Motivo de anulación: {detalle.motivoAnulacion}</p>
                )}
              </div>
              <EstadoBadge estado={detalle.estado} />
            </div>

            {editandoConceptos ? (
              <div className="space-y-3 rounded border border-brandRed/40 p-3">
                <ConceptosEditor conceptos={catalogo} value={editandoConceptos} onChange={setEditandoConceptos} />
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setEditandoConceptos(null)}
                    className="rounded border border-gray-300 px-3 py-1.5 text-sm"
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    disabled={trabajando}
                    onClick={() =>
                      void accion(() =>
                        liquidacionesApi.actualizarConceptos(detalle.id, limpiarConceptos(editandoConceptos, catalogo)),
                      )
                    }
                    className="rounded bg-brandRed-dark px-3 py-1.5 text-sm text-white hover:bg-brandRed disabled:opacity-50"
                  >
                    Guardar y recalcular
                  </button>
                </div>
              </div>
            ) : (
              <ResumenLiquidacion calculo={detalle} />
            )}

            {motivoAnulacion !== null && (
              <div className="space-y-2 rounded border border-red-200 bg-red-50 p-3">
                <label className="block text-sm font-medium text-red-800">Motivo de la anulación *</label>
                <textarea
                  value={motivoAnulacion}
                  maxLength={500}
                  onChange={(e) => setMotivoAnulacion(e.target.value)}
                  className="w-full rounded border border-gray-300 px-3 py-2 text-sm"
                  rows={2}
                />
                <div className="flex justify-end gap-2">
                  <button type="button" onClick={() => setMotivoAnulacion(null)} className="rounded border border-gray-300 bg-white px-3 py-1.5 text-sm">
                    Volver
                  </button>
                  <button
                    type="button"
                    disabled={trabajando || !motivoAnulacion.trim()}
                    onClick={() => void accion(() => liquidacionesApi.anular(detalle.id, motivoAnulacion.trim()))}
                    className="rounded bg-red-700 px-3 py-1.5 text-sm text-white hover:bg-red-800 disabled:opacity-50"
                  >
                    Confirmar anulación
                  </button>
                </div>
              </div>
            )}

            {errorDetalle && <p className="rounded bg-red-50 p-2 text-sm text-red-700">{errorDetalle}</p>}

            <div className="flex flex-wrap justify-end gap-2 border-t pt-4">
              <button
                type="button"
                onClick={() => descargarReciboSueldo(detalle)}
                className="inline-flex items-center gap-1 rounded border border-gray-300 px-3 py-2 text-sm hover:bg-gray-50"
              >
                <FileDown className="h-4 w-4" aria-hidden="true" /> Recibo PDF
              </button>
              {detalle.estado === "BORRADOR" && puedeCalcular && !editandoConceptos && (
                <button
                  type="button"
                  onClick={() => setEditandoConceptos(aEditables(detalle))}
                  className="rounded border border-brandRed px-3 py-2 text-sm text-brandRed hover:bg-red-50"
                >
                  Editar conceptos
                </button>
              )}
              {(detalle.estado === "BORRADOR" || detalle.estado === "CONFIRMADA") && puedeAnular && motivoAnulacion === null && (
                <button
                  type="button"
                  onClick={() => setMotivoAnulacion("")}
                  className="rounded border border-red-300 px-3 py-2 text-sm text-red-700 hover:bg-red-50"
                >
                  Anular
                </button>
              )}
              {detalle.estado === "BORRADOR" && puedeConfirmar && (
                <button
                  type="button"
                  disabled={trabajando || !!editandoConceptos}
                  onClick={() => void accion(() => liquidacionesApi.confirmar(detalle.id))}
                  className="rounded bg-brandRed-dark px-3 py-2 text-sm text-white hover:bg-brandRed disabled:opacity-50"
                >
                  Confirmar
                </button>
              )}
              {detalle.estado === "CONFIRMADA" && puedePagar && (
                <button
                  type="button"
                  disabled={trabajando}
                  onClick={() => void accion(() => liquidacionesApi.pagar(detalle.id))}
                  className="rounded bg-green-700 px-3 py-2 text-sm text-white hover:bg-green-800 disabled:opacity-50"
                >
                  Registrar pago
                </button>
              )}
            </div>

            {puedeAuditar && historial.length > 0 && (
              <div>
                <h4 className="mb-2 text-sm font-semibold text-gray-900">Historial de cambios (auditoría)</h4>
                <ul className="divide-y divide-gray-200 rounded border border-gray-200 text-xs">
                  {historial.map((h) => (
                    <li key={h.id} className="flex justify-between px-3 py-1.5">
                      <span>
                        {fechaHora(h.fecha)} · {h.usuarioCorreo ?? "sistema"} · {h.accion}
                      </span>
                      <span className="text-gray-600">
                        {String(h.valoresAnteriores?.estado ?? "-")} → {String(h.valoresNuevos?.estado ?? "-")} · neto{" "}
                        {dinero(Number(h.valoresNuevos?.neto ?? h.valoresAnteriores?.neto ?? 0))}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
};

export default SueldosPage;
