export type Kurus = number;

type FormatOptions = {
  decimals?: boolean;
  symbol?: boolean;
};

function assertKurus(value: number): void {
  if (!Number.isSafeInteger(value)) {
    throw new Error(`Tutar kuruş cinsinden tam sayı olmalı: ${value}`);
  }
}

function groupThousands(digits: string): string {
  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

export function formatMoney(kurus: Kurus, options: FormatOptions = {}): string {
  assertKurus(kurus);
  const { decimals = true, symbol = true } = options;
  const negative = kurus < 0;
  const abs = Math.abs(kurus);
  const lira = Math.floor(abs / 100);
  const k = abs % 100;
  let text = groupThousands(String(lira));
  if (decimals || k !== 0) {
    text += ',' + String(k).padStart(2, '0');
  }
  if (negative) text = '-' + text;
  return symbol ? `${text} ₺` : text;
}

export function parseMoney(input: string): Kurus | null {
  const cleaned = input.replace(/₺|TL|\s/gi, '');
  if (!cleaned) return null;
  const match = /^(\d{1,3}(?:\.\d{3})+|\d+)(?:,(\d{1,2}))?$/.exec(cleaned);
  if (!match) return null;
  const lira = match[1].replace(/\./g, '');
  const kurus = (match[2] ?? '').padEnd(2, '0');
  const value = Number(lira) * 100 + Number(kurus);
  return Number.isSafeInteger(value) ? value : null;
}

export function splitEvenly(total: Kurus, parts: number): Kurus[] {
  assertKurus(total);
  if (!Number.isInteger(parts) || parts < 1) throw new Error('Parça sayısı en az 1 olmalı');
  const base = Math.floor(total / parts);
  const remainder = total - base * parts;
  return Array.from({ length: parts }, (_, i) => base + (i < remainder ? 1 : 0));
}

export function sumKurus(values: readonly Kurus[]): Kurus {
  return values.reduce((acc, v) => {
    assertKurus(v);
    return acc + v;
  }, 0);
}
