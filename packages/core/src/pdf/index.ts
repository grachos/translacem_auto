import type { ResultadoConciliacion } from '../motor/index.js';

/** Datos para el reporte de legalización. */
export interface DatosReporte {
  cliente: string;
  motonave: string;
  conciliacion: ResultadoConciliacion;
  fecha: string;
}

/**
 * Genera el reporte de legalización en PDF (vía Playwright HTML→PDF, reutilizando Chromium).
 * TODO (Etapa reporte).
 */
export async function generarReporteLegalizacion(_datos: DatosReporte): Promise<Uint8Array> {
  throw new Error('No implementado aún (Etapa de reporte PDF).');
}
