import { z } from 'zod';

/**
 * Cliente REAL que factura Translacem (Nutresa, Operlog, Portrade, Noel, Molinos…).
 * Es un CATÁLOGO configurable; NO se deduce del Excel: la columna "Cliente" del Excel
 * trae el dueño de la carga / generador, no el cliente que paga.
 * Ver docs/etapa1-mapeo-fuentes.md.
 */
export const clienteSchema = z.object({
  id: z.string(),
  nombre: z.string().min(1),
  /** Regla de facturación del cliente: paga cargue, descargue o mixto. */
  reglaMovimiento: z.enum(['cargue', 'descargue', 'mixto']).optional(),
  /** Usuario de Silogtran (las credenciales se guardan cifradas aparte, nunca aquí). */
  silogtranUsuario: z.string().optional(),
  /** Plantillas de mapeo asociadas (1 cliente → N plantillas). */
  plantillaIds: z.array(z.string()).default([]),
});
export type Cliente = z.infer<typeof clienteSchema>;
