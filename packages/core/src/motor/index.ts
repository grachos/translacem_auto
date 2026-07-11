import { z } from 'zod';

/**
 * Motor de conciliación — el cálculo central de la propuesta.
 */

export const resultadoConciliacionSchema = z.object({
  valorTotalExcel: z.number(),
  sumaManifiestos: z.number(),
  sumaAnticipos: z.number(),
  viajeAjuste: z.number(),
});
export type ResultadoConciliacion = z.infer<typeof resultadoConciliacionSchema>;

/**
 * Fórmula central:
 *   viaje_ajuste = valor_total_excel − (suma_manifiestos + suma_anticipos)
 *
 * `valorTotalExcel` = ingreso (tarifa del cliente, viene del Excel).
 * `sumaManifiestos` + `sumaAnticipos` = lo ya despachado/entregado (viene de Silogtran).
 *
 * PENDIENTE (Etapa Silogtran): modelar cómo entra el flete del transportador
 * (según config del camión 3S3/3S2/…) frente al ingreso del Excel.
 * Ver docs/etapa1-mapeo-fuentes.md → "DOS FLUJOS DE DINERO".
 */
export function calcularViajeAjuste(
  valorTotalExcel: number,
  sumaManifiestos: number,
  sumaAnticipos: number,
): ResultadoConciliacion {
  const viajeAjuste = valorTotalExcel - (sumaManifiestos + sumaAnticipos);
  return { valorTotalExcel, sumaManifiestos, sumaAnticipos, viajeAjuste };
}
