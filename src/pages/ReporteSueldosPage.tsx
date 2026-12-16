import { useEffect, useState } from "react";
import { FileDown } from "lucide-react";
import { jsPDF } from "jspdf";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { reportesSueldosApi } from "../services/api";
import type { CostoSueldosReporte, SueldoPorChofer } from "../types";
import { MESES, dinero, mensajeError } from "../utils/formato";

// Sueldos en el rojo de la marca; lo facturado en gris, como contexto
const COLOR_SUELDOS = "#9A0000";
const COLOR_FACTURADO = "#8D8979";

const abreviado = (v: number) =>
  Math.abs(v) >= 1_000_000 ? `$${(v / 1_000_000).toFixed(1)}M` : Math.abs(v) >= 1000 ? `$${Math.round(v / 1000)}k` : `$${v}`;

/**
 * Reporte de Trabajo de Diploma: costo de sueldos frente a lo facturado por mes,
 * qué porcentaje de la facturación se va en sueldos y detalle por chofer.
 */
const ReporteSueldosPage = () => {
  const [anio, setAnio] = useState(new Date().getFullYear());
  const [mes, setMes] = useState(0);
  const [reporte, setReporte] = useState<CostoSueldosReporte | null>(null);
  const [porChofer, setPorChofer] = useState<SueldoPorChofer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    setError(null);
    Promise.all([reportesSueldosApi.costoSueldos(anio), reportesSueldosApi.porChofer(anio, mes || undefined)])
      .then(([r, c]) => {
        setReporte(r);
        setPorChofer(c);
      })
      .catch((err) => setError(mensajeError(err, "No se pudo cargar el reporte")))
      .finally(() => setLoading(false));
  }, [anio, mes]);

  const exportarPdf = () => {
    if (!reporte) return;
    const doc = new jsPDF();
    const w = doc.internal.pageSize.getWidth();
    let y = 18;
    doc.setFont("helvetica", "bold");
    doc.setFontSize(14);
    doc.text(`TruckNet - Costo de sueldos ${anio}`, 14, y);
    y += 8;
    doc.setFontSize(10);
    doc.setFont("helvetica", "normal");
    doc.text(
      `Facturado: ${dinero(reporte.totalFacturado)}   Sueldos: ${dinero(reporte.totalSueldos)}   Incidencia: ${reporte.incidenciaAnual}%`,
      14,
      y,
    );
    y += 10;
    const cols = [14, 50, 95, 140, w - 14];
    const fila = (celdas: string[], negrita = false) => {
      doc.setFont("helvetica", negrita ? "bold" : "normal");
      celdas.forEach((c, i) => (i === 0 ? doc.text(c, cols[i], y) : doc.text(c, cols[i + 1] - 4, y, { align: "right" })));
      y += 6;
    };
    fila(["Mes", "Facturado", "Sueldos", "Incidencia"], true);
    reporte.meses.forEach((m) => fila([MESES[m.mes - 1], dinero(m.facturado), dinero(m.sueldos), `${m.incidencia}%`]));
    y += 6;
    doc.setFont("helvetica", "bold");
    doc.text(`Sueldos por chofer (${mes ? MESES[mes - 1] : "todo el año"})`, 14, y);
    y += 7;
    fila(["Chofer", "Facturado", "Bruto", "Neto"], true);
    porChofer.forEach((c) => fila([c.chofer, dinero(c.facturado), dinero(c.bruto), dinero(c.neto)]));
    doc.setFontSize(8);
    doc.text(`Generado: ${new Date().toLocaleString("es-AR")}`, 14, 288);
    doc.save(`reporte_sueldos_${anio}.pdf`);
  };

  const hayDatos = !!reporte && reporte.meses.some((m) => m.facturado > 0 || m.sueldos > 0);

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold text-black">Reporte de sueldos</h1>
          <p className="mt-2 text-sm text-gray-600">
            Cuánto de lo facturado se paga en sueldos. Cuenta liquidaciones confirmadas o pagadas y viajes finalizados.
          </p>
        </div>
        <div className="flex items-end gap-3">
          <div>
            <label className="mb-1 block text-xs text-gray-600">Año</label>
            <input
              type="number"
              min={2000}
              max={2100}
              value={anio}
              onChange={(e) => setAnio(Number(e.target.value))}
              className="w-28 rounded border border-gray-300 px-3 py-2"
            />
          </div>
          <button
            type="button"
            onClick={exportarPdf}
            disabled={!reporte}
            className="inline-flex items-center gap-1 rounded border border-gray-300 bg-white px-3 py-2 text-sm hover:bg-gray-50 disabled:opacity-50"
          >
            <FileDown className="h-4 w-4" aria-hidden="true" /> Exportar PDF
          </button>
        </div>
      </div>

      {error && <p className="mb-4 rounded bg-red-50 p-2 text-sm text-red-700">{error}</p>}

      {loading || !reporte ? (
        <p className="py-8 text-center text-gray-500">Cargando...</p>
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="rounded-lg border border-gray-200 bg-white p-4 shadow-sm">
              <p className="text-sm text-gray-600">Facturado en {anio}</p>
              <p className="text-2xl font-bold text-black">{dinero(reporte.totalFacturado)}</p>
            </div>
            <div className="rounded-lg border border-gray-200 bg-white p-4 shadow-sm">
              <p className="text-sm text-gray-600">Pagado en sueldos</p>
              <p className="text-2xl font-bold text-black">{dinero(reporte.totalSueldos)}</p>
            </div>
            <div className="rounded-lg border border-gray-200 bg-white p-4 shadow-sm">
              <p className="text-sm text-gray-600">Incidencia de sueldos sobre facturación</p>
              <p className="text-2xl font-bold text-black">{reporte.incidenciaAnual}%</p>
            </div>
          </div>

          <div className="rounded-lg border border-gray-200 bg-white p-4 shadow-sm">
            <h3 className="mb-4 text-lg font-semibold text-gray-900">Facturado y sueldos por mes</h3>
            {hayDatos ? (
              <div className="h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={reporte.meses} margin={{ top: 5, right: 20, left: 10, bottom: 5 }} barGap={2}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" vertical={false} />
                    <XAxis dataKey="nombre" stroke="#6b7280" fontSize={12} />
                    <YAxis stroke="#6b7280" fontSize={12} tickFormatter={abreviado} />
                    <Tooltip
                      cursor={{ fill: "rgba(0,0,0,0.04)" }}
                      formatter={(value, name) => [dinero(Number(value ?? 0)), String(name)]}
                      labelFormatter={(label, payload) => {
                        const inc = (payload?.[0]?.payload as { incidencia?: number } | undefined)?.incidencia;
                        return `${String(label)}${inc ? ` · incidencia ${inc}%` : ""}`;
                      }}
                    />
                    <Legend />
                    <Bar dataKey="facturado" name="Facturado" fill={COLOR_FACTURADO} radius={[4, 4, 0, 0]} maxBarSize={28} />
                    <Bar dataKey="sueldos" name="Sueldos" fill={COLOR_SUELDOS} radius={[4, 4, 0, 0]} maxBarSize={28} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <p className="py-12 text-center text-gray-500">No hay liquidaciones confirmadas ni viajes finalizados en {anio}</p>
            )}
          </div>

          <div className="rounded-lg border border-gray-200 bg-white shadow-sm">
            <div className="flex items-center justify-between p-4">
              <h3 className="text-lg font-semibold text-gray-900">Detalle mensual</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200 text-sm">
                <thead className="bg-gray-50 text-left text-xs uppercase text-gray-600">
                  <tr>
                    <th className="px-4 py-2">Mes</th>
                    <th className="px-4 py-2 text-right">Facturado</th>
                    <th className="px-4 py-2 text-right">Sueldos (neto)</th>
                    <th className="px-4 py-2 text-right">Descuentos</th>
                    <th className="px-4 py-2 text-right">Margen</th>
                    <th className="px-4 py-2 text-right">Incidencia</th>
                    <th className="px-4 py-2 text-right">Liquidaciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {reporte.meses.map((m) => (
                    <tr key={m.mes}>
                      <td className="px-4 py-1.5">{MESES[m.mes - 1]}</td>
                      <td className="px-4 py-1.5 text-right">{dinero(m.facturado)}</td>
                      <td className="px-4 py-1.5 text-right">{dinero(m.sueldos)}</td>
                      <td className="px-4 py-1.5 text-right">{dinero(m.descuentos)}</td>
                      <td className="px-4 py-1.5 text-right">{dinero(m.margen)}</td>
                      <td className="px-4 py-1.5 text-right">{m.incidencia}%</td>
                      <td className="px-4 py-1.5 text-right">{m.liquidaciones}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="rounded-lg border border-gray-200 bg-white shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2 p-4">
              <h3 className="text-lg font-semibold text-gray-900">Sueldos por chofer</h3>
              <select value={mes} onChange={(e) => setMes(Number(e.target.value))} className="rounded border border-gray-300 px-3 py-1.5 text-sm">
                <option value={0}>Todo el año</option>
                {MESES.map((m, i) => (
                  <option key={m} value={i + 1}>
                    {m}
                  </option>
                ))}
              </select>
            </div>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200 text-sm">
                <thead className="bg-gray-50 text-left text-xs uppercase text-gray-600">
                  <tr>
                    <th className="px-4 py-2">Chofer</th>
                    <th className="px-4 py-2 text-right">Viajes</th>
                    <th className="px-4 py-2 text-right">Facturado</th>
                    <th className="px-4 py-2 text-right">Bruto</th>
                    <th className="px-4 py-2 text-right">Adicionales</th>
                    <th className="px-4 py-2 text-right">Descuentos</th>
                    <th className="px-4 py-2 text-right">Neto</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {porChofer.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="px-4 py-6 text-center text-gray-500">Sin liquidaciones confirmadas en el período</td>
                    </tr>
                  ) : (
                    porChofer.map((c) => (
                      <tr key={c.chofer}>
                        <td className="px-4 py-1.5 font-medium">{c.chofer}</td>
                        <td className="px-4 py-1.5 text-right">{c.viajes}</td>
                        <td className="px-4 py-1.5 text-right">{dinero(c.facturado)}</td>
                        <td className="px-4 py-1.5 text-right">{dinero(c.bruto)}</td>
                        <td className="px-4 py-1.5 text-right">{dinero(c.adicionales)}</td>
                        <td className="px-4 py-1.5 text-right">{dinero(c.descuentos)}</td>
                        <td className="px-4 py-1.5 text-right font-semibold">{dinero(c.neto)}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ReporteSueldosPage;
