import { describe, expect, it } from 'vitest';
import { daysBetween, formatBRL, formatBRLCompact, formatPct, formatReturn } from './format';

describe('format', () => {
  it('formats BRL without cents by default', () => expect(formatBRL(1500)).toBe('R$1,500'));
  it('formats compact BRL for axes', () => expect(formatBRLCompact(180_000)).toBe('R$180K'));
  it('formats percentages', () => expect(formatPct(0.256, 1)).toBe('25.6%'));
  it('signs returns with a true minus', () => {
    expect(formatReturn(0.08)).toBe('+8.0%');
    expect(formatReturn(-0.125)).toBe('−12.5%');
    expect(formatReturn(0)).toBe('0.0%');
  });
  it('counts days between ISO dates', () => expect(daysBetween('2022-02-28', '2022-03-07')).toBe(7));
});
