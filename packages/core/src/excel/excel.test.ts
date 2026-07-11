import { describe, it, expect } from 'vitest';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { listarHojas, ingerirExcel } from './index.js';
import type { MappingTemplate } from '../mapping/template.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const fixture = (nombre: string) => path.join(__dirname, '__fixtures__', nombre);

describe('listarHojas', () => {
  it('lista las hojas del Excel #1 (KAPADOKYA)', async () => {
    const hojas = await listarHojas(fixture('kapadokya.xlsx'));
    expect(hojas.map((h) => h.nombre)).toEqual(['SECUENCIAL', 'FACTURACION ']);
  });

  it('lista las hojas del Excel #3 (GH PRIDE) — una por cliente', async () => {
    const hojas = await listarHojas(fixture('gh_pride.xlsx'));
    expect(hojas.map((h) => h.nombre)).toEqual(['NOEL BL20', 'MOLINO BL21', 'FACTURACION']);
  });
});

describe('ingerirExcel — Excel #1 KAPADOKYA (cliente Mongaru, valor en hoja FACTURACION)', () => {
  const template: MappingTemplate = {
    id: 'tpl-kapadokya',
    nombre: 'Formato secuencial con hoja FACTURACION',
    clienteId: 'cliente-demo',
    hoja: 'SECUENCIAL',
    headerRow: 1,
    dataStartRow: 2,
    columnas: {
      placa: 9,
      peso: 6, // Cantidad (kg)
      pesoUnit: 'kg',
      tiquete: 10,
      duenoCarga: 1,
      motonave: 3,
      producto: 5,
      bl: 2,
      fecha: 4,
      tipoMovimiento: 16,
    },
    total: { kind: 'cell', hoja: 'FACTURACION ', celda: 'E2' },
    excluirFilasTotales: true,
  };

  it('extrae 174 viajes válidos y descarta filas de totales/basura', async () => {
    const r = await ingerirExcel(fixture('kapadokya.xlsx'), template);
    expect(r.viajes).toHaveLength(174);
    expect(r.filasExcluidas).toBeGreaterThan(0);
  });

  it('normaliza el peso a toneladas y suma exactamente 3662.07 ton', async () => {
    const r = await ingerirExcel(fixture('kapadokya.xlsx'), template);
    const sumaTon = r.viajes.reduce((acc, v) => acc + v.pesoTon, 0);
    expect(sumaTon).toBeCloseTo(3662.07, 2);
  });

  it('lee el valor total desde la celda FACTURACION!E2 ($84.227.610)', async () => {
    const r = await ingerirExcel(fixture('kapadokya.xlsx'), template);
    expect(r.valorTotal).toBe(84_227_610);
  });

  it('mapea tipoMovimiento a "descargue"', async () => {
    const r = await ingerirExcel(fixture('kapadokya.xlsx'), template);
    expect(r.viajes[0]?.tipoMovimiento).toBe('descargue');
  });
});

describe('ingerirExcel — Excel #2 TARSUS (cliente Nitrocaribe, valor en fila de totales)', () => {
  const template: MappingTemplate = {
    id: 'tpl-tarsus',
    nombre: 'Formato consolidado con fila de totales',
    clienteId: 'cliente-demo-2',
    hoja: 'Hoja1',
    headerRow: 1,
    dataStartRow: 2,
    columnas: {
      placa: 12,
      peso: 13, // PESO ORIGEN Ton
      pesoUnit: 'ton',
      tiquete: 9,
      duenoCarga: 8,
      motonave: 4,
      producto: 5,
      fecha: 2,
      tipoMovimiento: 3,
      valorViaje: 17, // TOTAL FLETE
      tarifa: 15, // FLETE X TON
    },
    total: { kind: 'fila_totales_columna', columna: 17 },
    excluirFilasTotales: true,
  };

  it('extrae 172 viajes válidos (peso ya en toneladas, sin convertir)', async () => {
    const r = await ingerirExcel(fixture('tarsus.xlsx'), template);
    expect(r.viajes).toHaveLength(172);
    expect(r.viajes[0]?.pesoTon).toBeCloseTo(33.16, 2);
  });

  it('lee el valor total desde la fila de totales, columna Q ($122.807.570)', async () => {
    const r = await ingerirExcel(fixture('tarsus.xlsx'), template);
    expect(r.valorTotal).toBe(122_807_570);
  });

  it('mapea tipoMovimiento a "costado_buque"', async () => {
    const r = await ingerirExcel(fixture('tarsus.xlsx'), template);
    expect(r.viajes[0]?.tipoMovimiento).toBe('costado_buque');
  });
});

describe('ingerirExcel — Excel #3 GH PRIDE (dos clientes en dos hojas + FACTURACION multi-fila)', () => {
  const templateNoel: MappingTemplate = {
    id: 'tpl-ghpride-noel',
    nombre: 'GH PRIDE — hoja por cliente (Noel)',
    clienteId: 'cliente-noel',
    hoja: 'NOEL BL20',
    headerRow: 1,
    dataStartRow: 2,
    columnas: {
      placa: 7,
      peso: 10, // Peso Neto (válido en este formato)
      pesoUnit: 'kg',
      tiquete: 11,
      duenoCarga: 2,
      motonave: 1,
      producto: 3,
      bl: 4,
      fecha: 14,
      tipoMovimiento: 13,
    },
    total: { kind: 'cell', hoja: 'FACTURACION', celda: 'E2' },
    excluirFilasTotales: true,
  };

  const templateMolino: MappingTemplate = {
    ...templateNoel,
    id: 'tpl-ghpride-molino',
    nombre: 'GH PRIDE — hoja por cliente (Molino)',
    clienteId: 'cliente-molino',
    hoja: 'MOLINO BL21',
    total: { kind: 'cell', hoja: 'FACTURACION', celda: 'E3' },
  };

  it('hoja NOEL BL20: 69 viajes, valor total $43.929.710', async () => {
    const r = await ingerirExcel(fixture('gh_pride.xlsx'), templateNoel);
    expect(r.viajes).toHaveLength(69);
    expect(r.valorTotal).toBe(43_929_710);
  });

  it('hoja MOLINO BL21: 43 viajes, valor total $27.396.480', async () => {
    const r = await ingerirExcel(fixture('gh_pride.xlsx'), templateMolino);
    expect(r.viajes).toHaveLength(43);
    expect(r.valorTotal).toBe(27_396_480);
  });

  it('el dueño de carga (columna "Cliente" del Excel) NO se confunde con el cliente real', async () => {
    const r = await ingerirExcel(fixture('gh_pride.xlsx'), templateNoel);
    expect(r.viajes[0]?.duenoCarga).toBe('COMPAÑIA DE GALLETAS NOEL S.A.S.');
  });
});
