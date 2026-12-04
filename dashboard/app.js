'use strict';
(() => {
  const data = window.RADAR_DATA;
  const byId = id => document.getElementById(id);
  if (!data || !Array.isArray(data.rows) || !data.rows.length) {
    byId('result-count').textContent = 'Snapshot unavailable. Run main.ts and open the output dashboard with its sibling data.js.';
    return;
  }
  const escapeHtml = text => String(text ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const dollar = n => '$' + Math.round(n).toLocaleString('en-US');
  const compactDollar = n => '$' + (n >= 1e9 ? (n / 1e9).toFixed(2) + 'B' : n >= 1e6 ? (n / 1e6).toFixed(2) + 'M' : (n / 1e3).toFixed(0) + 'K');
  const percent = n => n === null ? '—' : (n > 0 ? '+' : '') + n.toFixed(2) + '%';
  const multiple = n => n.toFixed(3) + '×';
  const ageLabel = n => n === null ? '—' : n.toLocaleString('en-US') + 'd';
  const plural = (n, singular, other = singular + 's') => n === 1 ? singular : other;
  const keys = { rank: 'rank', value: 'implied_value_usd', tvl: 'tvl_usd', change: 'change_7d', age: 'age_days' };
  const sortNames = { rank: 'Rank', value: 'Implied value', tvl: 'TVL', change: '7d TVL', age: 'Age' };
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
    selected: null };
  const allCategories = [...new Set(data.rows.map(r => r.category ?? 'Uncategorized'))].sort();
  const allChains = [...new Set(data.rows.flatMap(r => r.chains))].sort();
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
      ['No-token-record pool', s.pool, `${s.excluded} token-record rows set aside`, ''],
      ['Ranked signals', s.boardRows, 'top 250 + watchlist inclusions', 'accent'],
      ['Watchlist covered', `${s.watchlistCovered}<small> / ${s.watchlistTotal}</small>`, 'all required research signals', 'watch'],
      ['Token sample', s.tokenSample, 'positive market cap & TVL', ''],
      ['Global median', multiple(s.globalMedian), 'market cap / TVL anchor', 'accent'],
    ];
    byId('stats').innerHTML = stats.map(([label, value, note, type]) => `<div class="stat ${type}"><div class="stat-label">${label}</div><div class="stat-number">${value}</div><div class="stat-note">${note}</div></div>`).join('');
    byId('pool-explanation').textContent = `From ${s.scanned} protocols, ${s.pool} have both gecko_id and symbol null: they record no token. The board takes the top 250 by full-precision implied value, adds any missing watchlist protocols and re-ranks. It covers ${s.watchlistCovered}/${s.watchlistTotal} watchlist slugs; wrapped, bridged and exchange-linked products may still appear outside the watchlist. ${s.excluded} records with either token identifier are set aside.`;
    byId('sample-explanation').textContent = `${s.tokenSample} protocols have both market cap > 0 and TVL > 0. Their median market-cap-to-TVL ratio is ${s.globalMedian.toFixed(6)}×. An even-count median averages the two middle values. Negative, zero or missing market caps are excluded. The sample calibrates the model; its protocols do not automatically enter the board.`;
    byId('category-multiples').innerHTML = data.categoryMultiples.map(c => `<tr><td>${escapeHtml(c.category)}</td><td class="numeric">${c.n}</td><td class="numeric">${c.median === null ? '—' : multiple(c.median)}</td><td class="numeric">${multiple(c.multiple)}</td></tr>`).join('');
    byId('caveat-text').textContent = `Frozen as of ${data.asOf}; source: the sealed DefiLlama snapshot. “Records no token” is a database condition, not proof that a token does not trade. Implied value is this model's claim, not a prediction, target, launch probability, valuation of an actual token, or a claim made by make.fun. TVL can include wrapped or overlapping assets. Market cap / TVL is not FDV / TVL. Ranking uses unrounded estimates; dollars are rounded once, and exact ties break by slug.`;
  }

  const searchText = new Map(data.rows.map(r => [r.slug, [r.name, r.slug, r.category, ...r.chains].join(' ').toLocaleLowerCase('en-US')]));
  function filteredRows() {
    const words = state.q.toLocaleLowerCase('en-US').trim().split(/\s+/).filter(Boolean);
    return data.rows.filter(r => words.every(w => searchText.get(r.slug).includes(w)) && (!state.category || (r.category ?? 'Uncategorized') === state.category) && (!state.chain || r.chains.includes(state.chain)) && r.tvl_usd >= state.min && (!state.watch || r.watchlist)).sort((a, b) => {
      const av = a[keys[state.sort]], bv = b[keys[state.sort]];
      if (av === null && bv !== null) return 1;
      if (bv === null && av !== null) return -1;
      return ((av ?? 0) - (bv ?? 0)) * state.direction || a.rank - b.rank;
    });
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
    const suffix = params.size ? '?' + params.toString() : '';
    try { history.replaceState(null, '', location.pathname + suffix + location.hash); } catch { /* Static file hosts may restrict history operations. */ }
  }
  const iconColors = [['#91baff', '#14243b', '#294666'], ['#62dec9', '#102c30', '#285352'], ['#c1a3ed', '#27203a', '#493b61'], ['#ebbf81', '#30271e', '#5c4832']];
  function protocolIcon(row) {
    const hash = [...row.slug].reduce((n, c) => (n + c.charCodeAt(0)) % 4, 0);
    const [color, bg, line] = iconColors[hash];
    const initials = row.name.split(/[\s-]+/).slice(0, 2).map(p => p[0] || '').join('').toUpperCase();
    return `<span aria-hidden="true" class="protocol-icon" style="--icon-color:${color};--icon-bg:${bg};--icon-line:${line}">${escapeHtml(initials)}</span>`;
  }
  function renderBoard() {
    const rows = filteredRows();
    const maximum = data.rows[0].implied_value_usd;
    byId('board-rows').innerHTML = rows.map(r => `<tr data-slug="${escapeHtml(r.slug)}" data-selected="${r.slug === state.selected}">
      <td class="rank-number rank-cell">${String(r.rank).padStart(2, '0')}</td>
      <td class="protocol-cell"><button type="button" class="protocol-button" aria-label="Investigate ${escapeHtml(r.name)}">${protocolIcon(r)}<span><span class="protocol-name">${escapeHtml(r.name)}</span>${r.watchlist ? '<span class="watch-badge" title="On the snapshot watchlist">★ WATCH</span>' : ''}<span class="protocol-slug">${escapeHtml(r.slug)}</span></span></button></td>
      <td class="category-cell">${escapeHtml(r.category ?? 'Uncategorized')}</td>
      <td class="chain-cell" title="${escapeHtml(r.chains.join(', '))}">${escapeHtml(r.chains.slice(0, 2).join(' · ') || 'Unreported')}${r.chains.length > 2 ? `<small>+${r.chains.length - 2}</small>` : ''}</td>
      <td class="numeric" title="${dollar(r.tvl_usd)}">${compactDollar(r.tvl_usd)}</td>
      <td class="numeric ${r.change_7d === null ? 'muted' : r.change_7d >= 0 ? 'positive' : 'negative'}">${percent(r.change_7d)}</td>
      <td class="numeric age-value" title="${r.listed_at ? 'Tracked since ' + escapeHtml(r.listed_at) : 'Listing date unreported; no age premium'}">${ageLabel(r.age_days)}</td>
      <td class="numeric multiple-value" title="${escapeHtml(r.category ?? 'Global fallback')} · n=${r.multiple_n}">${multiple(r.multiple)}</td>
      <td class="numeric value-cell" title="${dollar(r.implied_value_usd)}"><span class="value-number">${compactDollar(r.implied_value_usd)}</span><div class="value-bar" aria-hidden="true"><i style="width:${r.implied_value_usd / maximum * 100}%"></i></div></td><td class="row-arrow" aria-hidden="true">↗</td>
    </tr>`).join('');
    byId('empty-state').hidden = rows.length !== 0;
    const watchCount = rows.filter(r => r.watchlist).length;
    byId('result-count').innerHTML = `<strong>${rows.length}</strong> of ${data.rows.length} ${plural(data.rows.length, 'signal')} <span class="divider">/</span> <span class="watch-dot">★</span>${watchCount} watchlist`;
    byId('sort-label').textContent = sortNames[state.sort] + (state.direction === 1 ? ' ↑' : ' ↓');
    document.querySelectorAll('[data-sort]').forEach(button => {
      const current = button.dataset.sort === state.sort;
      button.parentElement.removeAttribute('aria-sort');
      if (current) button.parentElement.setAttribute('aria-sort', state.direction === 1 ? 'ascending' : 'descending');
      button.querySelector('span').textContent = current ? state.direction === 1 ? '↑' : '↓' : '↕';
    });
    syncViewUrl();
  }
  const highlightCosts = text => escapeHtml(text).replace(/\$[\d,]+(?:[–-]\$?[\d,]+)?/g, '<span class="cost">$&</span>').replace(/\b\d+[ -](?:days?|weeks?|months?)\b/g, '<span class="horizon">$&</span>');
  function openProtocol(slug) {
    const row = data.rows.find(r => r.slug === slug);
    if (!row) return;
    state.selected = slug;
    byId('detail-rank').textContent = '#' + row.rank;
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
      <p class="formula-line" aria-label="Valuation formula">${dollar(row.tvl_usd)} TVL × ${row.multiple.toFixed(6)} (${category}, n=${row.multiple_n}) × ${row.momentum_factor.toFixed(6)} (7d clamped to ${percent(row.clamped_change_7d)}) × ${row.age_factor.toFixed(6)} (age ${row.age_days === null ? 'unreported' : row.age_days.toLocaleString('en-US') + ' days'}) = <strong>${dollar(row.implied_value_usd)}</strong></p>
      <div class="detail-layout"><section class="detail-summary"><h3>Position context</h3><div class="detail-tags"><span class="detail-tag">${category}</span>${row.chains.map(c => `<span class="detail-tag">${escapeHtml(c)}</span>`).join('') || '<span class="detail-tag">Chains unreported</span>'}<span class="${row.watchlist ? 'watch-badge' : 'detail-tag'}">${row.watchlist ? '★ On watchlist' : 'Outside watchlist'}</span></div>
      <div class="breakdown-title">THE FOUR INPUTS</div><div class="detail-metrics">${metric('Locked value', compactDollar(row.tvl_usd), dollar(row.tvl_usd) + ' snapshot TVL')}${metric('Category anchor', multiple(row.multiple), sampleNote)}${metric('Momentum factor', row.momentum_factor.toFixed(4) + '×', rawChange + ' raw 7d TVL change')}${metric('Age premium', '+' + ((row.age_factor - 1) * 100).toFixed(2) + '%', ageNote)}</div>
      <div class="value-attribution"><div class="attribution-heading">VALUE ATTRIBUTION <span>${escapeHtml(calibrationLabel)}</span></div><dl><div><dt>TVL × category anchor</dt><dd>${dollar(tvlAnchorValue)}</dd></div><div><dt>7d momentum adjustment</dt><dd class="${momentumAdjustment < 0 ? 'negative' : 'positive'}">${signedDollars(momentumAdjustment)}</dd></div><div><dt>Tracking-age premium</dt><dd class="positive">${signedDollars(ageAdjustment)}</dd></div><div class="attribution-total"><dt>Model-implied value</dt><dd>${dollar(row.implied_value_usd)}</dd></div></dl><p>${row.multiple_n ? (priorWeight * 100).toFixed(1) + '% global prior weight in log space.' : 'No local median; 100% global anchor.'} Uses full precision; displayed terms round independently.</p></div>
      <div class="detail-warning"><strong>${row.watchlist ? 'Watchlist ≠ eligibility.' : 'Model size ≠ launch likelihood.'}</strong> ${row.watchlist ? 'This slug meets the sealed watchlist rule; it is not a token or airdrop confirmation.' : 'The broad pool includes bridges, wrapped assets and exchange-linked products. Check the parent asset, issuer and actual token status before using this plan.'} ${row.multiple_n < 3 ? 'This category has thin local evidence; the global prior carries much of its multiple. ' : ''}Listed date is tracking history. TVL is not revenue, and the implied value does not estimate a circulating supply or your reward.</div>
      <button type="button" id="detail-method" class="text-button">Read calibration and caveats ↗</button></section>
      <section class="detail-farm"><div class="farm-heading"><h3>The field plan</h3><span>6 steps / 4-week review cycle</span></div><div class="budget-strip"><span>Starting capital <b>${row.starting_capital}</b></span><span>Total fee cap <b>${row.fee_budget}</b></span></div><ol class="farm-plan">${row.farm_steps.map(s => `<li>${highlightCosts(s)}</li>`).join('')}</ol></section></div>`;
    byId('detail-method').addEventListener('click', () => { closeProtocol(); byId('methodology').scrollIntoView({ behavior: 'smooth' }); });
    byId('copy-link').textContent = 'Copy view link';
    if (!byId('protocol-detail').open) byId('protocol-detail').showModal();
    byId('protocol-detail').scrollTop = 0;
    document.querySelectorAll('#board-rows tr').forEach(tr => tr.dataset.selected = String(tr.dataset.slug === slug));
    syncViewUrl();
  }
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
  byId('board-rows').addEventListener('click', event => { const row = event.target.closest('tr[data-slug]'); if (row) openProtocol(row.dataset.slug); });
  document.querySelectorAll('[data-sort]').forEach(button => button.addEventListener('click', () => {
    const next = button.dataset.sort;
    state.direction = state.sort === next ? -state.direction : next === 'rank' ? 1 : -1;
    state.sort = next;
    renderBoard();
  }));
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
  renderOverview();
  renderBoard();
  if (query.get('view') === 'detail' && query.get('slug')) openProtocol(query.get('slug'));
  window.__radarReady = true;
})();
