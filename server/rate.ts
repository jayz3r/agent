/**
 * National Bank of the Kyrgyz Republic daily rates.
 * ASSUMPTION: the feed looks like
 *   <Currency ISOCode="RUB"><Nominal>1</Nominal><Value>1,0822</Value></Currency>
 * (decimal comma, rate per `Nominal` units). This could not be checked against the live
 * feed from the build environment, so verify it once with a real request.
 */
export const NBKR_URL = 'https://www.nbkr.kg/XML/daily.xml';

export function parseNbkrRate(xml: string, iso = 'RUB'): number | null {
  const block = xml.match(new RegExp(`<Currency[^>]*ISOCode="${iso}"[^>]*>([\\s\\S]*?)</Currency>`));
  if (!block) return null;
  const nominal = Number(block[1].match(/<Nominal>\s*([\d.,]+)\s*<\/Nominal>/)?.[1]?.replace(',', '.') ?? 1);
  const value = Number(block[1].match(/<Value>\s*([\d.,]+)\s*<\/Value>/)?.[1]?.replace(',', '.'));
  if (!Number.isFinite(value) || !Number.isFinite(nominal) || nominal <= 0) return null;
  const rate = value / nominal;
  return rate > 0 && rate < 1000 ? rate : null;
}

export async function fetchNbkrRate(): Promise<number> {
  const res = await fetch(NBKR_URL, { signal: AbortSignal.timeout(8000), cache: 'no-store' });
  if (!res.ok) throw new Error(`NBKR responded ${res.status}`);
  const rate = parseNbkrRate(await res.text());
  if (rate === null) throw new Error('RUB rate not found in the NBKR feed');
  return rate;
}
