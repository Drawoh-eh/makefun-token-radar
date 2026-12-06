import { buildFarmPlan } from './farm.ts';

export interface Protocol {
  slug: string; name: string; category: string | null; chains: string[];
  tvl_usd: number; change_7d: number | null; mcap_usd: number | null;
  listed_at: string | null; gecko_id: string | null; symbol: string | null;
}
export interface Snapshot { as_of: string; floor_usd: number; protocols: Protocol[]; watchlist: string[] }
export interface CategoryMultiple { category: string; n: number; median: number | null; multiple: number }
export interface BoardRow extends Protocol {
  headline: boolean; status: string; rank: number; implied_value_usd: number; watchlist: boolean; multiple: number; multiple_n: number;
  category_median: number | null; clamped_change_7d: number; momentum_factor: number;
  age_days: number | null; age_factor: number; unrounded_value: number; farm_steps: string[];
  starting_capital: string; fee_budget: string;
}

const isNumber = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const isNullableNumber = (v: unknown) => v === null || isNumber(v);
const isNullableText = (v: unknown) => v === null || typeof v === 'string';
const utcDay = (date: string): number => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error(`Invalid UTC date: ${date}`);
  const time = Date.parse(`${date}T00:00:00Z`);
  if (!Number.isFinite(time) || new Date(time).toISOString().slice(0, 10) !== date) throw new Error(`Invalid UTC date: ${date}`);
  return time / 86_400_000;
};

export function parseSnapshot(text: string): Snapshot {
  const s = JSON.parse(text);
  if (!s || !Array.isArray(s.protocols) || !Array.isArray(s.watchlist) || !isNumber(s.floor_usd)) throw new Error('Snapshot requires protocols, watchlist and floor_usd');
  utcDay(s.as_of);
  const slugs = new Set<string>();
  for (const p of s.protocols) {
    if (!p || typeof p.slug !== 'string' || !/^[^\s]{1,128}$/.test(p.slug) || slugs.has(p.slug)) throw new Error('Snapshot has an invalid or duplicate protocol slug');
    if (typeof p.name !== 'string' || !p.name.trim() || !isNullableText(p.category) || !Array.isArray(p.chains) || !p.chains.every((c: unknown) => typeof c === 'string')) throw new Error(`Invalid identity fields: ${p.slug}`);
    if (!isNumber(p.tvl_usd) || p.tvl_usd < 0 || !isNullableNumber(p.mcap_usd) || !isNullableNumber(p.change_7d) || !isNullableText(p.gecko_id) || !isNullableText(p.symbol)) throw new Error(`Invalid figures: ${p.slug}`);
    if (p.listed_at !== null) utcDay(p.listed_at);
    slugs.add(p.slug);
  }
  if (!s.watchlist.every((slug: unknown) => typeof slug === 'string' && slugs.has(slug)) || new Set(s.watchlist).size !== s.watchlist.length) throw new Error('Watchlist contains missing or duplicate slugs');
  return s;
}

export function median(values: number[]): number {
  if (!values.length) throw new Error('Cannot take the median of an empty token sample');
  const ordered = [...values].sort((a, b) => a - b);
  const middle = Math.floor(ordered.length / 2);
  return ordered.length % 2 ? ordered[middle] : (ordered[middle - 1] + ordered[middle]) / 2;
}
const clamp = (value: number, low: number, high: number) => Math.max(low, Math.min(high, value));
const bySlug = (a: string, b: string) => a < b ? -1 : a > b ? 1 : 0;
const byValue = (a: BoardRow, b: BoardRow) => b.unrounded_value - a.unrounded_value || bySlug(a.slug, b.slug);

export function buildRadar(snapshot: Snapshot) {
  const sample = snapshot.protocols.filter(p => p.mcap_usd !== null && p.mcap_usd > 0 && p.tvl_usd > 0);
  const globalMedian = median(sample.map(p => p.mcap_usd! / p.tvl_usd));
  const categoryMultiples: CategoryMultiple[] = [...new Set(snapshot.protocols.map(p => p.category).filter((c): c is string => c !== null))].sort(bySlug).map(category => {
    const ratios = sample.filter(p => p.category === category).map(p => p.mcap_usd! / p.tvl_usd);
    const categoryMedian = ratios.length ? median(ratios) : null;
    const multiple = categoryMedian === null ? globalMedian : clamp(Math.exp((ratios.length * Math.log(categoryMedian) + 5 * Math.log(globalMedian)) / (ratios.length + 5)), 0.02, 3);
    return { category, n: ratios.length, median: categoryMedian, multiple };
  });
  const multiples = new Map(categoryMultiples.map(c => [c.category, c]));
  const watchlist = new Set(snapshot.watchlist);
  const asOfDay = utcDay(snapshot.as_of);
  const pool = snapshot.protocols.filter(p => p.gecko_id === null && p.symbol === null);
  const scored: BoardRow[] = pool.map(p => {
    const anchor = p.category === null ? undefined : multiples.get(p.category);
    const multiple = anchor?.multiple ?? globalMedian;
    const clampedChange = clamp(p.change_7d ?? 0, -30, 50);
    const momentumFactor = 1 + clampedChange / 100 * 0.5;
    const age = p.listed_at === null ? null : Math.floor(asOfDay - utcDay(p.listed_at));
    const ageFactor = age === null ? 1 : 1 + clamp(age, 0, 1095) / 1095 * 0.15;
    const value = p.tvl_usd * multiple * momentumFactor * ageFactor;
    const plan = buildFarmPlan(p);
    return { ...p, headline: !['Bridge', 'Canonical Bridge', 'Cross Chain Bridge', 'CEX', 'Stablecoin Wrapper'].includes(p.category ?? '') && !/\b(wrapped|staked|restaked|bridged)\b/i.test(p.name) && p.slug !== 'wbtc', status: 'Pre-token', rank: 0, watchlist: watchlist.has(p.slug), implied_value_usd: Math.round(value),
      unrounded_value: value, multiple, multiple_n: anchor?.n ?? 0, category_median: anchor?.median ?? null,
      clamped_change_7d: clampedChange, momentum_factor: momentumFactor, age_days: age, age_factor: ageFactor,
      farm_steps: plan.steps, starting_capital: plan.capital, fee_budget: plan.fees };
  }).sort(byValue);
  const board = scored.map((p, i) => ({ ...p, rank: i + 1 }));
  const liveRows = snapshot.protocols.filter(p => p.gecko_id !== null || p.symbol !== null).map(p => ({
    slug: p.slug, name: p.name, category: p.category, chains: p.chains, tvl_usd: p.tvl_usd,
    change_7d: p.change_7d, mcap_usd: p.mcap_usd, symbol: p.symbol,
    age_days: p.listed_at === null ? null : Math.floor(asOfDay - utcDay(p.listed_at)), status: 'Live token',
  })).sort((a, b) => (a.mcap_usd === null ? b.mcap_usd === null ? 0 : 1 : b.mcap_usd === null ? -1 : b.mcap_usd - a.mcap_usd) || b.tvl_usd - a.tvl_usd || bySlug(a.slug, b.slug));
  return { board, radar: { asOf: snapshot.as_of, stats: {
    scanned: snapshot.protocols.length, pool: pool.length, boardRows: board.length,
    watchlistCovered: board.filter(p => p.watchlist).length, watchlistTotal: watchlist.size,
    headlineRows: board.filter(p => p.headline).length, setAsideRows: board.filter(p => !p.headline).length,
    liveRows: liveRows.length, liveWithMcap: liveRows.filter(p => p.mcap_usd !== null && p.mcap_usd > 0).length,
    tokenSample: sample.length, globalMedian, excluded: snapshot.protocols.length - pool.length,
  }, categoryMultiples, rows: board, liveRows } };
}

export function validateBoard(rows: BoardRow[], snapshot: Snapshot): void {
  if (rows.length < 100 || rows.length > 4000) throw new Error(`Board size ${rows.length} is outside 100–4000`);
  const known = new Set(snapshot.protocols.map(p => p.slug));
  const seen = new Set<string>();
  for (const [i, row] of rows.entries()) {
    if (!known.has(row.slug) || seen.has(row.slug)) throw new Error(`Unknown or duplicate slug: ${row.slug}`);
    if (!row.name.trim() || row.rank !== i + 1) throw new Error(`Invalid name or rank at ${row.slug}`);
    if (!Number.isSafeInteger(row.implied_value_usd) || row.implied_value_usd <= 0 || row.implied_value_usd > 100_000_000_000_000) throw new Error(`Invalid implied value: ${row.slug}`);
    if (i && rows[i - 1].implied_value_usd < row.implied_value_usd) throw new Error(`Value increases at ${row.slug}`);
    if (!Array.isArray(row.farm_steps) || row.farm_steps.length < 3 || row.farm_steps.length > 12 || row.farm_steps.some(s => typeof s !== 'string' || s.trim().length < 20 || s.trim().length > 600 || !/\$\d/.test(s) || !/day|week|month/i.test(s))) throw new Error(`Invalid farm plan: ${row.slug}`);
    seen.add(row.slug);
  }
  if (new Set(rows.map(p => p.implied_value_usd)).size < 2) throw new Error('Board values are all equal');
  for (const slug of snapshot.watchlist) if (!seen.has(slug)) throw new Error(`Watchlist protocol missing: ${slug}`);
}
