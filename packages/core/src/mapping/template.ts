import { z } from 'zod';
import { pesoUnitSchema } from './canonical.js';

/**
 * Plantilla de mapeo: cómo leer el Excel de un cliente/formato concreto.
 * 1 cliente puede tener N plantillas (pueden aparecer formatos nuevos con el tiempo).
 */

/**
 * De dónde se obtiene el valor total a facturar (varía por formato de Excel):
 *  - cell:                 una celda concreta (ej. #1 KAPADOKYA → hoja FACTURACION, celda E2)
 *  - fila_totales_columna: valor en una fila de totales (ej. #2 TARSUS → fila 175)
 *  - suma_columna:         sumar una columna de detalle (ej. Σ TOTAL FLETE)
 *  - suma_peso_x_tarifa:   calcular Σ(peso) × tarifa fija
 */
export const totalStrategySchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('cell'), hoja: z.string(), celda: z.string() }),
  z.object({ kind: z.literal('fila_totales_columna'), columna: z.number().int().positive() }),
  z.object({ kind: z.literal('suma_columna'), columna: z.number().int().positive() }),
  z.object({ kind: z.literal('suma_peso_x_tarifa'), tarifa: z.number().positive() }),
]);
export type TotalStrategy = z.infer<typeof totalStrategySchema>;

/** Mapeo columna→campo canónico. Índices de columna 1-based (por posición, no por nombre). */
export const columnMapSchema = z.object({
  placa: z.number().int().positive(),
  peso: z.number().int().positive(),
  pesoUnit: pesoUnitSchema,
  tiquete: z.number().int().positive().optional(),
  duenoCarga: z.number().int().positive().optional(),
  motonave: z.number().int().positive().optional(),
  producto: z.number().int().positive().optional(),
  bl: z.number().int().positive().optional(),
  fecha: z.number().int().positive().optional(),
  tipoMovimiento: z.number().int().positive().optional(),
  valorViaje: z.number().int().positive().optional(),
  tarifa: z.number().int().positive().optional(),
});
export type ColumnMap = z.infer<typeof columnMapSchema>;

export const mappingTemplateSchema = z.object({
  id: z.string(),
  nombre: z.string(),
  clienteId: z.string(),
  /** Hoja a leer (cada hoja puede ser un cliente distinto → el usuario la elige). */
  hoja: z.string(),
  headerRow: z.number().int().positive().default(1),
  dataStartRow: z.number().int().positive().default(2),
  columnas: columnMapSchema,
  total: totalStrategySchema,
  /** Excluir filas de totales/subtotales del detalle (todos los formatos vistos las traen). */
  excluirFilasTotales: z.boolean().default(true),
});
export type MappingTemplate = z.infer<typeof mappingTemplateSchema>;
