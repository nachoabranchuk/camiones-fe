/** Helpers de formato compartidos por las pantallas de sueldos, auditoría y resguardo */

export const MESES = [
  "Enero",
  "Febrero",
  "Marzo",
  "Abril",
  "Mayo",
  "Junio",
  "Julio",
  "Agosto",
  "Septiembre",
  "Octubre",
  "Noviembre",
  "Diciembre",
];

export const nombreMes = (mes: number) => MESES[mes - 1] ?? String(mes);

export const periodo = (anio: number, mes: number) => `${nombreMes(mes)} ${anio}`;

export const dinero = (valor: number | string | null | undefined) =>
  `$ ${Number(valor ?? 0).toLocaleString("es-AR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

export const fechaHora = (valor: string | null | undefined) =>
  valor ? new Date(valor).toLocaleString("es-AR", { hour12: false }) : "-";

/** Fecha YYYY-MM-DD (de la base) a DD/MM/YYYY sin pasar por zona horaria */
export const fechaCorta = (valor: string | null | undefined) => {
  if (!valor) return "-";
  const [a, m, d] = valor.slice(0, 10).split("-");
  return `${d}/${m}/${a}`;
};

export const tamanio = (bytes: number | string | null | undefined) => {
  const b = Number(bytes ?? 0);
  if (b < 1024) return `${b} B`;
  if (b < 1024 * 1024) return `${(b / 1024).toFixed(1)} KB`;
  return `${(b / 1024 / 1024).toFixed(1)} MB`;
};

/** Mensaje de error que devuelve el back (Nest) o uno por defecto */
export const mensajeError = (err: unknown, porDefecto = "Ocurrió un error") => {
  const msg = (err as { response?: { data?: { message?: string | string[] } } })
    ?.response?.data?.message;
  return Array.isArray(msg) ? msg.join(", ") : msg ?? porDefecto;
};
