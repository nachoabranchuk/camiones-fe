import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronDown, X } from "lucide-react";

export interface SearchableOption {
  value: string;
  label: string;
  /** Texto secundario que también se usa para buscar (ej. DNI, marca, provincia) */
  detalle?: string;
}

interface SearchableSelectProps {
  options: SearchableOption[];
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  required?: boolean;
  /** Texto de la opción vacía (ej. "Todos"). Si se indica, se puede limpiar la selección. */
  emptyLabel?: string;
  className?: string;
  size?: "sm" | "md";
  id?: string;
}

const normalizar = (texto: string) =>
  texto
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "");

/**
 * Select con buscador: se escribe para filtrar y se elige con el mouse o con las flechas + Enter.
 * Pensado para listas largas (50 camiones, 50 choferes, etc.).
 */
const SearchableSelect = ({
  options,
  value,
  onChange,
  placeholder = "Buscar...",
  required,
  emptyLabel,
  className = "",
  size = "md",
  id,
}: SearchableSelectProps) => {
  const [abierto, setAbierto] = useState(false);
  const [busqueda, setBusqueda] = useState("");
  const [resaltado, setResaltado] = useState(0);
  const contenedorRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const seleccionada = options.find((o) => o.value === value);

  const filtradas = useMemo(() => {
    const q = normalizar(busqueda.trim());
    if (!q) return options;
    return options.filter((o) =>
      normalizar(`${o.label} ${o.detalle ?? ""}`).includes(q),
    );
  }, [options, busqueda]);

  useEffect(() => {
    const cerrar = (e: MouseEvent) => {
      if (!contenedorRef.current?.contains(e.target as Node)) {
        setAbierto(false);
        setBusqueda("");
      }
    };
    document.addEventListener("mousedown", cerrar);
    return () => document.removeEventListener("mousedown", cerrar);
  }, []);

  useEffect(() => {
    setResaltado(0);
  }, [busqueda, abierto]);

  const elegir = (opcion: SearchableOption | null) => {
    onChange(opcion ? opcion.value : "");
    setAbierto(false);
    setBusqueda("");
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setAbierto(true);
      setResaltado((i) => Math.min(i + 1, filtradas.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setResaltado((i) => Math.max(i - 1, 0));
    } else if (e.key === "Enter") {
      if (abierto && filtradas[resaltado]) {
        e.preventDefault();
        elegir(filtradas[resaltado]);
      }
    } else if (e.key === "Escape") {
      setAbierto(false);
      setBusqueda("");
    }
  };

  const padding = size === "sm" ? "px-2 py-1 text-sm" : "px-3 py-2";

  return (
    <div ref={contenedorRef} className={`relative ${className}`}>
      <div
        className={`flex items-center w-full border border-gray-300 rounded bg-white ${padding} focus-within:ring-1 focus-within:ring-brandRed`}
        onClick={() => {
          setAbierto(true);
          inputRef.current?.focus();
        }}
      >
        <input
          id={id}
          ref={inputRef}
          type="text"
          className="flex-1 min-w-0 outline-none bg-transparent"
          placeholder={seleccionada ? seleccionada.label : emptyLabel ?? placeholder}
          value={abierto ? busqueda : seleccionada?.label ?? ""}
          onChange={(e) => {
            setBusqueda(e.target.value);
            setAbierto(true);
          }}
          onFocus={() => setAbierto(true)}
          onKeyDown={onKeyDown}
          autoComplete="off"
        />
        {emptyLabel && value && (
          <button
            type="button"
            className="text-gray-400 hover:text-gray-600 mr-1"
            onClick={(e) => {
              e.stopPropagation();
              elegir(null);
            }}
            aria-label="Limpiar selección"
          >
            <X className="w-4 h-4" />
          </button>
        )}
        <ChevronDown className="w-4 h-4 text-gray-400 flex-shrink-0" />
      </div>

      {/* Input oculto para que el formulario valide "required" */}
      {required && (
        <input
          tabIndex={-1}
          aria-hidden="true"
          className="absolute opacity-0 pointer-events-none h-0 w-0 bottom-0 left-4"
          value={value}
          onChange={() => undefined}
          required
        />
      )}

      {abierto && (
        <ul className="absolute z-50 mt-1 w-full max-h-60 overflow-auto bg-white border border-gray-200 rounded shadow-lg">
          {emptyLabel && (
            <li
              className="px-3 py-2 text-sm text-gray-500 cursor-pointer hover:bg-gray-100"
              onMouseDown={(e) => {
                e.preventDefault();
                elegir(null);
              }}
            >
              {emptyLabel}
            </li>
          )}
          {filtradas.length === 0 ? (
            <li className="px-3 py-2 text-sm text-gray-500">Sin resultados</li>
          ) : (
            filtradas.map((o, i) => (
              <li
                key={o.value}
                className={`px-3 py-2 text-sm cursor-pointer ${
                  i === resaltado ? "bg-gray-100" : ""
                } ${o.value === value ? "font-semibold" : ""}`}
                onMouseEnter={() => setResaltado(i)}
                onMouseDown={(e) => {
                  e.preventDefault();
                  elegir(o);
                }}
              >
                {o.label}
                {o.detalle && (
                  <span className="ml-2 text-xs text-gray-500">{o.detalle}</span>
                )}
              </li>
            ))
          )}
        </ul>
      )}
    </div>
  );
};

export default SearchableSelect;
