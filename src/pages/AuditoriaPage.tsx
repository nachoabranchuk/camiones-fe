import { useEffect, useState } from "react";
import { auditoriaApi } from "../services/api";
import type { AuditoriaLiquidacion, AuditoriaResguardo, AuditoriaSesion } from "../types";
import { dinero, fechaHora, mensajeError, periodo, tamanio } from "../utils/formato";

type Pestania = "sesiones" | "liquidaciones" | "resguardos";

const hace30Dias = () => {
  const d = new Date();
  d.setDate(d.getDate() - 30);
  return d.toISOString().slice(0, 10);
};
const hoy = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

const ETIQUETA_SESION: Record<AuditoriaSesion["tipo"], string> = {
  LOGIN: "Inicio de sesión",
  LOGOUT: "Cierre de sesión",
  LOGIN_FALLIDO: "Intento fallido",
};

/** Muestra los campos que cambiaron entre el valor anterior y el nuevo */
const Cambios = ({ a }: { a: AuditoriaLiquidacion }) => {
  const antes = a.valoresAnteriores ?? {};
  const despues = a.valoresNuevos ?? {};
  if (a.accion === "INSERT")
    return (
      <span>
        Alta {periodo(Number(despues.anio), Number(despues.mes))} · neto {dinero(Number(despues.neto))} · {String(despues.estado)}
      </span>
    );
  if (a.accion === "DELETE") return <span>Baja de la liquidación</span>;
  const campos = Object.keys(despues).filter((k) => JSON.stringify(antes[k]) !== JSON.stringify(despues[k]));
  if (!campos.length) return <span className="text-gray-500">Sin cambios de valores</span>;
  return (
    <span>
      {campos.map((k) => (
        <span key={k} className="mr-3 inline-block">
          <strong>{k}</strong>: {String(antes[k] ?? "-")} → {String(despues[k] ?? "-")}
        </span>
      ))}
    </span>
  );
};

const AuditoriaPage = () => {
  const [pestania, setPestania] = useState<Pestania>("sesiones");
  const [filtros, setFiltros] = useState({ desde: hace30Dias(), hasta: hoy(), usuario: "", tipo: "" });
  const [sesiones, setSesiones] = useState<AuditoriaSesion[]>([]);
  const [liquidaciones, setLiquidaciones] = useState<AuditoriaLiquidacion[]>([]);
  const [resguardos, setResguardos] = useState<AuditoriaResguardo[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const cargar = async () => {
    setLoading(true);
    setError(null);
    const base = { desde: filtros.desde || undefined, hasta: filtros.hasta || undefined, usuario: filtros.usuario || undefined };
    try {
      if (pestania === "sesiones") setSesiones(await auditoriaApi.sesiones({ ...base, tipo: filtros.tipo || undefined }));
      if (pestania === "liquidaciones") setLiquidaciones(await auditoriaApi.liquidaciones({ ...base, accion: filtros.tipo || undefined }));
      if (pestania === "resguardos") setResguardos(await auditoriaApi.resguardos({ desde: base.desde, hasta: base.hasta }));
    } catch (err) {
      setError(mensajeError(err, "No se pudo cargar la auditoría"));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void cargar();
  }, [pestania, filtros]);

  const cambiarPestania = (p: Pestania) => {
    setFiltros((f) => ({ ...f, tipo: "" }));
    setPestania(p);
  };

  const tab = (p: Pestania, texto: string) => (
    <button
      type="button"
      onClick={() => cambiarPestania(p)}
      className={`border-b-2 px-4 py-2 text-sm font-medium ${
        pestania === p ? "border-brandRed text-brandRed" : "border-transparent text-gray-600 hover:text-black"
      }`}
    >
      {texto}
    </button>
  );

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-black">Auditoría</h1>
        <p className="mt-2 text-sm text-gray-600">
          Trazabilidad del sistema: ingresos y salidas de usuarios, cambios en las liquidaciones de sueldo y resguardos de la base.
        </p>
      </div>

      <div className="mb-4 flex border-b border-gray-200">
        {tab("sesiones", "Sesiones")}
        {tab("liquidaciones", "Liquidaciones")}
        {tab("resguardos", "Resguardos")}
      </div>

      <div className="mb-4 grid grid-cols-1 gap-3 rounded-lg bg-white p-4 shadow sm:grid-cols-4">
        <div>
          <label className="mb-1 block text-xs text-gray-600">Desde</label>
          <input type="date" value={filtros.desde} max={filtros.hasta} onChange={(e) => setFiltros((f) => ({ ...f, desde: e.target.value }))} className="w-full rounded border border-gray-300 px-3 py-2" />
        </div>
        <div>
          <label className="mb-1 block text-xs text-gray-600">Hasta</label>
          <input type="date" value={filtros.hasta} min={filtros.desde} onChange={(e) => setFiltros((f) => ({ ...f, hasta: e.target.value }))} className="w-full rounded border border-gray-300 px-3 py-2" />
        </div>
        {pestania !== "resguardos" && (
          <>
            <div>
              <label className="mb-1 block text-xs text-gray-600">Usuario (correo)</label>
              <input type="text" value={filtros.usuario} onChange={(e) => setFiltros((f) => ({ ...f, usuario: e.target.value }))} placeholder="Buscar..." className="w-full rounded border border-gray-300 px-3 py-2" />
            </div>
            <div>
              <label className="mb-1 block text-xs text-gray-600">{pestania === "sesiones" ? "Evento" : "Operación"}</label>
              <select value={filtros.tipo} onChange={(e) => setFiltros((f) => ({ ...f, tipo: e.target.value }))} className="w-full rounded border border-gray-300 px-3 py-2">
                <option value="">Todos</option>
                {pestania === "sesiones" ? (
                  <>
                    <option value="LOGIN">Inicio de sesión</option>
                    <option value="LOGOUT">Cierre de sesión</option>
                    <option value="LOGIN_FALLIDO">Intento fallido</option>
                  </>
                ) : (
                  <>
                    <option value="INSERT">Alta</option>
                    <option value="UPDATE">Modificación</option>
                    <option value="DELETE">Baja</option>
                  </>
                )}
              </select>
            </div>
          </>
        )}
      </div>

      {error && <p className="mb-4 rounded bg-red-50 p-2 text-sm text-red-700">{error}</p>}

      {loading ? (
        <p className="py-8 text-center text-gray-500">Cargando...</p>
      ) : (
        <div className="overflow-x-auto bg-white shadow sm:rounded-md">
          <table className="min-w-full divide-y divide-gray-200 text-sm">
            {pestania === "sesiones" && (
              <>
                <thead className="bg-gray-50 text-left text-xs uppercase text-gray-600">
                  <tr>
                    <th className="px-4 py-3">Fecha</th>
                    <th className="px-4 py-3">Usuario</th>
                    <th className="px-4 py-3">Evento</th>
                    <th className="px-4 py-3">IP</th>
                    <th className="px-4 py-3">Navegador</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {sesiones.map((s) => (
                    <tr key={s.id}>
                      <td className="whitespace-nowrap px-4 py-2">{fechaHora(s.fecha)}</td>
                      <td className="px-4 py-2">{s.correo}</td>
                      <td className={`px-4 py-2 ${s.tipo === "LOGIN_FALLIDO" ? "font-medium text-red-700" : ""}`}>{ETIQUETA_SESION[s.tipo]}</td>
                      <td className="px-4 py-2">{s.ip ?? "-"}</td>
                      <td className="max-w-xs truncate px-4 py-2 text-gray-500" title={s.userAgent ?? ""}>{s.userAgent ?? "-"}</td>
                    </tr>
                  ))}
                  {!sesiones.length && (
                    <tr><td colSpan={5} className="px-4 py-6 text-center text-gray-500">Sin registros</td></tr>
                  )}
                </tbody>
              </>
            )}
            {pestania === "liquidaciones" && (
              <>
                <thead className="bg-gray-50 text-left text-xs uppercase text-gray-600">
                  <tr>
                    <th className="px-4 py-3">Fecha</th>
                    <th className="px-4 py-3">Usuario</th>
                    <th className="px-4 py-3">Operación</th>
                    <th className="px-4 py-3">Liquidación</th>
                    <th className="px-4 py-3">Cambios</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {liquidaciones.map((a) => (
                    <tr key={a.id}>
                      <td className="whitespace-nowrap px-4 py-2">{fechaHora(a.fecha)}</td>
                      <td className="px-4 py-2">{a.usuarioCorreo ?? "sistema"}</td>
                      <td className="px-4 py-2">{a.accion === "INSERT" ? "Alta" : a.accion === "UPDATE" ? "Modificación" : "Baja"}</td>
                      <td className="px-4 py-2 font-mono text-xs">{a.liquidacionId.slice(0, 8).toUpperCase()}</td>
                      <td className="px-4 py-2 text-xs"><Cambios a={a} /></td>
                    </tr>
                  ))}
                  {!liquidaciones.length && (
                    <tr><td colSpan={5} className="px-4 py-6 text-center text-gray-500">Sin registros</td></tr>
                  )}
                </tbody>
              </>
            )}
            {pestania === "resguardos" && (
              <>
                <thead className="bg-gray-50 text-left text-xs uppercase text-gray-600">
                  <tr>
                    <th className="px-4 py-3">Fecha</th>
                    <th className="px-4 py-3">Usuario</th>
                    <th className="px-4 py-3">Operación</th>
                    <th className="px-4 py-3">Archivo</th>
                    <th className="px-4 py-3">Resultado</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {resguardos.map((r) => (
                    <tr key={r.id}>
                      <td className="whitespace-nowrap px-4 py-2">{fechaHora(r.fecha)}</td>
                      <td className="px-4 py-2">{r.usuarioCorreo ?? "-"}</td>
                      <td className="px-4 py-2">{r.tipo === "RESGUARDO" ? "Resguardo" : "Restauración"}</td>
                      <td className="px-4 py-2 font-mono text-xs">
                        {r.archivo}
                        {r.tamanioBytes ? ` (${tamanio(r.tamanioBytes)})` : ""}
                      </td>
                      <td className={`px-4 py-2 ${r.exitoso ? "text-green-700" : "text-red-700"}`} title={r.detalle ?? ""}>
                        {r.exitoso ? "Correcto" : `Error${r.detalle ? `: ${r.detalle.slice(0, 80)}` : ""}`}
                      </td>
                    </tr>
                  ))}
                  {!resguardos.length && (
                    <tr><td colSpan={5} className="px-4 py-6 text-center text-gray-500">Sin registros</td></tr>
                  )}
                </tbody>
              </>
            )}
          </table>
        </div>
      )}
    </div>
  );
};

export default AuditoriaPage;
