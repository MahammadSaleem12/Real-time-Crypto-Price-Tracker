// ─────────────────────────────────────────────
// js/data.js — Coin IDs, watchlist state
// ─────────────────────────────────────────────

// CoinGecko IDs for the coins we track
const COIN_IDS = [
  'bitcoin', 'ethereum', 'tether', 'binancecoin', 'solana',
  'ripple', 'usd-coin', 'staked-ether', 'dogecoin', 'cardano',
  'avalanche-2', 'tron', 'chainlink', 'polkadot', 'shiba-inu',
  'polygon', 'near', 'litecoin', 'uniswap', 'internet-computer'
];

// Watchlist persisted in localStorage
const Watchlist = {
  _key: 'cryptex_watchlist',

  get() {
    try { return JSON.parse(localStorage.getItem(this._key)) || []; }
    catch { return []; }
  },

  toggle(id) {
    const list = this.get();
    const idx  = list.indexOf(id);
    if (idx === -1) list.push(id);
    else            list.splice(idx, 1);
    localStorage.setItem(this._key, JSON.stringify(list));
    return idx === -1; // true = added
  },

  has(id) {
    return this.get().includes(id);
  }
};

// Cached previous prices for flash animation
const prevPrices = {};
