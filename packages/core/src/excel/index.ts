import ExcelJS from 'exceljs';
import type { MappingTemplate, TotalStrategy } from '../mapping/template.js';
import type { TipoMovimiento, ViajeNormalizado } from '../mapping/canonical.js';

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
 * (cada hoja puede corresponder a un cliente distinto — ver docs/etapa1-mapeo-fuentes.md).
 */
export async function listarHojas(rutaArchivo: string): Promise<HojaInfo[]> {
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.readFile(rutaArchivo);
  return workbook.worksheets.map((ws) => ({
    nombre: ws.name,
    filas: ws.rowCount,
    columnas: ws.columnCount,
  }));
}

/** Busca una hoja por nombre, tolerando espacios extra (ej. "FACTURACION " con espacio final). */
function encontrarHoja(workbook: ExcelJS.Workbook, nombre: string): ExcelJS.Worksheet {
  const exacta = workbook.getWorksheet(nombre);
  if (exacta) return exacta;
  const objetivo = nombre.trim().toLowerCase();
  const porTrim = workbook.worksheets.find((ws) => ws.name.trim().toLowerCase() === objetivo);
  if (porTrim) return porTrim;
  throw new Error(`No se encontró la hoja "${nombre}" en el archivo.`);
}

/** Desenvuelve el valor "plano" de una celda de exceljs (maneja fórmulas y texto enriquecido). */
function valorPlano(v: ExcelJS.CellValue): unknown {
  if (v === null || v === undefined) return undefined;
  if (v instanceof Date) return v;
  if (typeof v === 'object') {
    if ('result' in v) return valorPlano((v as { result: ExcelJS.CellValue }).result); // fórmula
    if ('text' in v) return (v as { text: unknown }).text; // texto enriquecido
  }
  return v;
}

/** Extrae el valor plano de una celda de una fila, por índice de columna. */
function valorCelda(row: ExcelJS.Row, columna: number | undefined): unknown {
  if (columna === undefined) return undefined;
  return valorPlano(row.getCell(columna).value);
}

function aTexto(v: unknown): string | undefined {
  if (v === undefined || v === null) return undefined;
  const s = v instanceof Date ? v.toISOString() : String(v).trim();
  return s === '' ? undefined : s;
}

function aNumero(v: unknown): number | undefined {
  if (v === undefined || v === null || v === '') return undefined;
  const n = typeof v === 'number' ? v : Number(v);
  return Number.isFinite(n) ? n : undefined;
}

/** Heurística observada en los 3 formatos: las filas de totales/basura vienen con la placa vacía. */
function esFilaDeTotales(row: ExcelJS.Row, columnaPlaca: number): boolean {
  return aTexto(valorCelda(row, columnaPlaca)) === undefined;
}

function mapearTipoMovimiento(raw: string | undefined): TipoMovimiento | undefined {
  if (!raw) return undefined;
  const s = raw.toUpperCase();
  if (s.includes('DESCARGUE')) return 'descargue';
  if (s.includes('CARGUE')) return 'cargue';
  if (s.includes('COSTADO')) return 'costado_buque';
  return 'otro';
}

/** Resuelve el valor total a facturar según la estrategia configurada en la plantilla. */
function resolverValorTotal(
  workbook: ExcelJS.Workbook,
  hojaDatos: ExcelJS.Worksheet,
  template: MappingTemplate,
  strategy: TotalStrategy,
): number {
  switch (strategy.kind) {
    case 'cell': {
      const hoja = encontrarHoja(workbook, strategy.hoja);
      const valor = aNumero(valorPlano(hoja.getCell(strategy.celda).value));
      if (valor === undefined) {
        throw new Error(`La celda ${strategy.celda} de "${strategy.hoja}" no contiene un número.`);
      }
      return valor;
    }
    case 'fila_totales_columna': {
      for (let r = template.dataStartRow; r <= hojaDatos.rowCount; r++) {
        const row = hojaDatos.getRow(r);
        if (!esFilaDeTotales(row, template.columnas.placa)) continue;
        const valor = aNumero(valorCelda(row, strategy.columna));
        if (valor !== undefined) return valor;
      }
      throw new Error('No se encontró una fila de totales con valor en la columna indicada.');
    }
    case 'suma_columna': {
      let suma = 0;
      for (let r = template.dataStartRow; r <= hojaDatos.rowCount; r++) {
        const row = hojaDatos.getRow(r);
        if (template.excluirFilasTotales && esFilaDeTotales(row, template.columnas.placa)) continue;
        suma += aNumero(valorCelda(row, strategy.columna)) ?? 0;
      }
      return suma;
    }
    case 'suma_peso_x_tarifa': {
      let sumaPesoOriginal = 0;
      for (let r = template.dataStartRow; r <= hojaDatos.rowCount; r++) {
        const row = hojaDatos.getRow(r);
        if (template.excluirFilasTotales && esFilaDeTotales(row, template.columnas.placa)) continue;
        sumaPesoOriginal += aNumero(valorCelda(row, template.columnas.peso)) ?? 0;
      }
      return sumaPesoOriginal * strategy.tarifa;
    }
  }
}

/**
 * Lee un Excel aplicando una plantilla de mapeo y devuelve los viajes normalizados
 * (peso en toneladas, sin importar la unidad original) más el valor total según
 * la estrategia configurada. Excluye filas de totales/subtotales (heurística:
 * placa vacía — observada en los 3 formatos reales, ver docs/etapa1-mapeo-fuentes.md).
 */
export async function ingerirExcel(
  rutaArchivo: string,
  template: MappingTemplate,
): Promise<ResultadoIngesta> {
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.readFile(rutaArchivo);
  const hoja = encontrarHoja(workbook, template.hoja);
  const { columnas } = template;

  const viajes: ViajeNormalizado[] = [];
  let filasExcluidas = 0;

  for (let r = template.dataStartRow; r <= hoja.rowCount; r++) {
    const row = hoja.getRow(r);

    if (template.excluirFilasTotales && esFilaDeTotales(row, columnas.placa)) {
      filasExcluidas++;
      continue;
    }

    const placa = aTexto(valorCelda(row, columnas.placa));
    const pesoOriginal = aNumero(valorCelda(row, columnas.peso));
    if (!placa || pesoOriginal === undefined) {
      filasExcluidas++;
      continue;
    }

    const pesoTon = columnas.pesoUnit === 'ton' ? pesoOriginal : pesoOriginal / 1000;

    viajes.push({
      placa,
      pesoTon,
      tiquete: aTexto(valorCelda(row, columnas.tiquete)),
      duenoCarga: aTexto(valorCelda(row, columnas.duenoCarga)),
      motonave: aTexto(valorCelda(row, columnas.motonave)),
      producto: aTexto(valorCelda(row, columnas.producto)),
      bl: aTexto(valorCelda(row, columnas.bl)),
      fecha: aTexto(valorCelda(row, columnas.fecha)),
      tipoMovimiento: mapearTipoMovimiento(aTexto(valorCelda(row, columnas.tipoMovimiento))),
      valorViaje: aNumero(valorCelda(row, columnas.valorViaje)),
    });
  }

  const valorTotal = resolverValorTotal(workbook, hoja, template, template.total);

  return { viajes, valorTotal, filasExcluidas };
}
