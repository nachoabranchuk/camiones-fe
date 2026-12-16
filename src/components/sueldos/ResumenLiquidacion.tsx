import type { CalculoLiquidacion } from "../../types";
import { dinero, fechaCorta } from "../../utils/formato";

/** Detalle de viajes, conceptos y totales de una liquidación (calculada o guardada) */
export default function ResumenLiquidacion({ calculo }: { calculo: CalculoLiquidacion }) {
  return (
    <div className="space-y-4">
      <div>
        <h4 className="text-sm font-semibold text-gray-900 mb-2">
          Viajes finalizados ({calculo.viajes.length}) · comisión {calculo.porcentajeComision}%
        </h4>
        <div className="max-h-56 overflow-y-auto rounded border border-gray-200">
          <table className="min-w-full text-sm">
            <thead className="bg-gray-50 text-left text-xs uppercase text-gray-600">
              <tr>
                <th className="px-3 py-2">Fecha</th>
                <th className="px-3 py-2">Recorrido</th>
                <th className="px-3 py-2 text-right">Valor del viaje</th>
                <th className="px-3 py-2 text-right">Comisión</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {calculo.viajes.map((d) => (
                <tr key={d.viaje.id}>
                  <td className="px-3 py-1.5">{fechaCorta(d.viaje.fecha)}</td>
                  <td className="px-3 py-1.5">
                    {d.viaje.origen?.nombre ?? "-"} → {d.viaje.destino?.nombre ?? "-"}
                  </td>
                  <td className="px-3 py-1.5 text-right">{dinero(d.valorViaje)}</td>
                  <td className="px-3 py-1.5 text-right">{dinero(d.comision)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {calculo.conceptos.length > 0 && (
        <div>
          <h4 className="text-sm font-semibold text-gray-900 mb-2">Adicionales y descuentos</h4>
          <ul className="divide-y divide-gray-200 rounded border border-gray-200 text-sm">
            {calculo.conceptos.map((c, i) => (
              <li key={i} className="flex justify-between px-3 py-1.5">
                <span>
                  {c.concepto.nombre}
                  {c.concepto.modoCalculo === "COMBUSTIBLE" && ` (${c.litros} l x ${dinero(c.precioLitro)})`}
                  {c.concepto.modoCalculo === "PORCENTAJE_BRUTO" && ` (${c.valor}% del bruto)`}
                  {c.descripcion && <span className="text-gray-500"> · {c.descripcion}</span>}
                </span>
                <span className={c.concepto.tipo === "ADICIONAL" ? "text-green-700" : "text-red-700"}>
                  {c.concepto.tipo === "ADICIONAL" ? "+ " : "- "}
                  {dinero(c.monto)}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <dl className="grid grid-cols-2 gap-x-6 gap-y-1 rounded bg-gray-50 p-3 text-sm sm:grid-cols-5">
        <div>
          <dt className="text-gray-600">Facturado</dt>
          <dd className="font-medium">{dinero(calculo.totalViajes)}</dd>
        </div>
        <div>
          <dt className="text-gray-600">Bruto</dt>
          <dd className="font-medium">{dinero(calculo.bruto)}</dd>
        </div>
        <div>
          <dt className="text-gray-600">Adicionales</dt>
          <dd className="font-medium text-green-700">+ {dinero(calculo.totalAdicionales)}</dd>
        </div>
        <div>
          <dt className="text-gray-600">Descuentos</dt>
          <dd className="font-medium text-red-700">- {dinero(calculo.totalDescuentos)}</dd>
        </div>
        <div>
          <dt className="text-gray-600">Neto a cobrar</dt>
          <dd className="text-lg font-bold text-black">{dinero(calculo.neto)}</dd>
        </div>
      </dl>
    </div>
  );
}
