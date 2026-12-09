'use strict';
(() => {
const data = window.RADAR_DATA;
const byId = id => document.getElementById(id);
if (!data || !Array.isArray(data.rows) || !data.rows.length) {
byId('result-count').textContent = 'Snapshot unavailable. Run main.ts and open the output dashboard with its sibling data.js.';
return;
}
const escapeHtml = text => String(text ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const dollar = n => n === null ? '—' : '$' + Math.round(n).toLocaleString('en-US');
const compactDollar = n => n === null ? '—' : '$' + (n >= 1e9 ? (n / 1e9).toFixed(2) + 'B' : n >= 1e6 ? (n / 1e6).toFixed(2) + 'M' : (n / 1e3).toFixed(0) + 'K');
const percent = n => n === null ? '—' : (n > 0 ? '+' : '') + n.toFixed(2) + '%';
const multiple = n => n.toFixed(3) + '×';
const ageLabel = n => n === null ? '—' : n.toLocaleString('en-US') + 'd';
const plural = (n, singular, other = singular + 's') => n === 1 ? singular : other;
const keys = { rank: 'rank', value: 'implied_value_usd', tvl: 'tvl_usd', change: 'change_7d', age: 'age_days', mcap: 'mcap_usd', ratio: 'ratio', name: 'name', category: 'category', chains: 'chainLabel', status: 'status', multiple: 'multiple' };
const sortNames = { rank: 'Rank', value: 'Implied value', tvl: 'TVL', change: '7d TVL', age: 'Age', mcap: 'Market cap', ratio: 'MCAP / TVL', name: 'Protocol', category: 'Category', chains: 'Chains', status: 'Status', multiple: 'Multiple' };
const query = new URLSearchParams(location.search);
const querySort = query.get('sort') || 'rank';
const sortAlias = { implied_value_usd: 'value', tvl_usd: 'tvl', change_7d: 'change', age_days: 'age' };
const requestedKey = querySort.replace(/^-/, '').split(':')[0];
const canonicalKey = sortAlias[requestedKey] || requestedKey;
const sortKey = Object.hasOwn(keys, canonicalKey) ? canonicalKey : 'rank';
const state = { q: query.get('q') || '', category: query.get('cat') || '', chain: query.get('chain') || '',
min: Number.isFinite(Number(query.get('min'))) ? Math.max(0, Number(query.get('min'))) : 0, watch: query.get('watch') === '1',
sort: Object.hasOwn(keys, sortKey) ? sortKey : 'rank',
direction: query.get('dir') === 'asc' || querySort.endsWith(':asc') ? 1 : query.get('dir') === 'desc' || querySort.startsWith('-') || querySort.endsWith(':desc') ? -1 : sortKey === 'rank' ? 1 : -1,
selected: null, tab: query.get('tab') === 'live' ? 'live' : 'pre', all: query.get('all') === '1',
pins: [...new Set((query.get('pin') || '').split(','))].filter(slug => data.rows.some(r => r.slug === slug)).slice(-4),
params: { scale: preset('ms', 1, .5, 1.5), momentumWeight: preset('mw', .5, 0, 1), ageWeight: preset('aw', .15, 0, .3) } };
function preset(key, fallback, min, max) { const v = query.get(key); return v !== null && Number.isFinite(Number(v)) ? Math.max(min, Math.min(max, Number(v))) : fallback; }
const allRows = [...data.rows, ...data.liveRows];
const liveRanks = new Map(data.liveRows.map((r, i) => [r.slug, i + 1]));
let sandboxRanks = new Map(), farmRanks = new Map(), sandboxValues = new Map();
function sandboxValue(row, params) {
return row.tvl_usd * (row.multiple * params.scale) * (1 + row.clamped_change_7d / 100 * params.momentumWeight) * (1 + Math.min(Math.max(row.age_days ?? 0, 0), 1095) / 1095 * params.ageWeight);
}
function sandboxActive() { const p = state.params; return p.scale !== 1 || p.momentumWeight !== .5 || p.ageWeight !== .15; }
function rankSandbox() {
sandboxValues = new Map(data.rows.map(r => [r.slug, sandboxValue(r, state.params)]));
const ranked = [...data.rows].sort((a, b) => sandboxValues.get(b.slug) - sandboxValues.get(a.slug) || (a.slug < b.slug ? -1 : 1));
sandboxRanks = new Map(ranked.map((r, i) => [r.slug, i + 1]));
farmRanks = new Map(ranked.filter(r => r.headline).map((r, i) => [r.slug, i + 1]));
}
const currentRows = () => state.tab === 'live' ? data.liveRows : data.rows;
const ratio = row => row.mcap_usd === null ? null : row.mcap_usd / row.tvl_usd;
const displayedRank = row => state.tab === 'live' ? liveRanks.get(row.slug) : !sandboxActive() && !state.all && row.headline ? farmRanks.get(row.slug) : sandboxRanks.get(row.slug);
const allCategories = [...new Set(allRows.map(r => r.category ?? 'Uncategorized'))].sort();
const allChains = [...new Set(allRows.flatMap(r => r.chains))].sort();
const fillSelect = (id, values, selected) => {
byId(id).insertAdjacentHTML('beforeend', values.map(v => `<option value="${escapeHtml(v)}">${escapeHtml(v)}</option>`).join(''));
if (selected && !values.includes(selected)) byId(id).insertAdjacentHTML('beforeend', `<option value="${escapeHtml(selected)}">${escapeHtml(selected)} (no rows)</option>`);
byId(id).value = selected;
};
fillSelect('category', allCategories, state.category);
fillSelect('chain', allChains, state.chain);
if (![...byId('minimum').options].some(o => Number(o.value) === state.min)) byId('minimum').insertAdjacentHTML('beforeend', `<option value="${state.min}">${dollar(state.min)}+</option>`);
byId('minimum').value = String(state.min);
byId('search').value = state.q;
byId('watch').checked = state.watch;
function renderOverview() {
const s = data.stats;
byId('snapshot-date').textContent = data.asOf;
byId('snapshot-date').dateTime = data.asOf;
const stats = [
['Protocols scanned', s.scanned, 'sealed protocol records', ''],
['Pre-token pool ranked', `${s.boardRows}<small> / ${s.pool}</small>`, 'complete no-token-record pool', 'accent'],
['Farm targets', s.headlineRows, 'research headlines', 'accent'],
['Set aside', s.setAsideRows, 'same model; separate group', ''],
['Live-token rows', s.liveRows, 'own tab · recorded tokens', ''],
['Watchlist covered', `${s.watchlistCovered}<small> / ${s.watchlistTotal}</small>`, 'all required research signals', 'watch'],
['Token sample', s.tokenSample, 'positive market cap & TVL', ''],
['Global median', multiple(s.globalMedian), 'market cap / TVL anchor', 'accent'],
];
byId('stats').innerHTML = stats.map(([label, value, note, type]) => `<div class="stat ${type}"><div class="stat-label">${label}</div><div class="stat-number">${value}</div><div class="stat-note">${note}</div></div>`).join('');
byId('pool-explanation').textContent = `${s.pool}/${s.scanned} records: token IDs null; all ranked, watchlist ${s.watchlistCovered}/${s.watchlistTotal}. Live: ${s.liveRows}, positive caps ${s.liveWithMcap}; nulls last. Caps not additive.`;
byId('sample-explanation').textContent = `${s.tokenSample} positive-cap/TVL peers: median ${s.globalMedian.toFixed(6)}×. Even median: mean of middle pair.`;
byId('category-multiples').innerHTML = data.categoryMultiples.map(c => `<tr><td>${escapeHtml(c.category)}</td><td class="numeric">${c.n}</td><td class="numeric">${c.median === null ? '—' : multiple(c.median)}</td><td class="numeric">${multiple(c.multiple)}</td></tr>`).join('');
byId('caveat-text').textContent = `DefiLlama ${data.asOf}. No token recorded ≠ none trading. Model ≠ forecast/make.fun claim. TVL overlaps; MCAP ≠ FDV. Rank unrounded; dollars round once; ties by slug.`;
}
const searchText = new Map(allRows.map(r => [r.slug, [r.name, r.slug, r.symbol, r.category, ...r.chains].join(' ').toLocaleLowerCase('en-US')]));
function filteredRows() {
const words = state.q.toLocaleLowerCase('en-US').trim().split(/\s+/).filter(Boolean);
return currentRows().filter(r => words.every(w => searchText.get(r.slug).includes(w)) && (!state.category || (r.category ?? 'Uncategorized') === state.category) && (!state.chain || r.chains.includes(state.chain)) && r.tvl_usd >= state.min && (state.tab === 'live' || !state.watch || r.watchlist)).sort((a, b) => {
const value = r => state.sort === 'rank' ? displayedRank(r) : state.sort === 'value' ? sandboxValues.get(r.slug) : state.sort === 'ratio' ? ratio(r) : state.sort === 'chains' ? r.chains.join(', ') : r[keys[state.sort]];
const av = value(a), bv = value(b);
if (av == null && bv != null) return 1;
if (bv == null && av != null) return -1;
return (typeof av === 'string' ? av.localeCompare(bv ?? '', 'en') : (av ?? 0) - (bv ?? 0)) * state.direction || (state.tab === 'live' ? liveRanks.get(a.slug) - liveRanks.get(b.slug) : sandboxRanks.get(a.slug) - sandboxRanks.get(b.slug));
});
}
function visibleRows() {
const rows = filteredRows();
return state.tab === 'pre' && !state.all ? [...rows.filter(r => r.headline), ...rows.filter(r => !r.headline)] : rows;
}
function syncViewUrl() {
const params = new URLSearchParams();
if (state.q) params.set('q', state.q);
if (state.category) params.set('cat', state.category);
if (state.chain) params.set('chain', state.chain);
if (state.min) params.set('min', String(state.min));
if (state.watch) params.set('watch', '1');
if (state.sort !== 'rank' || state.direction !== 1) { params.set('sort', state.sort); params.set('dir', state.direction === 1 ? 'asc' : 'desc'); }
if (state.selected) { params.set('view', 'detail'); params.set('slug', state.selected); }
if (state.tab === 'live') params.set('tab', 'live');
if (state.all) params.set('all', '1');
if (state.pins.length) params.set('pin', state.pins.join(','));
for (const [key, name, def] of [['ms', 'scale', 1], ['mw', 'momentumWeight', .5], ['aw', 'ageWeight', .15]]) if (state.params[name] !== def) params.set(key, state.params[name].toFixed(2));
const suffix = params.size ? '?' + params.toString() : '';
try { history.replaceState(null, '', location.pathname + suffix + location.hash); } catch {}
}
const iconColors = [['#91baff', '#14243b', '#294666'], ['#62dec9', '#102c30', '#285352'], ['#c1a3ed', '#27203a', '#493b61'], ['#ebbf81', '#30271e', '#5c4832']];
function protocolIcon(row) {
const hash = [...row.slug].reduce((n, c) => (n + c.charCodeAt(0)) % 4, 0);
const [color, bg, line] = iconColors[hash];
const initials = row.name.split(/[\s-]+/).slice(0, 2).map(p => p[0] || '').join('').toUpperCase();
return `<span aria-hidden="true" class="protocol-icon" style="--icon-color:${color};--icon-bg:${bg};--icon-line:${line}">${escapeHtml(initials)}</span>`;
}
function columns() {
return state.tab === 'live' ? [['rank','Market-cap rank'],['name','Protocol'],['status','Status'],['category','Category'],['chains','Chains'],['tvl','TVL'],['mcap','Market cap'],['ratio','MCAP / TVL'],['change','7d TVL']] : [['rank',sandboxActive() ? 'Sandbox rank' : state.all ? 'Model rank' : 'Farm rank'],['name','Protocol'],['status','Status'],['category','Category'],['chains','Chains'],['tvl','TVL'],['change','7d TVL'],['age','Age'],['multiple','Multiple'],['value',sandboxActive() ? 'Sandbox value' : 'Implied value'],['','Pin']];
}
function renderBoard() {
const rows = visibleRows(), live = state.tab === 'live', preview = sandboxActive();
byId('tab-pre').textContent = `Pre-token (${data.stats.boardRows})`;
byId('tab-live').textContent = `Live token (${data.stats.liveRows})`;
byId('tab-pre').setAttribute('aria-selected', String(!live));
byId('tab-live').setAttribute('aria-selected', String(live));
byId('pre-controls').hidden = live;
byId('watch').closest('label').hidden = live;
byId('all-label').textContent = `Show all ${data.stats.boardRows} in one model ranking`;
byId('show-all').checked = state.all;
byId('sandbox-banner').hidden = live || !preview;
byId('compare-tray').hidden = live || !state.pins.length;
byId('board').querySelector('thead tr').innerHTML = columns().map(([key, label], i) => `<th scope="col" class="${i > 4 ? 'numeric' : ''}" ${key === state.sort ? `aria-sort="${state.direction === 1 ? 'ascending' : 'descending'}"` : ''}>${key ? `<button data-sort="${key}">${label} <span>${key === state.sort ? state.direction === 1 ? '↑' : '↓' : '↕'}</span></button>` : label}</th>`).join('');
const group = (title, n) => `<tr class="group-row"><th colspan="${columns().length}">${title} <span>(${n})</span></th></tr>`;
let setAsideStarted = false;
byId('board-rows').innerHTML = rows.map(r => {
let prefix = '';
if (!live && !state.all && !r.headline && !setAsideStarted) { setAsideStarted = true; prefix = group('Set aside from farm targets — exchanges, bridges and wrapped/staked assets, ranked by the same model', rows.filter(p => !p.headline).length); }
const modelNote = !live ? `<span class="protocol-slug">model #${r.rank}${preview ? ` · sandbox #${sandboxRanks.get(r.slug)} · Δ ${r.rank - sandboxRanks.get(r.slug) >= 0 ? '+' : ''}${r.rank - sandboxRanks.get(r.slug)}` : ''}</span>` : '';
const common = `<td class="rank-number rank-cell">${displayedRank(r)}</td><td class="protocol-cell"><button type="button" class="protocol-button" aria-label="Investigate ${escapeHtml(r.name)}">${protocolIcon(r)}<span><span class="protocol-name">${escapeHtml(r.name)}</span>${r.watchlist ? '<span class="watch-badge">★</span>' : ''}${modelNote}</span></button></td><td class="status-cell">${live ? 'Live token' + (r.symbol ? ' · ' + escapeHtml(r.symbol) : '') : 'Pre-token'}</td><td class="category-cell">${escapeHtml(r.category ?? 'Uncategorized')}</td><td class="chain-cell" title="${escapeHtml(r.chains.join(', '))}">${escapeHtml(r.chains.slice(0,2).join(' · ') || 'Unreported')}${r.chains.length > 2 ? ` +${r.chains.length - 2}` : ''}</td><td class="numeric" title="${dollar(r.tvl_usd)}">${compactDollar(r.tvl_usd)}</td>`;
const change = `<td class="numeric ${r.change_7d === null ? 'muted' : r.change_7d >= 0 ? 'positive' : 'negative'}">${percent(r.change_7d)}</td>`;
const remaining = live ? `<td class="numeric value-number" title="${dollar(r.mcap_usd)}">${compactDollar(r.mcap_usd)}</td><td class="numeric">${ratio(r) === null ? '—' : multiple(ratio(r))}</td>${change}` : `${change}<td class="numeric age-value">${ageLabel(r.age_days)}</td><td class="numeric multiple-value" title="${escapeHtml(r.category)} · n=${r.multiple_n}">${multiple(r.multiple)}${r.multiple_n < 3 ? `<span class="protocol-slug">${r.multiple_n ? 'Thin sample' : 'Global fallback'} · n=${r.multiple_n}</span>` : ''}</td><td class="numeric value-cell" title="${dollar(sandboxValues.get(r.slug))}"><span class="value-number">${compactDollar(sandboxValues.get(r.slug))}</span></td><td><button class="pin-button" data-pin="${escapeHtml(r.slug)}" aria-label="${state.pins.includes(r.slug) ? 'Unpin' : 'Pin'} ${escapeHtml(r.name)}" aria-pressed="${state.pins.includes(r.slug)}">${state.pins.includes(r.slug) ? '◆' : '◇'}</button></td>`;
return prefix + `<tr data-slug="${escapeHtml(r.slug)}" data-selected="${r.slug === state.selected}">${common}${remaining}</tr>`;
}).join('');
byId('empty-state').hidden = rows.length !== 0;
byId('result-count').innerHTML = `<strong>${rows.length}</strong> of ${currentRows().length} ${live ? 'live-token rows' : state.all ? 'model-ranked rows' : `rows · ${rows.filter(r => r.headline).length} farm targets / ${rows.filter(r => !r.headline).length} set aside`}`;
byId('sort-label').textContent = sortNames[state.sort] + (state.direction === 1 ? ' ↑' : ' ↓');
syncViewUrl();
}
const highlightCosts = text => escapeHtml(text).replace(/\$[\d,]+(?:[–-]\$?[\d,]+)?/g, '<span class="cost">$&</span>').replace(/\b\d+[ -](?:days?|weeks?|months?)\b/g, '<span class="horizon">$&</span>');
function farmChips(r){
let n=s=>s.replaceAll(',','').match(/\d+/g).map(Number),v=c=>+byId('gas-tiers').content.split(';').find(s=>s.split('|').includes(c))?.split('|')[0]||1,c=[...r.chains].sort((a,b)=>v(a)-v(b))[0]||'Unreported',g=v(c),b=Math.floor(n(r.fee_budget)[1]/g),t=[0,0,0,0,0,0];
for(let i of [5,1,2,3]){let k=i===5||i===3?1:2;t[i]=b>=k?k:0;b-=t[i]}
return [r.farm_steps.map((s,i)=>{let p=+(s.match(/\b(?:at most|allocate|supply|deposit|stake|cap|place|commit|deploy|use|mint|buy|wrap|bridge|transfer)\b.{0,24}?([\d.]+)%|([\d.]+)% of (?:capital|the receipt|the index)/i)?.slice(1).find(Boolean)||[0,10,25,20][i]),w=[...s.matchAll(/(\d+)[ -](day|week|month)/g)].map(m=>m[1]*({day:1,week:7,month:30}[m[2]]));return [i===5?'test exit '+s.match(/\$[\d,]+–\$[\d,]+/)[0]:i%4?'≤'+p+'% · '+n(r.starting_capital).map(x=>dollar(x*p/100)).join('–'):'deploy $0',t[i]?'est. gas ~$'+(t[i]*g).toFixed(2)+' · '+t[i]+' tx · '+c:'gas $0 · '+(i%4||i===5?'deferred (fee cap)':'off-chain'),'window '+(i%5?Math.max(...w):w[0])+'d'+(i===4?' · first review ≤'+(r.age_days<180?3:r.age_days<730?7:14)+'d':'')]}),(t.reduce((a,b)=>a+b)*g).toFixed(2),c];
}
function openProtocol(slug) {
const row = allRows.find(r => r.slug === slug);
if (!row) return;
state.selected = slug;
if (liveRanks.has(slug)) { openLiveProtocol(row); return; }
byId('detail-rank').textContent = '#' + row.rank;
const chips=farmChips(row);
const category = escapeHtml(row.category ?? 'Uncategorized');
const sampleNote = row.multiple_n ? `${row.multiple_n} token ${plural(row.multiple_n, 'peer')} · log-shrunk k=5` : 'No token peers · global fallback';
const metric = (label, value, note) => `<div class="detail-metric"><span>${label}</span><strong>${value}</strong><small>${note}</small></div>`;
const ageNote = row.age_days === null ? 'unknown age; no premium' : `${row.age_days.toLocaleString('en-US')} days; capped at 1,095 for the premium`;
const rawChange = row.change_7d === null ? 'unreported → 0%' : percent(row.change_7d);
const tvlAnchorValue = row.tvl_usd * row.multiple;
const momentumAdjustment = tvlAnchorValue * (row.momentum_factor - 1);
const ageAdjustment = tvlAnchorValue * row.momentum_factor * (row.age_factor - 1);
const signedDollars = value => (value < 0 ? '−' : '+') + dollar(Math.abs(value));
const priorWeight = 5 / (row.multiple_n + 5);
const calibrationLabel = row.multiple_n === 0 ? 'Global fallback' : row.multiple_n < 3 ? 'Thin local sample' : 'Observed category peers';
byId('detail-content').innerHTML = `<div class="detail-header"><div><div class="eyebrow">SIGNAL ${String(row.rank).padStart(3, '0')} / ${category.toUpperCase()}</div><h2 id="detail-name">${escapeHtml(row.name)}</h2><span class="protocol-slug">${escapeHtml(row.slug)} · records no token in this snapshot</span></div><div class="detail-value"><span>MODEL-IMPLIED VALUE</span><strong>${dollar(row.implied_value_usd)}</strong><small>USD · rounded once · snapshot ${escapeHtml(data.asOf)}</small></div></div>
${!row.headline ? '<p class="formula-line">Set aside from farm targets (exchange, bridge or wrapped/staked asset); model value kept.</p>' : ''}
${sandboxActive() ? `<p class="formula-line">Sandbox preview: ${dollar(sandboxValues.get(row.slug))} · sandbox #${sandboxRanks.get(row.slug)}. Calibrated model below stays unchanged.</p>` : ''}
<p class="formula-line" aria-label="Valuation formula">${dollar(row.tvl_usd)} TVL × ${row.multiple.toFixed(6)} (${category}, n=${row.multiple_n}) × ${row.momentum_factor.toFixed(6)} (7d clamped to ${percent(row.clamped_change_7d)}) × ${row.age_factor.toFixed(6)} (age ${row.age_days === null ? 'unreported' : row.age_days.toLocaleString('en-US') + ' days'}) = <strong>${dollar(row.implied_value_usd)}</strong></p>
<div class="detail-layout"><section class="detail-summary"><h3>Position context</h3><div class="detail-tags"><span class="detail-tag">${category}</span>${row.chains.map(c => `<span class="detail-tag">${escapeHtml(c)}</span>`).join('') || '<span class="detail-tag">Chains unreported</span>'}<span class="${row.watchlist ? 'watch-badge' : 'detail-tag'}">${row.watchlist ? '★ On watchlist' : 'Outside watchlist'}</span></div>
<div class="breakdown-title">THE FOUR INPUTS</div><div class="detail-metrics">${metric('Locked value', compactDollar(row.tvl_usd), dollar(row.tvl_usd) + ' snapshot TVL')}${metric('Category anchor', multiple(row.multiple), sampleNote)}${metric('Momentum factor', row.momentum_factor.toFixed(4) + '×', rawChange + ' raw 7d TVL change')}${metric('Age premium', '+' + ((row.age_factor - 1) * 100).toFixed(2) + '%', ageNote)}</div>
<div class="value-attribution"><div class="attribution-heading">VALUE ATTRIBUTION <span>${escapeHtml(calibrationLabel)}</span></div><dl><div><dt>TVL × category anchor</dt><dd>${dollar(tvlAnchorValue)}</dd></div><div><dt>7d momentum adjustment</dt><dd class="${momentumAdjustment < 0 ? 'negative' : 'positive'}">${signedDollars(momentumAdjustment)}</dd></div><div><dt>Tracking-age premium</dt><dd class="positive">${signedDollars(ageAdjustment)}</dd></div><div class="attribution-total"><dt>Model-implied value</dt><dd>${dollar(row.implied_value_usd)}</dd></div></dl><p>${row.multiple_n ? (priorWeight * 100).toFixed(1) + '% global prior weight in log space.' : 'No local median; 100% global anchor.'} Uses full precision; displayed terms round independently.</p></div>
<div class="detail-warning"><strong>${row.watchlist ? 'Watchlist ≠ eligibility.' : 'Model size ≠ launch likelihood.'}</strong> ${row.watchlist ? 'This slug meets the sealed watchlist rule; it is not a token or airdrop confirmation.' : 'The broad pool includes bridges, wrapped assets and exchange-linked products. Check the parent asset, issuer and actual token status before using this plan.'} ${row.multiple_n < 3 ? 'This category has thin local evidence; the global prior carries much of its multiple. ' : ''}Listed date is tracking history. TVL is not revenue, and the implied value does not estimate a circulating supply or your reward.</div>
<button type="button" id="detail-method" class="text-button">Read calibration and caveats ↗</button></section>
<section class="detail-farm"><div class="farm-heading"><h3>The field plan</h3><span>6 steps / 4-week review cycle</span></div><div class="budget-strip"><span>Starting capital <b>${row.starting_capital}</b></span><span>Total fee cap <b>${row.fee_budget}</b></span><span>Est. gas total <b>~$${chips[1]}</b> via ${escapeHtml(chips[2])} (fee cap ${row.fee_budget})</span></div><ol class="farm-plan">${row.farm_steps.map((s,i) => `<li>${highlightCosts(s)}<div class="step-chips">${chips[0][i].map(c=>`<span class="detail-tag">${escapeHtml(c)}</span>`).join('')}</div></li>`).join('')}</ol></section></div>`;
byId('detail-method').addEventListener('click', () => { closeProtocol(); byId('methodology').scrollIntoView({ behavior: 'smooth' }); });
byId('copy-link').textContent = 'Copy view link';
if (!byId('protocol-detail').open) byId('protocol-detail').showModal();
byId('protocol-detail').scrollTop = 0;
document.querySelectorAll('#board-rows tr').forEach(tr => tr.dataset.selected = String(tr.dataset.slug === slug));
syncViewUrl();
}
function openLiveProtocol(row) {
const anchor = data.categoryMultiples.find(c => c.category === row.category);
byId('detail-rank').textContent = 'Market-cap #' + liveRanks.get(row.slug);
byId('detail-content').innerHTML = `<div class="detail-header"><div><div class="eyebrow">LIVE TOKEN ${escapeHtml(row.symbol || '')}</div><h2 id="detail-name">${escapeHtml(row.name)}</h2><span class="protocol-slug">${escapeHtml(row.slug)} · ${escapeHtml(row.category ?? 'Uncategorized')} · ${escapeHtml(row.chains.join(' / '))}</span></div><div class="detail-value"><span>RECORDED MARKET CAP</span><strong>${dollar(row.mcap_usd)}</strong><small>Snapshot ${data.asOf} · not a live price</small></div></div><div class="formula-line"><p>TVL <strong>${dollar(row.tvl_usd)}</strong> · MCAP / TVL <strong>${ratio(row) === null ? '—' : multiple(ratio(row))}</strong> · 7d TVL ${percent(row.change_7d)} · tracking age ${ageLabel(row.age_days)}</p><p>Category-multiple context: ${escapeHtml(row.category ?? 'Global fallback')} · ${multiple(anchor?.multiple ?? data.stats.globalMedian)} · n=${anchor?.n ?? 0} positive-cap peers · log-space shrinkage k=5.</p><p>A token is already recorded for this protocol, so no pre-token farm plan is supplied. Market cap is observed data, not the model-implied launch value. An em dash means unreported, not zero. Shared token identifiers may repeat caps across protocol versions; do not sum them.</p></div>`;
byId('copy-link').textContent = 'Copy view link';
if (!byId('protocol-detail').open) byId('protocol-detail').showModal();
byId('protocol-detail').scrollTop = 0;
syncViewUrl();
}
function togglePin(slug) {
const index = state.pins.indexOf(slug);
if (index >= 0) state.pins.splice(index, 1);
else { state.pins.push(slug); if (state.pins.length > 4) state.pins.shift(); }
renderCompare(); renderBoard();
}
function renderCompare() {
const field = (label, value) => `<div><dt>${label}</dt><dd>${value}</dd></div>`;
byId('compare-tray').innerHTML = `<div class="compare-heading"><h3>Compare pinned signals</h3><span>${state.pins.length}/4 · fifth pin replaces oldest</span><button id="clear-pins">Clear pins</button></div><div class="compare-grid">${state.pins.map(slug => {
const r = data.rows.find(row => row.slug === slug);
return `<article><button data-remove="${escapeHtml(slug)}" class="text-button" aria-label="Unpin ${escapeHtml(r.name)}">Remove ×</button><h3>${escapeHtml(r.name)}</h3><dl>${field('Model rank', '#' + r.rank)}${field('Implied value', dollar(r.implied_value_usd))}${field('TVL', dollar(r.tvl_usd))}${field('Multiple / sample', multiple(r.multiple) + ' · n=' + r.multiple_n)}${field('Momentum factor', r.momentum_factor.toFixed(4) + '×')}${field('Tracking age', ageLabel(r.age_days))}${field('Category', escapeHtml(r.category ?? 'Uncategorized'))}${field('Starting capital', r.starting_capital)}${field('Total fee budget', r.fee_budget)}</dl><button data-detail="${escapeHtml(slug)}">Open detail ↗</button></article>`;
}).join('')}</div>`;
byId('compare-tray').hidden = state.tab === 'live' || !state.pins.length;
}
byId('compare-tray').addEventListener('click', event => {
const remove = event.target.closest('[data-remove]'), detail = event.target.closest('[data-detail]');
if (remove) togglePin(remove.dataset.remove);
if (detail) openProtocol(detail.dataset.detail);
if (event.target.id === 'clear-pins') { state.pins = []; renderCompare(); renderBoard(); }
});
function switchTab(tab) {
state.tab = tab; state.sort = 'rank'; state.direction = 1;
renderBoard();
}
byId('tab-pre').addEventListener('click', () => switchTab('pre'));
byId('tab-live').addEventListener('click', () => switchTab('live'));
document.querySelector('[role=tablist]').addEventListener('keydown', event => {
if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') { event.preventDefault(); switchTab(state.tab === 'live' ? 'pre' : 'live'); byId(state.tab === 'live' ? 'tab-live' : 'tab-pre').focus(); }
});
byId('show-all').addEventListener('change', event => { state.all = event.target.checked; renderBoard(); });
function renderSandboxControls() {
for (const [id, key] of [['ms','scale'],['mw','momentumWeight'],['aw','ageWeight']]) { byId(id).value = state.params[key]; byId(id + '-output').value = state.params[key].toFixed(2); }
}
function resetSandbox() { Object.assign(state.params, { scale: 1, momentumWeight: .5, ageWeight: .15 }); updateSandbox(); }
function updateSandbox() { renderSandboxControls(); rankSandbox(); renderBoard(); if (state.selected && data.rows.some(r => r.slug === state.selected)) openProtocol(state.selected); }
for (const [id, key] of [['ms','scale'],['mw','momentumWeight'],['aw','ageWeight']]) byId(id).addEventListener('input', event => { state.params[key] = Number(event.target.value); updateSandbox(); });
byId('reset-sandbox').addEventListener('click', resetSandbox);
renderSandboxControls();
byId('sandbox').open = sandboxActive();
function exportCsv() {
const live = state.tab === 'live';
const fields = columns().filter(([key]) => key !== '');
const cell = value => '"' + String(value ?? '').replaceAll('"', '""') + '"';
const lines = [fields.map(([, label]) => cell(label)).join(',')];
for (const r of visibleRows()) {
const values = { rank: displayedRank(r), name: r.name + (!live ? ` (model #${r.rank}${sandboxActive() ? `; sandbox #${sandboxRanks.get(r.slug)}; delta ${r.rank - sandboxRanks.get(r.slug)}` : ''})` : ''), status: live ? 'Live token' + (r.symbol ? ' · ' + r.symbol : '') : 'Pre-token', category: r.category ?? 'Uncategorized', chains: r.chains.join(' · '), tvl: r.tvl_usd, change: r.change_7d, age: r.age_days, multiple: r.multiple, value: live ? null : Math.round(sandboxValues.get(r.slug)), mcap: r.mcap_usd, ratio: live ? ratio(r) : null };
lines.push(fields.map(([key]) => cell(values[key])).join(','));
}
const blob = new Blob(['\uFEFF' + lines.join('\r\n') + '\r\n'], { type: 'text/csv;charset=utf-8' });
const url = URL.createObjectURL(blob), link = document.createElement('a');
link.href = url; link.download = `nightwatch-${state.tab}-${data.asOf}.csv`; document.body.append(link); link.click(); link.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000);
}
byId('export-csv').addEventListener('click', exportCsv);
function paletteActions() {
return [
{ label: 'Live tab', run: () => switchTab('live') },
{ label: 'Pre-token tab', run: () => switchTab('pre') },
{ label: `Show all ${data.stats.boardRows} in one model ranking`, run: () => { state.all = true; switchTab('pre'); } },
{ label: 'Export CSV', run: exportCsv }, { label: 'Reset sandbox', run: resetSandbox },
{ label: 'Methodology', run: () => byId('methodology').scrollIntoView() },
...data.rows.map(r => ({ label: `${r.name} · model #${r.rank}`, run: () => { switchTab('pre'); openProtocol(r.slug); } })),
].filter(a => a.label.toLowerCase().includes(byId('palette-search').value.toLowerCase().trim()));
}
function renderPalette() { byId('palette-actions').innerHTML = paletteActions().map((a, i) => `<button data-action="${i}">${escapeHtml(a.label)}</button>`).join('') || '<p>No matching signals or actions.</p>'; }
function openPalette() { byId('palette-search').value = ''; renderPalette(); byId('command-palette').showModal(); byId('palette-search').focus(); }
function runPaletteAction(index) { const action = paletteActions()[index]; if (action) { byId('command-palette').close(); action.run(); } }
byId('palette-search').addEventListener('input', renderPalette);
byId('palette-search').addEventListener('keydown', event => { if (event.key === 'Enter') { event.preventDefault(); runPaletteAction(0); } if (event.key === 'ArrowDown') { event.preventDefault(); byId('palette-actions').querySelector('button')?.focus(); } });
byId('palette-actions').addEventListener('click', event => { const button = event.target.closest('[data-action]'); if (button) runPaletteAction(Number(button.dataset.action)); });
byId('palette-actions').addEventListener('keydown', event => { if (event.key === 'ArrowDown' || event.key === 'ArrowUp') { event.preventDefault(); (event.key === 'ArrowDown' ? event.target.nextElementSibling : event.target.previousElementSibling)?.focus(); } });
byId('open-palette').addEventListener('click', openPalette);
byId('close-palette').addEventListener('click', () => byId('command-palette').close());
document.addEventListener('keydown', event => { if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') { event.preventDefault(); if (byId('protocol-detail').open) closeProtocol(); if (byId('command-palette').open) byId('command-palette').close(); else openPalette(); } });
function closeProtocol() { byId('protocol-detail').close(); }
byId('protocol-detail').addEventListener('close', () => {
const slug = state.selected;
state.selected = null;
syncViewUrl();
const sourceRow = [...document.querySelectorAll('#board-rows tr')].find(tr => tr.dataset.slug === slug);
if (sourceRow) { sourceRow.dataset.selected = 'false'; sourceRow.querySelector('button').focus({ preventScroll: true }); }
});
byId('close-detail').addEventListener('click', closeProtocol);
byId('protocol-detail').addEventListener('click', event => {
if (event.target !== byId('protocol-detail')) return;
const rect = event.target.getBoundingClientRect();
if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) closeProtocol();
});
byId('copy-link').addEventListener('click', async () => {
try { await navigator.clipboard.writeText(location.href); byId('copy-link').textContent = 'Link copied'; }
catch { byId('copy-link').textContent = 'View link is in the address bar'; }
});
byId('board-rows').addEventListener('click', event => {
const pin = event.target.closest('[data-pin]');
if (pin) { togglePin(pin.dataset.pin); return; }
const row = event.target.closest('tr[data-slug]'); if (row) openProtocol(row.dataset.slug);
});
byId('board').querySelector('thead').addEventListener('click', event => {
const button = event.target.closest('[data-sort]'); if (!button) return;
const next = button.dataset.sort;
state.direction = state.sort === next ? -state.direction : ['rank','name','category','chains','status'].includes(next) ? 1 : -1;
state.sort = next; renderBoard();
});
byId('filters').addEventListener('submit', event => event.preventDefault());
byId('search').addEventListener('input', event => { state.q = event.target.value; renderBoard(); });
for (const [id, key] of [['category', 'category'], ['chain', 'chain'], ['minimum', 'min'], ['watch', 'watch']]) {
byId(id).addEventListener('change', event => {
state[key] = key === 'watch' ? event.target.checked : key === 'min' ? Number(event.target.value) : event.target.value;
renderBoard();
});
}
function resetFilters() {
Object.assign(state, { q: '', category: '', chain: '', min: 0, watch: false });
byId('search').value = ''; byId('category').value = ''; byId('chain').value = ''; byId('minimum').value = '0'; byId('watch').checked = false;
renderBoard();
}
byId('reset').addEventListener('click', resetFilters);
byId('empty-reset').addEventListener('click', resetFilters);
rankSandbox();
renderOverview();
renderCompare();
renderBoard();
if (query.get('view') === 'detail' && query.get('slug')) openProtocol(query.get('slug'));
window.__radarReady = true;
})();
