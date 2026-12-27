// Turns a trip into one picture to send to someone. It is drawn here on the device and nothing is uploaded.
import {scene} from './banners.js';

const W = 1080, M = 44, PAD = 34, TIME = 236, ART = 270;
const INK = '#17161c', SOFT = '#5c5966', PANEL = '#f3f1f8', LINE = '#cfcbd9', ACT = '#4b2ad1', YELLOW = '#ffd23f';

// "color-mix(in srgb,#a,#b)" as a plain color, because not every canvas can read it
function plain(c) {
  const m = /^color-mix\(in srgb,\s*(#[0-9a-f]{6}),\s*(#[0-9a-f]{6})\)$/i.exec(c);
  if (!m) return c;
  const [a, b] = [m[1], m[2]].map(x => [1, 3, 5].map(i => parseInt(x.slice(i, i + 2), 16)));
  return `rgb(${a.map((v, i) => Math.round((v + b[i]) / 2)).join(',')})`;
}

function artwork(svg) {
  const w = Math.max(W, ART * 7), tag = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${w / 7}" `;
  return new Promise((ok, no) => {
    const i = new Image();
    i.onload = () => ok(i); i.onerror = () => no(Error('The banner could not be drawn'));
    i.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg.replace('<svg ', tag));
  });
}

/* trip: the saved trip. codes: include confirmation numbers. fmt: the app's date and address helpers and plane shape */
export async function tripPicture(trip, codes, fmt) {
  const canvas = document.createElement('canvas'), c = canvas.getContext('2d'), later = [];
  const family = getComputedStyle(document.body).fontFamily;
  const font = (size, weight = 400) => `${weight} ${size}px ${family}`;
  const look = scene(trip), v = Object.fromEntries(look.style.split(';').map(x => { const i = x.indexOf(':'); return [x.slice(0, i), plain(x.slice(i + 1))]; }));
  const art = await artwork(look.art);

  // Everything is measured first and drawn afterwards, once the full height is known
  const wrap = (text, f, width) => {
    c.font = f; const lines = []; let line = '';
    for (let word of String(text).split(/[ \n]+/)) {
      while (c.measureText(word).width > width && word.length > 1) {   // a single word wider than the card
        let n = word.length; while (n > 1 && c.measureText(word.slice(0, n)).width > width) n--;
        if (line) { lines.push(line); line = ''; }
        lines.push(word.slice(0, n)); word = word.slice(n);
      }
      const next = line ? line + ' ' + word : word;
      if (line && c.measureText(next).width > width) { lines.push(line); line = word; } else line = next;
    }
    return line ? [...lines, line] : lines;
  };
  const text = (s, x, y, size, {weight = 400, color = INK, width = W, gap = 1.32} = {}) => {
    const f = font(size, weight), lines = wrap(s, f, width);
    lines.forEach((l, i) => later.push(() => { c.font = f; c.fillStyle = color; c.fillText(l, x, y + size + i * size * gap); }));
    return y + lines.length * size * gap;
  };
  const box = (x, y, w, h, r) => { c.beginPath(); c.roundRect(x, y, w, h, r); };

  // banner
  let y = 46, size = 132;
  while (size > 64 && (c.font = font(size, 800), c.measureText(trip.title).width > W - 2 * M)) size -= 4;
  y = text(trip.title, M, y, size, {weight: 800, color: '#fff', width: W - 2 * M, gap: 1.12}) + 14;
  y = text(fmt.range(trip), M, y, 44, {weight: 700, color: YELLOW, width: W - 2 * M});
  for (const s of [trip.travelers, trip.reason]) if (s) y = text(s, M, y + 4, 36, {color: '#fff', width: W - 2 * M});
  const sky = Math.round(y + 26); y = sky + ART + 6;

  // bookings
  let day = '';
  for (const l of trip.legs || []) {
    if (l.date !== day) { day = l.date; y = text(fmt.long(l.date), M, y + 30, 38, {weight: 700, color: '#fff'}) + 14; }
    const top = y, x = M + TIME + PAD, width = W - M - PAD - x, put = [later.length];
    later.push(null);   // the card goes under its text and needs the final height

    let t = text(l.time || (l.type === 'hotel' ? 'Hotel' : 'Any time'), M + 26, top + 30, 36, {weight: 700, width: TIME - 40});
    if (l.endTime) t = text('to ' + l.endTime, M + 26, t + 2, 28, {color: SOFT, width: TIME - 40});
    if (l.endDate) t = text('until ' + fmt.wd(l.endDate).replace(/ (?=\d)/, '\u00a0'), M + 26, t + 2, 28, {color: SOFT, width: TIME - 40});

    let b = top + 28;
    if (l.type === 'flight' && l.from) {
      const f = font(58, 800), by = b; c.font = f; const w = c.measureText(l.from).width;
      later.push(() => {
        c.font = f; c.fillStyle = INK; c.fillText(l.from, x, by + 56); c.fillText(l.to || '', x + w + 100, by + 56);
        c.save(); c.translate(x + w + 50, by + 36); c.rotate(Math.PI / 2); c.scale(2, 2); c.translate(-12, -12); c.fillStyle = ACT; c.fill(new Path2D(fmt.plane)); c.restore();
      });
      b = text(l.title, x, by + 74, 34, {weight: 600, width});
    } else b = text(l.title, x, b, 40, {weight: 700, width, gap: 1.2});
    const {pre, at} = fmt.spot(l);
    for (const s of [pre, at, /^[\d-]+$/.test(l.phone || '') && l.phone]) if (s) b = text(s, x, b + 4, 32, {color: SOFT, width});

    if (codes && (l.codes || []).length) {
      let cx = x, row = b + 14;
      for (const k of l.codes) {
        const cf = font(38, 700), lf = font(27); c.font = cf; let w = c.measureText(k.code).width + 44; c.font = lf; const lw = Math.min(width, c.measureText(k.label || '').width);
        const full = Math.min(width, Math.max(w, lw)); w = Math.min(w, width);
        if (cx > x && cx + full > x + width) { cx = x; row += 118; }
        const px = cx, py = row;
        later.push(() => { c.font = lf; c.fillStyle = SOFT; c.fillText(k.label || '', px, py + 26, width); c.fillStyle = YELLOW; box(px, py + 38, w, 64, 14); c.fill(); c.font = cf; c.fillStyle = INK; c.fillText(k.code, px + 22, py + 83, w - 44); });
        cx += full + 30;
      }
      b = row + 108;
    }
    if ((l.details || []).length) {
      b += 10;
      for (const d of l.details) { const dy = b; later.push(() => { c.fillStyle = SOFT; c.beginPath(); c.arc(x + 6, dy + 23, 4.5, 0, 7); c.fill(); }); b = text(d, x + 26, b, 30, {color: SOFT, width: width - 26}) + 4; }
    }
    const h = Math.max(t, b) - top + 26;
    later[put[0]] = () => {
      c.save(); box(M, top, W - 2 * M, h, 28); c.clip(); c.fillStyle = '#fff'; c.fillRect(M, top, W, h); c.fillStyle = PANEL; c.fillRect(M, top, TIME, h);
      c.strokeStyle = LINE; c.lineWidth = 4; c.setLineDash([12, 10]); c.beginPath(); c.moveTo(M + TIME, top); c.lineTo(M + TIME, top + h); c.stroke(); c.restore();
    };
    y = top + h + 20;
  }

  canvas.width = W; canvas.height = Math.ceil(y + 28);
  c.fillStyle = v['--gnd']; c.fillRect(0, 0, W, canvas.height);
  let g = c.createLinearGradient(0, 0, 0, sky); g.addColorStop(0, v['--s1']); g.addColorStop(1, v['--s2']); c.fillStyle = g; c.fillRect(0, 0, W, sky);
  g = c.createLinearGradient(0, sky, 0, sky + ART); g.addColorStop(0, v['--s2']); g.addColorStop(.45, v['--mid']); g.addColorStop(.9, v['--glow']); c.fillStyle = g; c.fillRect(0, sky, W, ART);
  c.drawImage(art, (W - art.width) / 2, sky + ART - art.height, art.width, art.height);
  later.forEach(f => f());
  const blob = await new Promise(ok => canvas.toBlob(ok, 'image/png'));
  if (!blob) throw Error('The picture could not be made');
  return {canvas, file: new File([blob], String(trip.title || 'Trip').replace(/[\\/:*?"<>|]+/g, ' ').trim() + ' trip.png', {type: 'image/png'})};
}
