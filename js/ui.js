// ─────────────────────────────────────────────
// js/ui.js — DOM rendering & interactions
// ─────────────────────────────────────────────

/* ── State ── */
let allCoins   = [];
let activeFilter = 'all';
let searchQuery  = '';
let sortMode     = 'rank';

/* ── Formatters ── */
const fmt = {
  price(n) {
    if (n === null || n === undefined) return '—';
    if (n >= 1000)  return '$' + n.toLocaleString(undefined, { maximumFractionDigits: 2 });
    if (n >= 1)     return '$' + n.toFixed(4);
    return '$' + n.toFixed(6);
  },
  large(n) {
    if (!n) return '—';
    if (n >= 1e12) return '$' + (n / 1e12).toFixed(2) + 'T';
    if (n >= 1e9)  return '$' + (n / 1e9).toFixed(2)  + 'B';
    if (n >= 1e6)  return '$' + (n / 1e6).toFixed(2)  + 'M';
    return '$' + n.toLocaleString();
  },
  supply(n, sym) {
    if (!n) return '—';
    if (n >= 1e9) return (n / 1e9).toFixed(2) + 'B ' + sym;
    if (n >= 1e6) return (n / 1e6).toFixed(2) + 'M ' + sym;
    return n.toLocaleString() + ' ' + sym;
  },
  pct(n) {
    if (n === null || n === undefined) return '—';
    return (n >= 0 ? '▲ ' : '▼ ') + Math.abs(n).toFixed(2) + '%';
  },
  time(d) {
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  }
};

/* ── Render global stats bar ── */
function renderStats(global) {
  if (!global) return;
  const mcap  = global.total_market_cap?.usd;
  const vol   = global.total_volume?.usd;
  const btcd  = global.market_cap_percentage?.btc;
  const coins = global.active_cryptocurrencies;
  const mkts  = global.markets;

  document.getElementById('stat-mcap').textContent    = fmt.large(mcap);
  document.getElementById('stat-vol').textContent     = fmt.large(vol);
  document.getElementById('stat-btcd').textContent    = btcd ? btcd.toFixed(1) + '%' : '—';
  document.getElementById('stat-coins').textContent   = coins?.toLocaleString() ?? '—';
  document.getElementById('stat-markets').textContent = mkts?.toLocaleString() ?? '—';
}

/* ── Render coin list ── */
function renderCoins(coins) {
  allCoins = coins;
  applyFilters();
  document.getElementById('last-update').textContent =
    'Updated ' + fmt.time(new Date());
}

/* ── Apply search / filter / sort ── */
function applyFilters() {
  let list = [...allCoins];

  // Search
  if (searchQuery) {
    list = list.filter(c =>
      c.name.toLowerCase().includes(searchQuery) ||
      c.symbol.toLowerCase().includes(searchQuery)
    );
  }

  // Category filter
  if (activeFilter === 'gainers') list = list.filter(c => c.price_change_percentage_24h > 0);
  if (activeFilter === 'losers')  list = list.filter(c => c.price_change_percentage_24h < 0);
  if (activeFilter === 'watchlist') list = list.filter(c => Watchlist.has(c.id));

  // Sort
  switch (sortMode) {
    case 'price-desc': list.sort((a,b) => b.current_price - a.current_price);              break;
    case 'price-asc':  list.sort((a,b) => a.current_price - b.current_price);              break;
    case 'change-desc':list.sort((a,b) => b.price_change_percentage_24h - a.price_change_percentage_24h); break;
    case 'change-asc': list.sort((a,b) => a.price_change_percentage_24h - b.price_change_percentage_24h); break;
    case 'mcap':       list.sort((a,b) => b.market_cap - a.market_cap);                    break;
    default:           list.sort((a,b) => a.market_cap_rank - b.market_cap_rank);           break;
  }

  paintRows(list);
}

/* ── Paint coin rows ── */
function paintRows(list) {
  const container = document.getElementById('coin-list');
  container.innerHTML = '';

  if (!list.length) {
    container.innerHTML = `
      <div class="empty-state">
        <div class="empty-icon">⊘</div>
        <div>NO COINS MATCH</div>
      </div>`;
    return;
  }

  list.forEach((coin, idx) => {
    const isPos    = coin.price_change_percentage_24h >= 0;
    const inWatch  = Watchlist.has(coin.id);
    const sparkPrices = coin.sparkline_in_7d?.price ?? [];

    const row = document.createElement('div');
    row.className = 'coin-row';
    row.style.animationDelay = `${idx * 0.03}s`;
    row.dataset.id = coin.id;

    row.innerHTML = `
      <div class="coin-rank">${coin.market_cap_rank ?? '—'}</div>
      <div class="coin-identity">
        <img class="coin-icon" src="${coin.image}" alt="${coin.name}" loading="lazy" />
        <div class="coin-name-group">
          <div class="coin-name">${coin.name}</div>
          <div class="coin-symbol">${coin.symbol}</div>
        </div>
      </div>
      <div class="coin-price" id="price-${coin.id}">${fmt.price(coin.current_price)}</div>
      <div class="coin-change ${isPos ? 'positive' : 'negative'}">
        ${fmt.pct(coin.price_change_percentage_24h)}
      </div>
      <div class="coin-mcap">${fmt.large(coin.market_cap)}</div>
      <div class="coin-vol">${fmt.large(coin.total_volume)}</div>
      <div class="coin-supply">${fmt.supply(coin.circulating_supply, coin.symbol.toUpperCase())}</div>
      <div class="coin-spark">
        <canvas class="spark-canvas" width="90" height="36" style="width:90px;height:36px"></canvas>
      </div>
      <button class="watch-star ${inWatch ? 'active' : ''}"
              data-id="${coin.id}" title="Toggle watchlist">
        ${inWatch ? '★' : '☆'}
      </button>
    `;

    // Flash on price change
    const prev = prevPrices[coin.id];
    if (prev !== undefined && prev !== coin.current_price) {
      row.classList.add(coin.current_price > prev ? 'flash-up' : 'flash-down');
      setTimeout(() => row.classList.remove('flash-up', 'flash-down'), 800);
    }
    prevPrices[coin.id] = coin.current_price;

    container.appendChild(row);

    // Draw sparkline after DOM insert
    const canvas = row.querySelector('.spark-canvas');
    requestAnimationFrame(() => Chart.drawSparkline(canvas, sparkPrices, isPos));

    // Row click → modal
    row.addEventListener('click', e => {
      if (e.target.classList.contains('watch-star')) return;
      openModal(coin);
    });

    // Star click
    row.querySelector('.watch-star').addEventListener('click', e => {
      e.stopPropagation();
      toggleWatchlist(coin.id, e.currentTarget);
    });
  });
}

/* ── Toggle watchlist ── */
function toggleWatchlist(id, btn) {
  const added = Watchlist.toggle(id);
  btn.textContent = added ? '★' : '☆';
  btn.classList.toggle('active', added);
  showToast(added ? '★ Added to watchlist' : '☆ Removed from watchlist', 'info');

  if (activeFilter === 'watchlist') applyFilters();
}

/* ── Modal ── */
function openModal(coin) {
  const isPos     = coin.price_change_percentage_24h >= 0;
  const inWatch   = Watchlist.has(coin.id);
  const prices    = coin.sparkline_in_7d?.price ?? [];
  const overlay   = document.getElementById('modal-overlay');

  document.getElementById('modal-icon').src       = coin.image;
  document.getElementById('modal-icon').alt       = coin.name;
  document.getElementById('modal-name').textContent   = coin.name;
  document.getElementById('modal-symbol').textContent = coin.symbol.toUpperCase();
  document.getElementById('modal-price').textContent  = fmt.price(coin.current_price);

  const chEl = document.getElementById('modal-change');
  chEl.textContent = fmt.pct(coin.price_change_percentage_24h);
  chEl.className   = `modal-change ${isPos ? 'positive' : 'negative'}`;

  const watchBtn = document.getElementById('modal-watch-btn');
  watchBtn.textContent = inWatch ? '★ In Watchlist' : '☆ Watchlist';
  watchBtn.className   = `modal-watch-btn${inWatch ? ' active' : ''}`;
  watchBtn.onclick     = () => {
    const added = Watchlist.toggle(coin.id);
    watchBtn.textContent = added ? '★ In Watchlist' : '☆ Watchlist';
    watchBtn.classList.toggle('active', added);
    // sync row star
    const rowStar = document.querySelector(`.watch-star[data-id="${coin.id}"]`);
    if (rowStar) {
      rowStar.textContent = added ? '★' : '☆';
      rowStar.classList.toggle('active', added);
    }
    showToast(added ? '★ Added to watchlist' : '☆ Removed from watchlist', 'info');
  };

  // Stats grid
  const stats = [
    { label: 'MARKET CAP',     value: fmt.large(coin.market_cap) },
    { label: '24H VOLUME',     value: fmt.large(coin.total_volume) },
    { label: 'RANK',           value: `#${coin.market_cap_rank ?? '—'}` },
    { label: 'ALL TIME HIGH',  value: fmt.price(coin.ath) },
    { label: 'ATH CHANGE',     value: coin.ath_change_percentage?.toFixed(2) + '%' },
    { label: 'CIRCULATING',    value: fmt.supply(coin.circulating_supply, coin.symbol.toUpperCase()) },
  ];

  document.getElementById('modal-stats-grid').innerHTML = stats.map(s => `
    <div class="modal-stat">
      <div class="modal-stat-label">${s.label}</div>
      <div class="modal-stat-value">${s.value}</div>
    </div>
  `).join('');

  overlay.classList.add('open');

  // Draw modal chart after layout
  requestAnimationFrame(() => {
    const canvas = document.getElementById('modal-canvas');
    Chart.drawModalChart(canvas, prices, isPos);
  });
}

function closeModal() {
  document.getElementById('modal-overlay').classList.remove('open');
}

/* ── Toast ── */
let _toastTimer;
function showToast(msg, type = 'success') {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.className   = `toast ${type} show`;
  clearTimeout(_toastTimer);
  _toastTimer = setTimeout(() => t.classList.remove('show'), 2800);
}

/* ── Error state ── */
function showError(msg) {
  const container = document.getElementById('coin-list');
  container.innerHTML = `
    <div class="empty-state">
      <div class="empty-icon">⚠</div>
      <div>${msg}</div>
    </div>`;
  document.getElementById('last-update').textContent = 'Failed to fetch';
  showToast('⚠ ' + msg, 'error');
}

/* ── Wire up controls ── */
function bindControls() {
  // Search
  document.getElementById('search-input').addEventListener('input', e => {
    searchQuery = e.target.value.toLowerCase().trim();
    applyFilters();
  });

  // Filter buttons
  document.querySelectorAll('.filter-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      activeFilter = btn.dataset.filter;
      applyFilters();
    });
  });

  // Sort
  document.getElementById('sort-select').addEventListener('change', e => {
    sortMode = e.target.value;
    applyFilters();
  });

  // Interval buttons
  document.querySelectorAll('.interval-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.interval-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      const sec = parseInt(btn.dataset.sec);
      Poller.setInterval(sec * 1000, fetchAndRender);
      showToast(`↺ Refresh set to ${sec}s`, 'info');
    });
  });

  // Modal close
  document.getElementById('modal-close').addEventListener('click', closeModal);
  document.getElementById('modal-overlay').addEventListener('click', e => {
    if (e.target === e.currentTarget) closeModal();
  });

  // ESC key
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') closeModal();
  });
}
