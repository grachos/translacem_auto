import { describe, it, expect } from 'vitest';
import { calcularViajeAjuste } from './index.js';

describe('calcularViajeAjuste', () => {
  it('resta manifiestos y anticipos del valor total del Excel', () => {
    const r = calcularViajeAjuste(84_227_610, 60_000_000, 10_000_000);
    expect(r.viajeAjuste).toBe(14_227_610);
  });

  it('puede dar negativo si ya se despachó de más', () => {
    const r = calcularViajeAjuste(6_800_000, 7_000_000, 1_000_000);
    expect(r.viajeAjuste).toBe(-1_200_000);
  });
});
