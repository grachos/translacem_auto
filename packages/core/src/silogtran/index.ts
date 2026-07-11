/**
 * Cliente de scraping de Silogtran (Playwright).
 * Fuente de: manifiestos existentes, configuración del camión (3S3/3S2/3S…),
 * flete del transportador y % de anticipo. También crea el viaje de ajuste.
 * En escritorio (Electron) puede correr visible para resolver captcha/2FA.
 * TODO (Etapa Silogtran): implementar con Playwright tras definir el flujo del portal.
 */

/** Un manifiesto leído de Silogtran. */
export interface ManifiestoSilogtran {
  numeroInterno: string; // ej. MAN-121210590
  autorizacionRndc: string; // ej. 120093205
  placa: string;
  configCamion?: string; // ej. 3S
  valorTotalViaje: number;
  valorAnticipo: number;
}

/** Datos necesarios para despachar (crear manifiesto) una placa. */
export interface DatosDespachoPlaca {
  placa: string;
  configCamion: string; // 3S3, 3S2, 3S…
  fleteTransportador: number;
  pctAnticipo: number;
}

export interface CrearViajeAjusteInput {
  placa: string;
  valor: number;
  referenciaBuque: string;
}

export interface SilogtranScraper {
  buscarManifiestosPorPlaca(placa: string): Promise<ManifiestoSilogtran[]>;
  obtenerDatosDespacho(placa: string): Promise<DatosDespachoPlaca>;
  crearViajeAjuste(input: CrearViajeAjusteInput): Promise<{ ok: boolean; referencia?: string }>;
}
