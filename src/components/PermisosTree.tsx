import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronDown, ChevronRight } from "lucide-react";
import type { Formulario } from "../types";

/** Clave de un permiso: "formularioId-accionId" */
export const clavePermiso = (formularioId: number, accionId: number) =>
  `${formularioId}-${accionId}`;

interface PermisosTreeProps {
  formularios: Formulario[];
  seleccionados: Set<string>;
  onChange: (nuevos: Set<string>) => void;
  disabled?: boolean;
}

/** Checkbox que puede quedar "a medias" cuando el formulario tiene solo algunas acciones marcadas */
const CheckboxTriestado = ({
  checked,
  indeterminate,
  disabled,
  onChange,
  label,
}: {
  checked: boolean;
  indeterminate: boolean;
  disabled?: boolean;
  onChange: () => void;
  label: string;
}) => {
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (ref.current) ref.current.indeterminate = indeterminate;
  }, [indeterminate]);
  return (
    <input
      ref={ref}
      type="checkbox"
      aria-label={label}
      checked={checked}
      disabled={disabled}
      onChange={onChange}
      className="rounded border-gray-300 text-brandRed focus:ring-brandRed disabled:opacity-60"
    />
  );
};

/**
 * Árbol Módulo > Formulario > Acciones.
 * Marcar un formulario asigna todas sus acciones; desplegándolo se pueden elegir acciones sueltas.
 */
const PermisosTree = ({
  formularios,
  seleccionados,
  onChange,
  disabled,
}: PermisosTreeProps) => {
  const [abiertos, setAbiertos] = useState<Set<number>>(new Set());
  const [filtro, setFiltro] = useState("");

  const porModulo = useMemo(() => {
    const q = filtro.trim().toLowerCase();
    const grupos = new Map<string, Formulario[]>();
    formularios
      .filter(
        (f) =>
          !q ||
          f.nombre.toLowerCase().includes(q) ||
          (f.acciones ?? []).some((a) => a.nombre.toLowerCase().includes(q)),
      )
      .forEach((f) => {
        const modulo = f.modulo?.nombre ?? "Sin módulo";
        grupos.set(modulo, [...(grupos.get(modulo) ?? []), f]);
      });
    return Array.from(grupos.entries());
  }, [formularios, filtro]);

  const toggleAbierto = (id: number) => {
    const nuevos = new Set(abiertos);
    if (nuevos.has(id)) nuevos.delete(id);
    else nuevos.add(id);
    setAbiertos(nuevos);
  };

  const toggleFormulario = (f: Formulario) => {
    const acciones = f.acciones ?? [];
    const todas = acciones.every((a) => seleccionados.has(clavePermiso(f.id, a.id)));
    const nuevos = new Set(seleccionados);
    acciones.forEach((a) => {
      const k = clavePermiso(f.id, a.id);
      if (todas) nuevos.delete(k);
      else nuevos.add(k);
    });
    onChange(nuevos);
  };

  const toggleAccion = (formularioId: number, accionId: number) => {
    const nuevos = new Set(seleccionados);
    const k = clavePermiso(formularioId, accionId);
    if (nuevos.has(k)) nuevos.delete(k);
    else nuevos.add(k);
    onChange(nuevos);
  };

  return (
    <div>
      <input
        type="text"
        placeholder="Buscar formulario o acción..."
        value={filtro}
        onChange={(e) => setFiltro(e.target.value)}
        className="mb-2 w-full border border-gray-300 rounded px-3 py-1.5 text-sm"
      />
      <div className="max-h-80 overflow-y-auto border border-gray-300 rounded-md p-2">
        {porModulo.length === 0 && (
          <p className="text-sm text-gray-500">No hay formularios</p>
        )}
        {porModulo.map(([modulo, forms]) => (
          <div key={modulo} className="mb-2">
            <p className="text-xs font-semibold uppercase text-gray-500 mb-1">
              {modulo}
            </p>
            {forms.map((f) => {
              const acciones = f.acciones ?? [];
              const marcadas = acciones.filter((a) =>
                seleccionados.has(clavePermiso(f.id, a.id)),
              ).length;
              const abierto = abiertos.has(f.id) || filtro.trim() !== "";
              return (
                <div key={f.id} className="ml-1">
                  <div className="flex items-center gap-2 py-1">
                    <button
                      type="button"
                      onClick={() => toggleAbierto(f.id)}
                      className="text-gray-500 hover:text-gray-800"
                      aria-label={abierto ? "Ocultar acciones" : "Ver acciones"}
                    >
                      {abierto ? (
                        <ChevronDown className="w-4 h-4" />
                      ) : (
                        <ChevronRight className="w-4 h-4" />
                      )}
                    </button>
                    <CheckboxTriestado
                      label={`Formulario ${f.nombre} completo`}
                      checked={acciones.length > 0 && marcadas === acciones.length}
                      indeterminate={marcadas > 0 && marcadas < acciones.length}
                      disabled={disabled || acciones.length === 0}
                      onChange={() => toggleFormulario(f)}
                    />
                    <span
                      className="text-sm text-gray-800 cursor-pointer"
                      onClick={() => toggleAbierto(f.id)}
                    >
                      {f.nombre}
                    </span>
                    <span className="text-xs text-gray-500">
                      {marcadas}/{acciones.length}
                    </span>
                  </div>
                  {abierto && (
                    <div className="ml-12 border-l border-gray-200 pl-3">
                      {acciones.map((a) => (
                        <label key={a.id} className="flex items-center gap-2 py-0.5">
                          <input
                            type="checkbox"
                            checked={seleccionados.has(clavePermiso(f.id, a.id))}
                            disabled={disabled}
                            onChange={() => toggleAccion(f.id, a.id)}
                            className="rounded border-gray-300 text-brandRed focus:ring-brandRed disabled:opacity-60"
                          />
                          <span className="text-sm text-gray-700">{a.nombre}</span>
                        </label>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        ))}
      </div>
      <p className="mt-1 text-xs text-gray-500">
        Marcá el formulario para darle todas sus acciones, o desplegalo para elegir acciones sueltas.
      </p>
    </div>
  );
};

export default PermisosTree;
