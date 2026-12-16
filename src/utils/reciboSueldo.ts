import { jsPDF } from "jspdf";
import type { Liquidacion } from "../types";
import { dinero, fechaCorta, fechaHora, periodo } from "./formato";

const MODO: Record<string, string> = {
  MONTO_FIJO: "Monto fijo",
  PORCENTAJE_BRUTO: "% del bruto",
  COMBUSTIBLE: "Combustible",
};

/** Genera y descarga el recibo de sueldo de una liquidación en PDF */
export function descargarReciboSueldo(liq: Liquidacion) {
  const doc = new jsPDF();
  const ancho = doc.internal.pageSize.getWidth();
  let y = 18;

  const linea = () => {
    doc.setDrawColor(180);
    doc.line(14, y, ancho - 14, y);
    y += 6;
  };
  const fila = (izq: string, der: string, negrita = false) => {
    if (y > 275) {
      doc.addPage();
      y = 18;
    }
    doc.setFont("helvetica", negrita ? "bold" : "normal");
    doc.text(izq, 14, y);
    doc.text(der, ancho - 14, y, { align: "right" });
    y += 6;
  };

  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  doc.setTextColor(154, 0, 0);
  doc.text("La Gringa Transportes SRL", 14, y);
  doc.setFontSize(11);
  doc.setTextColor(0);
  doc.text("Recibo de sueldo - TruckNet", ancho - 14, y, { align: "right" });
  y += 10;

  doc.setFontSize(10);
  fila(`Chofer: ${liq.chofer.apellido}, ${liq.chofer.nombre}`, `DNI: ${liq.chofer.dni}`);
  fila(`Período: ${periodo(liq.anio, liq.mes)}`, `Estado: ${liq.estado}`);
  fila(`Comisión: ${liq.porcentajeComision}% del valor de cada viaje`, `N° ${liq.id.slice(0, 8).toUpperCase()}`);
  linea();

  fila("Viajes finalizados", "Valor / Comisión", true);
  for (const d of liq.viajes) {
    const v = d.viaje;
    const tramo = v.origen && v.destino ? ` ${v.origen.nombre} - ${v.destino.nombre}` : "";
    fila(`${fechaCorta(v.fecha)}${tramo}`, `${dinero(d.valorViaje)} / ${dinero(d.comision)}`);
  }
  fila(`Total facturado (${liq.viajes.length} viajes)`, dinero(liq.totalViajes));
  fila("Sueldo bruto (comisiones)", dinero(liq.bruto), true);
  linea();

  const adicionales = liq.conceptos.filter((c) => c.concepto.tipo === "ADICIONAL");
  const descuentos = liq.conceptos.filter((c) => c.concepto.tipo === "DESCUENTO");
  const detalle = (c: Liquidacion["conceptos"][number]) => {
    const extra =
      c.concepto.modoCalculo === "COMBUSTIBLE"
        ? ` (${c.litros} l x ${dinero(c.precioLitro)})`
        : c.concepto.modoCalculo === "PORCENTAJE_BRUTO"
          ? ` (${c.valor}%)`
          : "";
    return `${c.concepto.nombre}${extra}${c.descripcion ? ` - ${c.descripcion}` : ""}`;
  };
  if (adicionales.length) {
    fila("Adicionales", "", true);
    adicionales.forEach((c) => fila(`  ${detalle(c)}`, `+ ${dinero(c.monto)}`));
  }
  if (descuentos.length) {
    fila("Descuentos", "", true);
    descuentos.forEach((c) => fila(`  ${detalle(c)}`, `- ${dinero(c.monto)}`));
  }
  if (!liq.conceptos.length) fila("Sin adicionales ni descuentos", "");
  linea();

  doc.setFontSize(12);
  fila("NETO A COBRAR", dinero(liq.neto), true);
  doc.setFontSize(9);
  y += 4;
  if (liq.fechaConfirmacion) fila(`Confirmada: ${fechaHora(liq.fechaConfirmacion)}`, "");
  if (liq.fechaPago) fila(`Pagada: ${fechaHora(liq.fechaPago)}`, "");
  if (liq.motivoAnulacion) fila(`Anulada. Motivo: ${liq.motivoAnulacion}`, "");

  y = Math.max(y + 20, 250);
  doc.line(14, y, 80, y);
  doc.line(ancho - 80, y, ancho - 14, y);
  y += 5;
  doc.text("Firma del empleador", 14, y);
  doc.text("Firma del chofer", ancho - 14, y, { align: "right" });

  doc.save(`recibo_${liq.chofer.apellido}_${liq.anio}-${String(liq.mes).padStart(2, "0")}.pdf`);
}

export { MODO as NOMBRE_MODO };
