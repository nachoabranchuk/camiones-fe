import { Plus, Trash2 } from "lucide-react";
import type { Concepto, ConceptoAplicado } from "../../types";

interface ConceptosEditorProps {
  conceptos: Concepto[];
  value: ConceptoAplicado[];
  onChange: (value: ConceptoAplicado[]) => void;
}

const AYUDA: Record<string, string> = {
  MONTO_FIJO: "Monto en $",
  PORCENTAJE_BRUTO: "% del sueldo bruto",
  COMBUSTIBLE: "Litros de más x precio por litro",
};

const numero = (v: string) => (v === "" ? undefined : Number(v));

/**
 * Lista editable de adicionales y descuentos de una liquidación.
 * Cada concepto pide los datos que necesita su forma de cálculo (Strategy en el back).
 */
export default function ConceptosEditor({ conceptos, value, onChange }: ConceptosEditorProps) {
  const porId = new Map(conceptos.map((c) => [c.id, c]));

  const actualizar = (i: number, cambios: Partial<ConceptoAplicado>) =>
    onChange(value.map((item, j) => (j === i ? { ...item, ...cambios } : item)));

  const agregar = () => {
    const primero = conceptos[0];
    if (primero) onChange([...value, { conceptoId: primero.id }]);
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-2">
        <h4 className="text-sm font-semibold text-gray-900">Adicionales y descuentos</h4>
        <button
          type="button"
          onClick={agregar}
          disabled={!conceptos.length}
          className="inline-flex items-center gap-1 text-sm text-brandRed hover:text-brandRed-dark disabled:opacity-50"
        >
          <Plus className="w-4 h-4" aria-hidden="true" /> Agregar concepto
        </button>
      </div>
      {value.length === 0 ? (
        <p className="text-sm text-gray-500">Sin conceptos. El neto será igual al bruto.</p>
      ) : (
        <div className="space-y-2">
          {value.map((item, i) => {
            const c = porId.get(item.conceptoId);
            return (
              <div key={i} className="flex flex-wrap items-end gap-2 rounded border border-gray-200 p-2">
                <div className="min-w-[200px] flex-1">
                  <label className="block text-xs text-gray-600 mb-1">Concepto</label>
                  <select
                    value={item.conceptoId}
                    onChange={(e) => actualizar(i, { conceptoId: e.target.value, valor: undefined, litros: undefined, precioLitro: undefined })}
                    className="w-full border border-gray-300 rounded px-2 py-1 text-sm"
                  >
                    {conceptos.map((op) => (
                      <option key={op.id} value={op.id}>
                        {op.tipo === "ADICIONAL" ? "+ " : "- "}
                        {op.nombre}
                      </option>
                    ))}
                  </select>
                </div>
                {c?.modoCalculo === "COMBUSTIBLE" ? (
                  <>
                    <div className="w-28">
                      <label className="block text-xs text-gray-600 mb-1">Litros</label>
                      <input
                        type="number"
                        min={0}
                        step="0.01"
                        required
                        value={item.litros ?? ""}
                        onChange={(e) => actualizar(i, { litros: numero(e.target.value) })}
                        className="w-full border border-gray-300 rounded px-2 py-1 text-sm"
                      />
                    </div>
                    <div className="w-32">
                      <label className="block text-xs text-gray-600 mb-1">$ por litro</label>
                      <input
                        type="number"
                        min={0}
                        step="0.01"
                        required
                        value={item.precioLitro ?? ""}
                        onChange={(e) => actualizar(i, { precioLitro: numero(e.target.value) })}
                        className="w-full border border-gray-300 rounded px-2 py-1 text-sm"
                      />
                    </div>
                  </>
                ) : (
                  <div className="w-36">
                    <label className="block text-xs text-gray-600 mb-1">
                      {c?.modoCalculo === "PORCENTAJE_BRUTO" ? "Porcentaje (%)" : "Monto ($)"}
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={c?.modoCalculo === "PORCENTAJE_BRUTO" ? 100 : undefined}
                      step="0.01"
                      required
                      value={item.valor ?? ""}
                      onChange={(e) => actualizar(i, { valor: numero(e.target.value) })}
                      className="w-full border border-gray-300 rounded px-2 py-1 text-sm"
                    />
                  </div>
                )}
                <div className="min-w-[160px] flex-1">
                  <label className="block text-xs text-gray-600 mb-1">Detalle (opcional)</label>
                  <input
                    type="text"
                    maxLength={255}
                    value={item.descripcion ?? ""}
                    onChange={(e) => actualizar(i, { descripcion: e.target.value || undefined })}
                    className="w-full border border-gray-300 rounded px-2 py-1 text-sm"
                    placeholder={c ? AYUDA[c.modoCalculo] : ""}
                  />
                </div>
                <button
                  type="button"
                  onClick={() => onChange(value.filter((_, j) => j !== i))}
                  className="mb-1 text-red-600 hover:text-red-800"
                  aria-label="Quitar concepto"
                >
                  <Trash2 className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            );
          })}
        </div>
      )}
      <p className="mt-2 text-xs text-gray-500">
        Los descuentos no pueden superar el 20% del sueldo bruto.
      </p>
    </div>
  );
}
