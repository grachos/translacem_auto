import { z } from 'zod';

/**
 * Modelo canónico de datos — destino del mapeo del Excel del cliente.
 * Cada cliente manda formatos distintos; el wizard mapea sus columnas a estos campos.
 * Ver docs/etapa1-mapeo-fuentes.md.
 */

/** Unidad de peso tal como viene en el Excel (se normaliza a toneladas internamente). */
export const pesoUnitSchema = z.enum(['kg', 'ton']);
export type PesoUnit = z.infer<typeof pesoUnitSchema>;

/** Tipo de movimiento portuario (varía por cliente: cargue/descargue/costado buque). */
export const tipoMovimientoSchema = z.enum(['cargue', 'descargue', 'costado_buque', 'otro']);
export type TipoMovimiento = z.infer<typeof tipoMovimientoSchema>;

/**
 * Un viaje ya NORMALIZADO tras aplicar una plantilla de mapeo sobre una hoja.
 * El peso siempre queda en toneladas, sin importar la unidad original del archivo.
 * `duenoCarga` es lo que trae la columna "Cliente" del Excel (Mongaru, Nitrocaribe, Noel…),
 * NO el cliente real que factura Translacem (ese se elige del catálogo).
 */
export const viajeNormalizadoSchema = z.object({
  placa: z.string().min(1),
  pesoTon: z.number().nonnegative(),
  tiquete: z.string().optional(),
  duenoCarga: z.string().optional(),
  motonave: z.string().optional(),
  producto: z.string().optional(),
  bl: z.string().optional(),
  fecha: z.string().optional(),
  tipoMovimiento: tipoMovimientoSchema.optional(),
  valorViaje: z.number().optional(),
});
export type ViajeNormalizado = z.infer<typeof viajeNormalizadoSchema>;

/** Campos canónicos que el usuario puede mapear desde una columna del Excel. */
export const CAMPOS_CANONICOS = [
  'placa',
  'peso',
  'tiquete',
  'duenoCarga',
  'motonave',
  'producto',
  'bl',
  'fecha',
  'tipoMovimiento',
  'valorViaje',
  'tarifa',
] as const;
export type CampoCanonico = (typeof CAMPOS_CANONICOS)[number];
