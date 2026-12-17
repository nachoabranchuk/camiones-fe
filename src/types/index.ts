export interface Modulo {
  id: number;
  nombre: string;
  formularios?: Formulario[];
}

export interface Formulario {
  id: number;
  nombre: string;
  modulo?: Modulo;
  acciones?: Accion[];
}

export interface Accion {
  id: number;
  nombre: string;
  formularios?: Array<{ id: number; nombre: string }>;
}

export interface Grupo {
  id: number;
  nombre: string;
  estaActivo: boolean;
  usuarios?: User[];
  /** Formularios en los que el grupo tiene al menos una acción (completo = todas) */
  formularios?: Array<{ id: number; nombre: string; completo?: boolean }>;
  /** Acciones puntuales asignadas al grupo */
  permisos?: GrupoPermiso[];
  gruposPadres?: Grupo[];
  gruposHijos?: Grupo[];
}

export interface GrupoPermiso {
  formularioId: number;
  formulario?: string;
  accionId: number;
  accion?: string;
}

export interface User {
  id: number;
  nombre: string;
  apellido: string;
  correo: string;
  telefono: string;
  estaActivo: boolean;
  grupos?: Array<{
    id: number;
    nombre: string;
    estaActivo: boolean;
  }>;
}

export interface CreateModuloDto {
  nombre: string;
  /** IDs de formularios a asignar a este módulo (opcional) */
  formularioIds?: number[];
}

export interface UpdateModuloDto {
  nombre: string;
  /** IDs de formularios asignados a este módulo (opcional) */
  formularioIds?: number[];
}

export interface CreateFormularioDto {
  nombre: string;
  moduloId: number;
  accionesIds?: number[];
}

export interface UpdateFormularioDto {
  nombre: string;
  moduloId: number;
  accionesIds?: number[];
}

export interface CreateAccionDto {
  nombre: string;
  formulariosIds?: number[];
}

export interface UpdateAccionDto {
  nombre?: string;
  formulariosIds?: number[];
}

export interface CreateGrupoDto {
  nombre: string;
  estaActivo?: boolean;
  permisos?: Array<{ formularioId: number; accionId: number }>;
}

export interface UpdateGrupoDto {
  nombre: string;
  estaActivo?: boolean;
  permisos?: Array<{ formularioId: number; accionId: number }>;
}

export interface CreateUserDto {
  nombre: string;
  apellido: string;
  correo: string;
  contrasena: string;
  telefono: string;
  estaActivo?: boolean;
  gruposIds?: number[];
}

export interface UpdateUserDto {
  nombre: string;
  apellido: string;
  correo: string;
  telefono: string;
  estaActivo?: boolean;
  gruposIds?: number[];
}

// --- Operaciones: Marcas, Tipos Carga, Choferes, Camiones, Viajes ---

export type UnidadMedida =
  | "KG"
  | "TONELADAS"
  | "LITROS"
  | "METROS_CUBICOS"
  | "METROS_CUADRADOS"
  | "UNIDADES"
  | "CONTENEDOR"
  | "OTRO";

export type EstadoViaje =
  | "PENDIENTE"
  | "EN_CURSO"
  | "FINALIZADO"
  | "CANCELADO";

export interface Marca {
  id: string;
  nombre: string;
  activo: boolean;
}

export interface TipoCarga {
  id: string;
  nombre: string;
  unidadMedida: UnidadMedida;
  activo: boolean;
}

export interface Ubicacion {
  id: string;
  nombre: string;
  provincia: string | null;
  activo: boolean;
}

export interface CreateUbicacionDto {
  nombre: string;
  provincia?: string;
  activo?: boolean;
}
export interface UpdateUbicacionDto {
  nombre?: string;
  provincia?: string;
  activo?: boolean;
}

export interface Chofer {
  id: string;
  nombre: string;
  apellido: string;
  dni: string;
  telefono: string;
  email: string | null;
  /** % del valor de cada viaje finalizado que cobra el chofer */
  porcentajeComision: number;
  activo: boolean;
}

export interface Camion {
  id: string;
  patente: string;
  anio: number;
  modelo: string;
  marcaId?: string;
  marca?: Marca;
  activo: boolean;
}

export interface Viaje {
  id: string;
  fecha: string;
  origen: Ubicacion;
  destino: Ubicacion;
  choferId?: string;
  chofer?: Chofer;
  camionId?: string;
  camion?: Camion;
  tipoCargaId?: string;
  tipoCarga?: TipoCarga;
  kilometrosEstimados: number;
  pesoEstimado: number;
  pesoFinal: number | null;
  valor: number;
  valorTotal?: number;
  estado: EstadoViaje;
}

export interface DashboardReportes {
  totalViajes: number;
  totalFacturado: number;
  viajesEnCurso: number;
  viajesPendientes: number;
  viajesCancelados: number;
}

export interface ReportesFilters {
  fechaDesde?: string;
  fechaHasta?: string;
  choferId?: string;
  estado?: EstadoViaje | "";
  tipoCargaId?: string;
}

export interface ReportesKpis {
  totalFacturado: number;
  totalViajes: number;
  promedioPorViaje: number;
  kilometrosTotales: number;
  pesoTotal: number;
}

export interface FacturacionMensualItem {
  mes: string;
  total: number;
}

export interface ViajesPorEstadoItem {
  estado: string;
  cantidad: number;
}

export interface FacturacionPorChoferItem {
  chofer: string;
  total: number;
}

export interface ViajesPorTipoCargaItem {
  tipoCarga: string;
  cantidad: number;
}

export interface RendimientoKm {
  valorPorKm: number;
}

export interface CreateMarcaDto {
  nombre: string;
  activo?: boolean;
}
export interface UpdateMarcaDto {
  nombre?: string;
  activo?: boolean;
}

export interface CreateTipoCargaDto {
  nombre: string;
  unidadMedida: UnidadMedida;
  activo?: boolean;
}
export interface UpdateTipoCargaDto {
  nombre?: string;
  unidadMedida?: UnidadMedida;
  activo?: boolean;
}

export interface CreateChoferDto {
  nombre: string;
  apellido: string;
  dni: string;
  telefono: string;
  email?: string | null;
  porcentajeComision?: number;
  activo?: boolean;
}
export interface UpdateChoferDto {
  nombre?: string;
  apellido?: string;
  dni?: string;
  telefono?: string;
  email?: string | null;
  porcentajeComision?: number;
  activo?: boolean;
}

export interface CreateCamionDto {
  patente: string;
  anio: number;
  modelo: string;
  marcaId: string;
  activo?: boolean;
}
export interface UpdateCamionDto {
  patente?: string;
  anio?: number;
  modelo?: string;
  marcaId?: string;
  activo?: boolean;
}

export interface CreateViajeDto {
  fecha: string;
  origenId: string;
  destinoId: string;
  choferId: string;
  camionId: string;
  tipoCargaId: string;
  kilometrosEstimados: number;
  pesoEstimado: number;
  valor: number;
}
export interface UpdateViajeDto {
  fecha?: string;
  origenId?: string;
  destinoId?: string;
  choferId?: string;
  camionId?: string;
  tipoCargaId?: string;
  kilometrosEstimados?: number;
  pesoEstimado?: number;
  valor?: number;
}
export interface FinalizarViajeDto {
  pesoFinal: number;
}

// ---- Trabajo de Diploma: Calcular sueldos ----
export type TipoConcepto = "ADICIONAL" | "DESCUENTO";
export type ModoCalculo = "MONTO_FIJO" | "PORCENTAJE_BRUTO" | "COMBUSTIBLE";
export type EstadoLiquidacion = "BORRADOR" | "CONFIRMADA" | "PAGADA" | "ANULADA";

export interface Concepto {
  id: string;
  nombre: string;
  tipo: TipoConcepto;
  modoCalculo: ModoCalculo;
  activo: boolean;
}
export interface CreateConceptoDto {
  nombre: string;
  tipo: TipoConcepto;
  modoCalculo: ModoCalculo;
  activo?: boolean;
}
export type UpdateConceptoDto = Partial<CreateConceptoDto>;

/** Concepto que se aplica al calcular (lo que se manda al back) */
export interface ConceptoAplicado {
  conceptoId: string;
  descripcion?: string;
  valor?: number;
  litros?: number;
  precioLitro?: number;
}

export interface LiquidacionConceptoDetalle {
  concepto: Concepto;
  descripcion: string | null;
  valor: number | null;
  litros: number | null;
  precioLitro: number | null;
  monto: number;
}
export interface LiquidacionViajeDetalle {
  viaje: Viaje;
  valorViaje: number;
  comision: number;
}

/** Resultado del cálculo (previsualización o liquidación guardada) */
export interface CalculoLiquidacion {
  chofer: Chofer;
  anio: number;
  mes: number;
  porcentajeComision: number;
  viajes: LiquidacionViajeDetalle[];
  conceptos: LiquidacionConceptoDetalle[];
  totalViajes: number;
  bruto: number;
  totalAdicionales: number;
  totalDescuentos: number;
  neto: number;
}

export interface Liquidacion extends CalculoLiquidacion {
  id: string;
  estado: EstadoLiquidacion;
  fechaConfirmacion: string | null;
  fechaPago: string | null;
  motivoAnulacion: string | null;
  createdAt: string;
}

export interface CalcularLiquidacionDto {
  choferId: string;
  anio: number;
  mes: number;
  conceptos?: ConceptoAplicado[];
}

// ---- Auditoría ----
export interface AuditoriaSesion {
  id: string;
  usuarioId: number | null;
  correo: string;
  tipo: "LOGIN" | "LOGOUT" | "LOGIN_FALLIDO";
  ip: string | null;
  userAgent: string | null;
  fecha: string;
}
export interface AuditoriaLiquidacion {
  id: string;
  liquidacionId: string;
  accion: "INSERT" | "UPDATE" | "DELETE";
  valoresAnteriores: Record<string, unknown> | null;
  valoresNuevos: Record<string, unknown> | null;
  usuarioId: number | null;
  usuarioCorreo: string | null;
  fecha: string;
}
export interface AuditoriaResguardo {
  id: string;
  tipo: "RESGUARDO" | "RESTAURACION";
  archivo: string;
  tamanioBytes: string | null;
  exitoso: boolean;
  detalle: string | null;
  usuarioCorreo: string | null;
  fecha: string;
}

// ---- Resguardo ----
export interface ArchivoResguardo {
  archivo: string;
  tamanioBytes: number;
  fecha: string;
  /** Segunda copia (OneDrive / Google Drive) si está configurada en el back */
  copiaExterna?: { carpeta: string; ok: boolean; error?: string } | null;
  /** Huella SHA256 guardada junto al resguardo (null en resguardos viejos) */
  huella?: string | null;
  /** manual (desde el sistema o terminal), automatico (tarea programada) o pre-restauracion */
  origen?: "manual" | "automatico" | "pre-restauracion";
  /** Resguardos viejos eliminados por la política de retención */
  eliminadosPorRetencion?: number;
}

// ---- Reporte de sueldos ----
export interface CostoSueldosMes {
  mes: number;
  nombre: string;
  facturado: number;
  sueldos: number;
  descuentos: number;
  margen: number;
  incidencia: number;
  liquidaciones: number;
}
export interface CostoSueldosReporte {
  anio: number;
  meses: CostoSueldosMes[];
  totalFacturado: number;
  totalSueldos: number;
  incidenciaAnual: number;
}
export interface SueldoPorChofer {
  chofer: string;
  viajes: number;
  facturado: number;
  bruto: number;
  adicionales: number;
  descuentos: number;
  neto: number;
}
