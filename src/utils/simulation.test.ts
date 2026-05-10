import { describe, expect, it } from 'vitest';
import { categorizeSunlight } from './simulation';
import { estimateShadowLengthMeters } from './sun';

describe('sunlight categorization', () => {
  it('categorizes full sun at 6 hours or more', () => {
    expect(categorizeSunlight(360)).toBe('full-sun');
  });

  it('categorizes shade under 2 hours', () => {
    expect(categorizeSunlight(119)).toBe('shade');
  });
});

describe('shadow length', () => {
  it('gets shorter as the sun gets higher', () => {
    const lowSun = estimateShadowLengthMeters(10, Math.PI / 12);
    const highSun = estimateShadowLengthMeters(10, Math.PI / 3);
    expect(lowSun).toBeGreaterThan(highSun);
  });
});
