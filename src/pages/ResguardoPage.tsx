import { useEffect, useState } from "react";
import { Download, RotateCcw, ShieldAlert, ShieldCheck } from "lucide-react";
import Modal from "../components/Modal";
import { useAuth } from "../contexts/AuthContext";
import { resguardoApi } from "../services/api";
import type { ArchivoResguardo } from "../types";
import { fechaHora, mensajeError, tamanio } from "../utils/formato";

const ORIGEN: Record<NonNullable<ArchivoResguardo["origen"]>, string> = {
  manual: "Manual",
  automatico: "Automático (diario)",
  "pre-restauracion": "Previo a restaurar",
};

/** Resguardo (backup) y restauración de la base de datos */
const ResguardoPage = () => {
  const { hasAccessToAccion } = useAuth();
  const puedeResguardar = hasAccessToAccion("Seguridad.Realizar Resguardo");
  const puedeRestaurar = hasAccessToAccion("Seguridad.Restaurar Resguardo");
  const [items, setItems] = useState<ArchivoResguardo[]>([]);
  const [loading, setLoading] = useState(true);
  const [trabajando, setTrabajando] = useState(false);
  const [mensaje, setMensaje] = useState<{ ok: boolean; texto: string } | null>(null);
  const [aRestaurar, setARestaurar] = useState<ArchivoResguardo | null>(null);
  const [confirmacion, setConfirmacion] = useState("");

  const cargar = () => {
    setLoading(true);
    resguardoApi
      .listar()
      .then(setItems)
      .catch(() => setItems([]))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    cargar();
  }, []);

  const resguardar = async () => {
    setTrabajando(true);
    setMensaje(null);
    try {
      const r = await resguardoApi.crear();
      const externa = r.copiaExterna
        ? r.copiaExterna.ok
          ? ` Copia externa guardada en ${r.copiaExterna.carpeta}.`
          : ` Atención: no se pudo hacer la copia externa (${r.copiaExterna.error ?? "error"}).`
        : "";
      const retencion = r.eliminadosPorRetencion
        ? ` Se eliminaron ${r.eliminadosPorRetencion} resguardo(s) viejo(s) por la política de retención.`
        : "";
      setMensaje({
        ok: !r.copiaExterna || r.copiaExterna.ok,
        texto: `Resguardo generado y verificado: ${r.archivo} (${tamanio(r.tamanioBytes)}).${externa}${retencion}`,
      });
      cargar();
    } catch (err) {
      setMensaje({ ok: false, texto: mensajeError(err, "No se pudo generar el resguardo") });
    } finally {
      setTrabajando(false);
    }
  };

  const descargar = async (archivo: string) => {
    try {
      const blob = await resguardoApi.descargar(archivo);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = archivo;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setMensaje({ ok: false, texto: mensajeError(err, "No se pudo descargar") });
    }
  };

  const restaurar = async () => {
    if (!aRestaurar) return;
    setTrabajando(true);
    setMensaje(null);
    try {
      const r = await resguardoApi.restaurar(aRestaurar.archivo);
      setMensaje({
        ok: true,
        texto: `${r.message}${r.huellaVerificada ? " (huella SHA256 verificada)" : ""}. Antes de restaurar se guardó una copia del estado anterior: ${r.resguardoPrevio}`,
      });
      setARestaurar(null);
      cargar();
    } catch (err) {
      setMensaje({ ok: false, texto: mensajeError(err, "No se pudo restaurar") });
      setARestaurar(null);
    } finally {
      setTrabajando(false);
    }
  };

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-black">Resguardo y restauración</h1>
          <p className="mt-2 text-sm text-gray-600">
            Copias de seguridad completas de la base de datos. La auditoría no se incluye, así una restauración nunca borra la trazabilidad.
          </p>
          <p className="mt-1 text-sm text-gray-600">
            Cada resguardo se verifica y lleva una huella SHA256: si el archivo se daña o se modifica, no se restaura.
          </p>
        </div>
        {puedeResguardar && (
          <button
            type="button"
            onClick={() => void resguardar()}
            disabled={trabajando}
            className="rounded bg-brandRed-dark px-4 py-2 text-white hover:bg-brandRed disabled:opacity-50"
          >
            {trabajando ? "Procesando..." : "Generar resguardo"}
          </button>
        )}
      </div>

      {mensaje && (
        <p className={`mb-4 rounded p-3 text-sm ${mensaje.ok ? "bg-green-50 text-green-800" : "bg-red-50 text-red-700"}`}>
          {mensaje.texto}
        </p>
      )}

      {loading ? (
        <p className="py-8 text-center text-gray-500">Cargando...</p>
      ) : (
        <div className="overflow-hidden bg-white shadow sm:rounded-md">
          <ul className="divide-y divide-gray-200">
            {items.length === 0 ? (
              <li className="px-6 py-4 text-center text-gray-500">Todavía no hay resguardos</li>
            ) : (
              items.map((r) => (
                <li key={r.archivo} className="flex items-center justify-between px-6 py-4 hover:bg-gray-50">
                  <div>
                    <p className="font-mono text-sm text-black">{r.archivo}</p>
                    <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-gray-500">
                      <span>
                        {fechaHora(r.fecha)} · {tamanio(r.tamanioBytes)}
                      </span>
                      <span className="rounded bg-gray-100 px-2 py-0.5 text-xs text-gray-700">
                        {ORIGEN[r.origen ?? "manual"]}
                      </span>
                      {r.huella ? (
                        <span
                          className="inline-flex items-center gap-1 rounded bg-green-50 px-2 py-0.5 text-xs text-green-800"
                          title={`SHA256 ${r.huella}`}
                        >
                          <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                          Verificado
                        </span>
                      ) : (
                        <span
                          className="inline-flex items-center gap-1 rounded bg-yellow-50 px-2 py-0.5 text-xs text-yellow-800"
                          title="Resguardo anterior a la verificación: no tiene huella SHA256"
                        >
                          <ShieldAlert className="h-3 w-3" aria-hidden="true" />
                          Sin huella
                        </span>
                      )}
                    </p>
                  </div>
                  <div className="flex gap-3">
                    <button
                      type="button"
                      onClick={() => void descargar(r.archivo)}
                      className="text-gray-700 hover:text-black"
                      aria-label="Descargar resguardo"
                      title="Descargar"
                    >
                      <Download className="h-4 w-4" aria-hidden="true" />
                    </button>
                    {puedeRestaurar && (
                      <button
                        type="button"
                        onClick={() => {
                          setConfirmacion("");
                          setARestaurar(r);
                        }}
                        className="text-red-600 hover:text-red-800"
                        aria-label="Restaurar este resguardo"
                        title="Restaurar"
                      >
                        <RotateCcw className="h-4 w-4" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                </li>
              ))
            )}
          </ul>
        </div>
      )}

      <Modal isOpen={!!aRestaurar} onClose={() => setARestaurar(null)} title="Restaurar base de datos">
        <div className="space-y-3 text-sm text-gray-700">
          <p>
            Se va a reemplazar <strong>toda la información actual</strong> por la del resguardo{" "}
            <span className="font-mono">{aRestaurar?.archivo}</span>.
          </p>
          <p>Antes de restaurar se verifica que el archivo esté completo y que su huella SHA256 coincida. Si no pasa la verificación, no se toca la base.</p>
          <p>Antes de restaurar se genera automáticamente una copia del estado actual, por si hay que volver atrás.</p>
          <label className="block">
            Escribí <strong>RESTAURAR</strong> para confirmar:
            <input
              type="text"
              value={confirmacion}
              onChange={(e) => setConfirmacion(e.target.value)}
              className="mt-1 w-full rounded border border-gray-300 px-3 py-2"
            />
          </label>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setARestaurar(null)} className="rounded border border-gray-300 px-4 py-2">
              Cancelar
            </button>
            <button
              type="button"
              disabled={confirmacion !== "RESTAURAR" || trabajando}
              onClick={() => void restaurar()}
              className="rounded bg-red-600 px-4 py-2 text-white hover:bg-red-700 disabled:opacity-50"
            >
              {trabajando ? "Restaurando..." : "Restaurar"}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default ResguardoPage;
