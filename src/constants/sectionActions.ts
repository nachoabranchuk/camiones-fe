/**
 * Nombres de acción (parte después del punto en "Modulo.NombreAccion")
 * que otorgan acceso a cada sección/página.
 * Si el usuario tiene al menos una de estas acciones, puede ver la pestaña y entrar a la ruta.
 */
export const SECTION_ACTIONS: Record<string, string[]> = {
  // Seguridad
  Modulos: ["Ver Modulos", "Crear Modulo", "Editar Modulo", "Eliminar Modulo"],
  Formularios: [
    "Ver Formularios",
    "Crear Formulario",
    "Editar Formulario",
    "Eliminar Formulario",
  ],
  Acciones: ["Ver Acciones"],
  Grupos: ["Ver Grupos", "Crear Grupo", "Editar Grupo", "Eliminar Grupo"],
  Usuarios: [
    "Ver Usuarios",
    "Crear Usuario",
    "Editar Usuario",
    "Eliminar Usuario",
  ],

  // Operaciones
  Viajes: [
    "Ver Viajes",
    "Registrar Viaje",
    "Editar Viaje",
    "Finalizar Viaje",
    "Eliminar Viaje",
  ],
  Choferes: [
    "Ver Choferes",
    "Crear Chofer",
    "Editar Chofer",
    "Eliminar Chofer",
  ],
  Camiones: [
    "Ver Camiones",
    "Crear Camion",
    "Editar Camion",
    "Eliminar Camion",
  ],
  Marcas: [
    "Ver Marcas",
    "Crear Marca",
    "Editar Marca",
    "Eliminar Marca",
  ],
  "Tipos de Carga": [
    "Ver Tipos de Carga",
    "Crear Tipo de Carga",
    "Editar Tipo de Carga",
    "Eliminar Tipo de Carga",
  ],
  Ubicaciones: [
    "Ver Ubicaciones",
    "Crear Ubicacion",
    "Editar Ubicacion",
    "Eliminar Ubicacion",
  ],
  // Reportes
  Reportes: ["Ver Reportes"],
  "Reporte Sueldos": ["Ver Reportes"],

  // Sueldos (Trabajo de Diploma)
  Sueldos: [
    "Ver Liquidaciones",
    "Calcular Sueldos",
    "Confirmar Liquidacion",
    "Pagar Liquidacion",
    "Anular Liquidacion",
  ],
  Conceptos: [
    "Ver Conceptos",
    "Crear Concepto",
    "Editar Concepto",
    "Eliminar Concepto",
  ],

  // Seguridad: auditoría y resguardo
  Auditoria: ["Ver Auditoria"],
  Resguardo: ["Realizar Resguardo", "Restaurar Resguardo"],
};

/** Extrae el nombre de la acción (parte después del último punto) */
export function getActionName(accionCompleta: string): string {
  const idx = accionCompleta.lastIndexOf(".");
  return idx >= 0 ? accionCompleta.slice(idx + 1).trim() : accionCompleta.trim();
}
