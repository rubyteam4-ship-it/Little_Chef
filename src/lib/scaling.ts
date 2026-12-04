export function scaleQuantity(baseQuantity: number, baseServings: number, targetServings: number): number {
  if (baseServings <= 0) return baseQuantity;
  const raw = (baseQuantity * targetServings) / baseServings;
  if (raw >= 100) return Math.round(raw);
  if (raw >= 10) return Math.round(raw * 10) / 10;
  return Math.round(raw * 100) / 100;
}

const FRACTION_MAP: Array<[number, string]> = [
  [0.25, '¼'],
  [0.33, '⅓'],
  [0.5, '½'],
  [0.67, '⅔'],
  [0.75, '¾'],
];

export function formatQuantity(value: number): string {
  if (value <= 0) return '0';
  const whole = Math.floor(value);
  const frac = value - whole;

  if (frac < 0.05) {
    return String(whole);
  }
  if (frac > 0.95) {
    return String(whole + 1);
  }

  for (const [target, symbol] of FRACTION_MAP) {
    if (Math.abs(frac - target) < 0.06) {
      return whole > 0 ? `${whole} ${symbol}` : symbol;
    }
  }

  return Number(value.toFixed(1)).toString();
}
