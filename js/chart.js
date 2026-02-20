// ─────────────────────────────────────────────
// js/chart.js — Canvas sparkline renderer
// ─────────────────────────────────────────────

const Chart = {

  // Draw a mini sparkline in a small canvas
  drawSparkline(canvas, prices, isPositive) {
    if (!canvas || !prices || prices.length < 2) return;

    const dpr = window.devicePixelRatio || 1;
    const W   = canvas.offsetWidth  || 90;
    const H   = canvas.offsetHeight || 36;

    canvas.width  = W * dpr;
    canvas.height = H * dpr;

    const ctx = canvas.getContext('2d');
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, W, H);

    const min    = Math.min(...prices);
    const max    = Math.max(...prices);
    const range  = max - min || 1;
    const pad    = 4;
    const color  = isPositive ? '#00e676' : '#ff3b5c';

    const points = prices.map((p, i) => ({
      x: pad + (i / (prices.length - 1)) * (W - pad * 2),
      y: H - pad - ((p - min) / range) * (H - pad * 2)
    }));

    // Fill gradient
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, isPositive ? 'rgba(0,230,118,0.25)' : 'rgba(255,59,92,0.25)');
    grad.addColorStop(1, 'transparent');

    ctx.beginPath();
    ctx.moveTo(points[0].x, points[0].y);
    for (let i = 1; i < points.length; i++) {
      const cp1x = (points[i-1].x + points[i].x) / 2;
      ctx.bezierCurveTo(cp1x, points[i-1].y, cp1x, points[i].y, points[i].x, points[i].y);
    }
    ctx.lineTo(points[points.length - 1].x, H);
    ctx.lineTo(points[0].x, H);
    ctx.closePath();
    ctx.fillStyle = grad;
    ctx.fill();

    // Line
    ctx.beginPath();
    ctx.moveTo(points[0].x, points[0].y);
    for (let i = 1; i < points.length; i++) {
      const cp1x = (points[i-1].x + points[i].x) / 2;
      ctx.bezierCurveTo(cp1x, points[i-1].y, cp1x, points[i].y, points[i].x, points[i].y);
    }
    ctx.strokeStyle = color;
    ctx.lineWidth   = 1.5;
    ctx.stroke();

    // End dot
    const last = points[points.length - 1];
    ctx.beginPath();
    ctx.arc(last.x, last.y, 2.5, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
  },

  // Draw a larger chart in the modal
  drawModalChart(canvas, prices, isPositive) {
    if (!canvas || !prices || prices.length < 2) return;

    const dpr = window.devicePixelRatio || 1;
    const W   = canvas.offsetWidth  || 520;
    const H   = canvas.offsetHeight || 120;

    canvas.width  = W * dpr;
    canvas.height = H * dpr;

    const ctx = canvas.getContext('2d');
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, W, H);

    const min   = Math.min(...prices);
    const max   = Math.max(...prices);
    const range = max - min || 1;
    const padX  = 16, padY = 16;
    const color = isPositive ? '#00e676' : '#ff3b5c';

    const points = prices.map((p, i) => ({
      x: padX + (i / (prices.length - 1)) * (W - padX * 2),
      y: padY + (1 - (p - min) / range) * (H - padY * 2)
    }));

    // Grid lines (horizontal)
    ctx.strokeStyle = 'rgba(255,255,255,0.04)';
    ctx.lineWidth   = 1;
    for (let i = 0; i <= 4; i++) {
      const y = padY + (i / 4) * (H - padY * 2);
      ctx.beginPath();
      ctx.moveTo(padX, y);
      ctx.lineTo(W - padX, y);
      ctx.stroke();
    }

    // Fill gradient
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, isPositive ? 'rgba(0,230,118,0.2)' : 'rgba(255,59,92,0.2)');
    grad.addColorStop(1, 'transparent');

    ctx.beginPath();
    ctx.moveTo(points[0].x, points[0].y);
    for (let i = 1; i < points.length; i++) {
      const cpx = (points[i-1].x + points[i].x) / 2;
      ctx.bezierCurveTo(cpx, points[i-1].y, cpx, points[i].y, points[i].x, points[i].y);
    }
    ctx.lineTo(points[points.length-1].x, H);
    ctx.lineTo(points[0].x, H);
    ctx.closePath();
    ctx.fillStyle = grad;
    ctx.fill();

    // Main line with glow
    ctx.shadowColor = color;
    ctx.shadowBlur  = 6;
    ctx.beginPath();
    ctx.moveTo(points[0].x, points[0].y);
    for (let i = 1; i < points.length; i++) {
      const cpx = (points[i-1].x + points[i].x) / 2;
      ctx.bezierCurveTo(cpx, points[i-1].y, cpx, points[i].y, points[i].x, points[i].y);
    }
    ctx.strokeStyle = color;
    ctx.lineWidth   = 2;
    ctx.stroke();
    ctx.shadowBlur  = 0;

    // High / Low labels
    ctx.font      = `bold 10px 'Rajdhani', sans-serif`;
    ctx.fillStyle = 'rgba(200,216,240,0.4)';
    ctx.textAlign = 'right';
    ctx.fillText(`H: $${max.toLocaleString(undefined, {maximumFractionDigits: 2})}`, W - padX, padY - 2);
    ctx.fillText(`L: $${min.toLocaleString(undefined, {maximumFractionDigits: 2})}`, W - padX, H - 2);
  }
};
