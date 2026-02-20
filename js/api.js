// ─────────────────────────────────────────────
// js/api.js — CoinGecko API polling
// ─────────────────────────────────────────────

const API = {
  BASE: 'https://api.coingecko.com/api/v3',

  // Fetch market data for all tracked coins
  async getMarkets() {
    const ids = COIN_IDS.join(',');
    const url = `${this.BASE}/coins/markets?vs_currency=usd` +
      `&ids=${ids}` +
      `&order=market_cap_desc` +
      `&per_page=${COIN_IDS.length}` +
      `&page=1` +
      `&sparkline=true` +
      `&price_change_percentage=24h`;

    const res  = await fetch(url);
    if (!res.ok) throw new Error(`API error ${res.status}`);
    return res.json();
  },

  // Fetch global market stats
  async getGlobal() {
    const res = await fetch(`${this.BASE}/global`);
    if (!res.ok) throw new Error(`API error ${res.status}`);
    const data = await res.json();
    return data.data;
  },

  // Fetch both in parallel
  async fetchAll() {
    const [markets, global] = await Promise.all([
      this.getMarkets(),
      this.getGlobal()
    ]);
    return { markets, global };
  }
};

// ── Polling controller ──────────────────────
const Poller = {
  intervalMs:  10000,
  _timer:      null,
  _barTimer:   null,
  _startedAt:  null,

  start(callback) {
    this._run(callback);
    this._scheduleNext(callback);
  },

  _scheduleNext(callback) {
    clearTimeout(this._timer);
    this._timer = setTimeout(() => {
      this._run(callback);
      this._scheduleNext(callback);
    }, this.intervalMs);
    this._animateBar();
  },

  _run(callback) {
    this._startedAt = Date.now();
    callback();
  },

  setInterval(ms, callback) {
    this.intervalMs = ms;
    clearTimeout(this._timer);
    this._scheduleNext(callback);
  },

  _animateBar() {
    const bar = document.getElementById('refresh-bar');
    if (!bar) return;

    // Reset
    bar.style.transition = 'none';
    bar.style.transform  = 'scaleX(1)';

    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        bar.style.transition = `transform ${this.intervalMs}ms linear`;
        bar.style.transform  = 'scaleX(0)';
      });
    });
  },

  stop() {
    clearTimeout(this._timer);
  }
};
