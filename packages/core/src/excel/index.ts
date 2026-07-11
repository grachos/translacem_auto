import type { MappingTemplate } from '../mapping/template.js';
import type { ViajeNormalizado } from '../mapping/canonical.js';

/** Resultado de aplicar una plantilla de mapeo sobre un Excel. */
export interface ResultadoIngesta {
  viajes: ViajeNormalizado[];
  valorTotal: number;
  /** Filas de totales/subtotales descartadas del detalle. */
  filasExcluidas: number;
}

/** Info de una hoja para el wizard de mapeo. */
export interface HojaInfo {
  nombre: string;
  filas: number;
  columnas: number;
}

/**
 * Lista las hojas de un Excel para que el usuario elija cuál mapear
 * (cada hoja puede corresponder a un cliente distinto).
 * TODO (Etapa ingesta): implementar con exceljs.
 */
export async function listarHojas(_rutaArchivo: string): Promise<HojaInfo[]> {
  throw new Error('No implementado aún (Etapa de ingesta de Excel).');
}

/**
 * Lee un Excel aplicando una plantilla de mapeo y devuelve los viajes normalizados
 * (peso en toneladas) + el valor total según la estrategia configurada.
 * Debe: leer template.hoja, normalizar unidad kg→ton, excluir filas de totales,
 * y resolver el valor total según template.total.
 * TODO (Etapa ingesta): implementar con exceljs.
 */
export async function ingerirExcel(
  _rutaArchivo: string,
  _template: MappingTemplate,
): Promise<ResultadoIngesta> {
  throw new Error('No implementado aún (Etapa de ingesta de Excel).');
}
