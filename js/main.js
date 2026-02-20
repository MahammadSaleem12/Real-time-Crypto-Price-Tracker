// ─────────────────────────────────────────────
// js/main.js — App bootstrap & fetch orchestration
// ─────────────────────────────────────────────

/* ── Main fetch + render cycle ── */
async function fetchAndRender() {
  try {
    const { markets, global } = await API.fetchAll();
    renderStats(global);
    renderCoins(markets);

    // Remove skeleton on first successful load
    const skel = document.getElementById('skeleton');
    if (skel) skel.remove();

  } catch (err) {
    console.error('Fetch error:', err);

    // Rate-limit friendly message
    if (err.message.includes('429')) {
      showError('Rate limited — slow down requests');
    } else if (!navigator.onLine) {
      showError('No internet connection');
    } else {
      showError('Failed to load data — retrying...');
    }
  }
}

/* ── Boot ── */
(function init() {
  bindControls();
  Poller.start(fetchAndRender);
})();
