import { describe, expect, it } from 'vitest';
import { parseNbkrRate } from '@/server/rate';

// The sample follows the format assumed in server/rate.ts (not verified against the live feed).
const xml = `<?xml version="1.0" encoding="utf-8"?>
<CurrencyRates Name="Daily Exchange Rates" Date="28.11.2026">
  <Currency ISOCode="USD"><Nominal>1</Nominal><Value>87,4500</Value></Currency>
  <Currency ISOCode="RUB"><Nominal>1</Nominal><Value>1,0822</Value></Currency>
  <Currency ISOCode="KZT"><Nominal>100</Nominal><Value>17,1000</Value></Currency>
</CurrencyRates>`;

describe('parseNbkrRate', () => {
  it('reads a decimal-comma value', () => expect(parseNbkrRate(xml)).toBeCloseTo(1.0822, 6));
  it('divides by the nominal', () => expect(parseNbkrRate(xml, 'KZT')).toBeCloseTo(0.171, 6));
  it('returns null for an unknown currency', () => expect(parseNbkrRate(xml, 'JPY')).toBeNull());
  it('returns null for garbage', () => expect(parseNbkrRate('<html>oops</html>')).toBeNull());
  it('rejects absurd values', () => {
    expect(parseNbkrRate('<Currency ISOCode="RUB"><Nominal>1</Nominal><Value>0</Value></Currency>')).toBeNull();
    expect(parseNbkrRate('<Currency ISOCode="RUB"><Nominal>0</Nominal><Value>5</Value></Currency>')).toBeNull();
  });
});
