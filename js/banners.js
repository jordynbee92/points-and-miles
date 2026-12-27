// Trip banner art. scene(trip) picks a drawing for the destination and returns its colors and SVG.
// All art is drawn here in code: no photos, nothing to license, nothing to download.
//
// How a trip gets its scene, first match wins:
//   1. trip.theme, if it names a scene below (a manual override, such as "beach")
//   2. a place or word in trip.title ("Denver", "Ski weekend")
//   3. the airport the outbound flights end at
//   4. "away", the fallback, in one of five color sets chosen from the title
//
// To add a place: add its words or airport code to PLACES. To add a drawing: add a scene to SCENES.
// Text sits only on sky[0] to sky[1] and on ground, so those must stay dark enough for white and yellow text.
// The drawing is 1400 x 200 and cropped from the middle. Phones show about x 400 to 1000, so landmarks go there.

const W = 1400, B = 184;                       // drawing width, and the line things stand on
const f = n => +n.toFixed(1);
const rng = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
const P = (d, c, x = '') => `<path d="${d}" fill="${c}"${x}/>`;
const L = (d, c, w = 2, x = '') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}"${x}/>`;
const O = (x, y, r, c, a = '') => `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="${c}"${a}/>`;
const box = (x, y, w, h = B - y) => `M${f(x)} ${f(y)}h${f(w)}v${f(h)}h${f(-w)}z`;
const poly = (...p) => 'M' + p.map(f).join(' ') + 'z';
const ground = (c, y = B) => P(box(0, y, W, 200 - y), c);

// lit windows inside a box
function lights(r, x, y, w, h, c, chance = .4, gx = 7, gy = 9) {
  let d = '';
  for (let j = y + 6; j < y + h - 6; j += gy) for (let i = x + 4; i < x + w - 4; i += gx) if (r() < chance) d += box(i, j, 2.6, 3.8);
  return P(d, c);
}
// a run of plain buildings
function blocks(seed, a, b, lo, hi, c, lit, chance) {
  const r = rng(seed); let d = '', w = '';
  for (let x = a; x < b;) { const bw = 20 + r() * 26, h = lo + r() * (hi - lo), y = B - h; d += box(x, y, Math.min(bw, b - x)); if (r() > .72) d += box(x + bw / 2 - 1, y - 9, 2, 9); if (lit) w += lights(r, x, y, Math.min(bw, b - x), h, lit, chance); x += bw + (r() > .8 ? 5 : 0); }
  return P(d, c) + w;
}
// jagged peaks from a list of x, y points, with optional snow on each summit
function peaks(pts, c, snow, depth = 26) {
  const d = poly(-10, B, ...pts.flat(), W + 10, B); let s = '';
  if (snow) pts.forEach(([x, y], i) => { const a = pts[i - 1], b = pts[i + 1]; if (!a || !b || y > a[1] || y > b[1]) return;
    const at = (q, k) => x + (q[0] - x) * k / (q[1] - y), k = Math.min(depth, a[1] - y, b[1] - y), l = at(a, k), m = at(b, k), g = m - l;
    s += poly(x, y, m, y + k, m - g * .2, y + k * .72, m - g * .38, y + k * 1.12, l + g * .4, y + k * .74, l + g * .2, y + k * 1.05, l, y + k); });
  return P(d, c) + (s ? P(s, snow) : '');
}
// soft rolling hills
function hills(y, amp, step, c, off = 0) {
  let d = `M${-step + off} ${y}`;
  for (let x = -step + off, u = 1; x < W + step; x += step, u = -u) d += `q${step / 2} ${-amp * u} ${step} 0`;
  return P(d + `V200H${-step + off}z`, c);
}
const pine = (x, y, h, w = h * .46) => poly(x, y - h, x + w * .32, y - h * .62, x + w * .18, y - h * .62, x + w * .42, y - h * .32, x + w * .26, y - h * .32, x + w * .5, y, x - w * .5, y, x - w * .26, y - h * .32, x - w * .42, y - h * .32, x - w * .18, y - h * .62, x - w * .32, y - h * .62);
function pines(seed, a, b, lo, hi, c, gap = 16, y = B + 2) { const r = rng(seed); let d = ''; for (let x = a; x < b; x += gap * (.6 + r() * .8)) d += pine(x, y, lo + r() * (hi - lo)); return P(d, c); }
function palm(x, h, c, lean = 8, y = B + 2) {
  const t = x + lean, u = y - h, s = h * .3; let d = '';
  for (const [a, b] of [[-1, .35], [-.95, -.15], [-.5, -.5], [.5, -.5], [.95, -.15], [1, .35]]) d += `M${f(t)} ${f(u)}q${f(a * s * .55)} ${f(b * s - s * .5)} ${f(a * s)} ${f(b * s + s * .25)}q${f(-a * s * .35)} ${f(-s * .28)} ${f(-a * s)} ${f(-b * s - s * .25)}z`;
  return L(`M${x} ${y}q${f(lean * .1)} ${f(-h * .55)} ${lean} ${-h}`, c, f(h * .045 + .8)) + P(d, c);
}
function wheel(x, y, r, c, w = 2) {
  let d = '', p = ''; for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6, X = x + r * Math.cos(a), Y = y + r * Math.sin(a); d += `M${x} ${y}L${f(X)} ${f(Y)}`; p += O(X, Y, w * 1.25, c); }
  return `<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="${c}" stroke-width="${w}"/>` + L(d, c, w * .4) + p + L(`M${x - r * .5} ${B}L${x} ${y}L${x + r * .5} ${B}`, c, w);
}
function water(c, shine, seed = 5, y = B - 10) { const r = rng(seed); let d = ''; for (let i = 0; i < 46; i++) { const x = r() * W, w = 10 + r() * 34; d += `M${f(x)} ${f(y + 5 + r() * (195 - y - 5))}h${f(w)}`; } return ground(c, y) + L(d, shine, 1.2, ' opacity=".45"'); }
const cloud = (x, y, s, c, o = .5) => P(`M${x} ${y}h${f(90 * s)}a${f(9 * s)} ${f(9 * s)} 0 0 0 ${f(-9 * s)} ${f(-14 * s)}a${f(17 * s)} ${f(17 * s)} 0 0 0 ${f(-31 * s)} ${f(-9 * s)}a${f(14 * s)} ${f(14 * s)} 0 0 0 ${f(-26 * s)} ${f(7 * s)}a${f(10 * s)} ${f(10 * s)} 0 0 0 ${f(-24 * s)} ${f(16 * s)}z`, c, ` opacity="${o}"`);
// a suspension bridge between two towers
function bridge(x1, x2, top, deck, c, tower, end = 150, w = 3) {
  let h = ''; const m = (x1 + x2) / 2, half = (x2 - x1) / 2, sag = deck - 6 - top;
  for (let x = x1 + 12; x < x2 - 6; x += 12) h += `M${x} ${f(deck - 6 - sag * ((x - m) / half) ** 2)}V${deck}`;
  for (let k = 12; k < end; k += 12) { const y = f(top + (deck - top) * k / end); h += `M${x1 - k} ${y}V${deck}M${x2 + k} ${y}V${deck}`; }
  return L(h, c, .9) + L(`M${x1 - end} ${deck}L${x1} ${top}Q${m} ${deck - 6 + sag} ${x2} ${top}L${x2 + end} ${deck}`, c, w * .7) + P(box(x1 - end - 90, deck, x2 - x1 + 2 * end + 180, w + 1), c) + tower(x1) + tower(x2);
}

export const SCENES = {
  chicago: {sky: ['#10264d', '#24406f'], mid: '#8b5f8c', glow: '#f0957a', ground: '#0f2140', draw() {
    const far = '#6d6489', mid = '#35406b', ink = '#17233f', lit = '#ffd98a', r = rng(77);
    const willis = box(548, 98, 60) + box(548, 68, 40) + box(568, 68, 40, 30) + box(558, 38, 30, 30) + box(565, 10, 2.4, 28) + box(578, 6, 2.4, 32);
    const hancock = poly(790, B, 802, 54, 840, 54, 852, B) + box(811, 18, 2.4, 36) + box(828, 14, 2.4, 40);
    let x = ''; for (let i = 0, y = 58; i < 4; i++) { const h = 24 + i * 5, a = 801 - (y - 54) * .092, b = 841 + (y - 54) * .092, c = 801 - (y + h - 54) * .092, d = 841 + (y + h - 54) * .092; x += `M${f(a)} ${y}L${f(d)} ${y + h}M${f(b)} ${y}L${f(c)} ${y + h}M${f(c)} ${y + h}H${f(d)}`; y += h; }
    const marina = [478, 508].map(q => { let s = P(box(q, 104, 22), ink) + P(box(q + 8, 96, 6, 8), ink); for (let y = 110; y < 172; y += 6) s += P(`M${q - 1.5} ${y}h25`, 'none') + L(`M${q - 1.5} ${y}q12.5 4 25 0`, '#6a6f97', 1.6); return s; }).join('');
    return O(935, 150, 34, '#ffd0a0', ' opacity=".75"') + blocks(11, 0, W, 26, 66, far) + blocks(23, 0, 470, 34, 84, mid, lit, .22) + blocks(31, 860, W, 30, 78, mid, lit, .22) + blocks(9, 470, 860, 44, 80, mid, lit, .22)
      + P(box(706, 58, 30), '#55608f') + L([712, 718, 724, 730].map(q => `M${q} 60V${B}`).join(''), '#35406b', 1.4)
      + P(poly(866, B, 866, 92, 880, 74, 898, 96, 898, B), '#55608f') + L('M866 96L880 78L898 100M866 108L880 90L898 112', '#a8a3c4', 1.2)
      + P(box(640, 88, 36) + box(645, 70, 26, 18) + box(651, 58, 14, 12) + box(657, 28, 2, 30), ink) + lights(r, 640, 88, 36, 90, lit, .4)
      + P(box(748, 92, 14) + box(762, 76, 14) + box(748, 92, 28), ink) + lights(r, 748, 92, 28, 88, lit, .35)
      + P(willis, ink) + lights(r, 549, 98, 58, 82, lit, .45) + lights(r, 559, 40, 28, 54, lit, .4)
      + P(hancock, ink) + L(x, '#7f83a8', 1.5) + marina
      + blocks(41, 380, 470, 18, 42, ink, lit, .4) + blocks(47, 590, 790, 16, 38, ink, lit, .45) + blocks(53, 852, 905, 16, 36, ink, lit, .45) + blocks(59, 0, 380, 16, 50, ink, lit, .35) + blocks(61, 1010, W, 16, 50, ink, lit, .35)
      + wheel(956, 136, 32, '#ffe3b8', 1.8) + P(box(900, 172, 118, 6), ink) + water('#0f2140', '#f0a98d');
  }},
  houston: {sky: ['#1a1d4f', '#3a2f72'], mid: '#a0568a', glow: '#ff9a62', ground: '#14163f', draw() {
    const mid = '#4a3d78', ink = '#1c1d4c', glass = '#5d5a9c', lit = '#ffdc96', r = rng(29);
    const gable = (x, y, w) => { let d = `M${x} ${B}V${y}`; for (let i = 0; i < 4; i++) d += `v-7h${f(w / 9)}`; d += `h${f(w / 9)}`; for (let i = 0; i < 4; i++) d += `h${f(w / 9)}v7`; return d + `V${B}z`; };
    const moon = O(888, 50, 30, '#ffe9cf') + O(878, 42, 6, '#efcdb4') + O(899, 58, 8, '#efcdb4') + O(896, 36, 3.5, '#efcdb4') + O(877, 62, 3.5, '#efcdb4');
    const rocket = `<g transform="translate(806 42) rotate(68)">` + P('M-6 13L-13 24V13L-6 2zM6 13L13 24V13L6 2z', '#f0553f') + P('M-7 17V-8Q-6-22 0-28Q6-22 7-8V17z', '#fff3e6') + P('M-4.6-18Q-3-24 0-28Q3-24 4.6-18z', '#f0553f') + O(0, -7, 3.4, '#3a2f72') + P('M-4.5 18h9Q4 28 0 36Q-4 28-4.5 18z', '#ffd23f') + '</g>';
    const stars = [[420, 30], [476, 62], [530, 22], [600, 50], [985, 28], [960, 88], [690, 20], [300, 40], [200, 70], [1100, 50], [1210, 26], [90, 34], [1320, 66]].map(([x, y], i) => O(x, y, i % 3 ? 1.3 : 2, '#fff', ' opacity=".8"')).join('');
    return stars + moon + L('M452 172Q520 74 770 56', '#ffe9cf', 2.6, ' stroke-dasharray="2 9" stroke-linecap="round" opacity=".85"') + rocket
      + blocks(63, 0, W, 26, 60, '#8a5088') + blocks(71, 0, 500, 24, 66, mid, lit, .22) + blocks(73, 860, W, 24, 66, mid, lit, .22) + blocks(79, 500, 860, 40, 74, mid, lit, .2)
      + P(gable(538, 122, 45) + gable(556, 106, 45), '#7a4f86') + lights(r, 557, 112, 43, 70, lit, .4)
      + P(poly(622, B, 622, 72, 630, 64, 664, 64, 664, B), ink) + lights(r, 622, 66, 42, 116, lit, .42)
      + P('M680 184V84Q704 74 728 84V184z', glass) + L([688, 696, 704, 712, 720].map(x => `M${x} 82V${B}`).join(''), mid, 1.3)
      + P(box(744, 112, 42) + box(750, 98, 30, 14) + poly(756, 98, 765, 84, 774, 98), ink) + lights(r, 744, 112, 42, 70, lit, .42)
      + P(box(800, 122, 36) + 'M800 122Q818 108 836 122z', glass) + L('M800 134H836M800 146H836M800 158H836M800 170H836', mid, 1.3)
      + P(box(934, 92, 26) + poly(938, 92, 941, 82, 953, 82, 956, 92) + box(946, 66, 2.4, 16), ink) + lights(r, 934, 92, 26, 90, lit, .45) + O(947, 66, 2.6, '#ffd23f')
      + blocks(83, 0, 540, 14, 38, ink, lit, .4) + blocks(87, 590, 930, 12, 28, ink, lit, .42) + blocks(89, 962, W, 14, 40, ink, lit, .4) + water('#14163f', '#ff9a62', 13);
  }},
  newyork: {sky: ['#2b1c4d', '#4d2d63'], mid: '#a85575', glow: '#ff9d6b', ground: '#1d1438', draw() {
    const mid = '#5a3a68', ink = '#251a45', lit = '#ffdf96', r = rng(19);
    const st = '#c98878', tw = x => P(box(x - 13, 92, 26) + box(x - 15, 88, 30, 5), st) + P(`M${x - 8} 146V116q0-7 4-12q3.500 5 3.500 12V146zM${x + .5} 146V116q0-7 3.500-12q4 5 4 12V146z`, '#6b3f5e');
    return blocks(5, 0, W, 34, 84, '#94566e') + blocks(15, 0, W, 30, 92, mid, lit, .2)
      + P(poly(424, B, 424, 74, 431, 48, 445, 48, 452, 74, 452, B) + box(437, 12, 2.4, 36), ink) + L('M424 74L438 48L452 74M424 74L431 184M452 74L445 184', '#77507f', 1)
      + P(box(556, 104, 60) + box(564, 80, 44, 24) + box(571, 50, 30, 30) + box(577, 42, 18, 8) + box(582, 32, 8, 10) + box(585, 4, 2.4, 28), ink) + lights(r, 556, 104, 60, 78, lit, .5) + lights(r, 571, 50, 30, 54, lit, .5)
      + P(box(680, 78, 32) + `M682 78q3-22 13-34q1-10 1.500-32q.5 22 1.500 32q10 12 12 34z`, ink) + L('M686 74q3-12 10-16q7 4 10 16M689 64q3-8 7-10q4 2 7 10', lit, 1.5) + lights(r, 680, 80, 32, 100, lit, .45)
      + blocks(29, 470, 560, 26, 66, ink, lit, .4) + blocks(33, 612, 682, 24, 60, ink, lit, .4) + blocks(37, 712, 800, 24, 70, ink, lit, .4) + blocks(43, 0, 424, 24, 66, ink, lit, .35) + blocks(39, 800, W, 14, 46, ink, lit, .35)
      + bridge(850, 1070, 92, 150, st, tw, 130, 4) + water('#1d1438', '#ff9d6b');
  }},
  vegas: {sky: ['#2a1150', '#4c1a68'], glow: '#ff7a7a', ground: '#1f0d3a', draw() {
    const ink = '#26123f', mid = '#54256b', r = rng(3);
    return `<linearGradient id="beam" x1="0" y1="1" x2="0" y2="0"><stop stop-color="#fff2c0" stop-opacity=".6"/><stop offset="1" stop-color="#fff2c0" stop-opacity="0"/></linearGradient>` + P('M612 88L594 0H630z', 'url(#beam)') + peaks([[0, 130], [120, 104], [260, 138], [380, 112], [520, 140], [660, 116], [800, 142], [930, 108], [1080, 136], [1230, 102], [1400, 132]], '#8a3a78')
      + blocks(8, 0, 470, 26, 70, mid, '#ff9ecb', .35) + blocks(18, 890, W, 26, 70, mid, '#8fe3ff', .35)
      + P(box(448, 62, 9) + poly(438, 62, 443, 44, 462, 44, 467, 62) + box(451, 14, 2.4, 30) + poly(440, B, 449, 120, 456, 120, 465, B), ink) + L('M439 56H466', '#ff7ad1', 2.5)
      + P(poly(530, B, 612, 88, 694, B), ink) + L('M530 184L612 88L694 184', '#ffd98a', 1.6) + L('M546 166H678M563 146H661M580 126H644', '#7b4a86', 1.4)
      + P('M716 184V96q26-14 52 0V184z', ink) + L([104, 114, 124, 134, 144, 154, 164, 174].map(y => `M720 ${y}q22-9 44 0`).join(''), '#ffcf6b', 1.6)
      + wheel(846, 126, 50, '#ff8fd0', 2.4) + P(box(920, 92, 38) + box(926, 82, 26, 10), ink) + lights(r, 920, 92, 38, 88, '#8fe3ff', .7)
      + ground('#1f0d3a') + palm(500, 54, '#160a2b', -6) + palm(704, 46, '#160a2b', 6) + palm(985, 58, '#160a2b', 8) + palm(330, 50, '#160a2b', 7) + palm(1150, 52, '#160a2b', -7);
  }},
  sanfrancisco: {sky: ['#173a5e', '#2f5878'], mid: '#8a86a0', glow: '#ffc59a', ground: '#102c46', draw() {
    const red = '#d2492e', tw = x => P(box(x - 9, 24, 5) + box(x + 4, 24, 5) + box(x - 9, 30, 18, 5) + box(x - 9, 56, 18, 5) + box(x - 9, 84, 18, 5) + box(x - 9, 112, 18, 5) + box(x - 14, 174, 28), red);
    return O(700, 132, 30, '#fff0cf', ' opacity=".9"') + hills(146, 40, 260, '#7f8ea0') + hills(164, 34, 200, '#4b6680', 90)
      + P(poly(1136, B, 1149, 66, 1162, B), '#24435f') + blocks(21, 1090, 1270, 20, 58, '#24435f', '#ffe1a6', .3)
      + bridge(560, 860, 28, 144, red, tw, 150, 4) + P('M0 184V120q90-14 170 14q70 22 140 50z', '#1d3d55') + P('M1400 184V150q-80-14-150 8q-50 14-90 26z', '#1d3d55')
      + cloud(400, 160, 1.7, '#fff', .55) + cloud(742, 166, 1.9, '#fff', .5) + cloud(610, 172, 1.2, '#fff', .4) + water('#102c46', '#ffc59a');
  }},
  losangeles: {sky: ['#4a1d55', '#7a2d5c'], glow: '#ffab5e', ground: '#2c1238', draw() {
    const ink = '#2c1238';
    return O(700, 140, 46, '#ffe08f') + peaks([[0, 118], [150, 96], [330, 122], [500, 104], [660, 128], [840, 106], [1010, 124], [1200, 94], [1400, 118]], '#c25a62') + hills(160, 26, 230, '#8a3a5d')
      + blocks(12, 610, 800, 24, 72, '#5b2250', '#ffd98a', .3) + P(box(690, 84, 26) + 'M690 84q13-12 26 0z', '#5b2250') + ground(ink, 178)
      + [[440, 120, 6], [474, 92, -5], [546, 70, 5], [852, 84, -5], [896, 128, 7], [940, 100, 5], [250, 110, 6], [300, 84, -5], [120, 96, 6], [1080, 88, -6], [1130, 122, 6], [1290, 100, 5]].map(([x, h, l]) => palm(x, h, ink, l)).join('');
  }},
  seattle: {sky: ['#12384a', '#25586a'], mid: '#7f8fa0', glow: '#f7b8a0', ground: '#0d2a35', draw() {
    const ink = '#143342';
    return peaks([[0, 176], [420, 172], [600, 126], [690, 72], [724, 50], [752, 52], [790, 78], [900, 134], [1060, 172], [1400, 176]], '#7f98ab') + P(poly(690, 72, 724, 50, 752, 52, 790, 78, 818, 92, 796, 90, 780, 104, 764, 84, 744, 112, 728, 86, 708, 100, 696, 84, 664, 92), '#fff5ee') + blocks(14, 780, 1130, 28, 86, '#2f5b6d', '#ffe3a8', .3) + blocks(24, 0, 440, 20, 48, '#2f5b6d', '#ffe3a8', .2)
      + P(poly(530, B, 545, 76, 551, 76, 566, B, 558, B, 548, 108, 538, B) + poly(518, 66, 530, 74, 566, 74, 578, 66, 570, 60, 526, 60) + poly(534, 60, 540, 52, 556, 52, 562, 60) + box(547, 16, 2.4, 36) + box(537, 132, 22, 3), '#f3e6da') + L('M521 66H575', '#e27d4a', 2.4)
      + pines(4, 0, 510, 26, 58, ink) + pines(6, 590, 780, 18, 40, ink) + pines(9, 1000, W, 26, 62, ink) + pines(2, 0, W, 10, 22, '#0d2a35', 12) + ground('#0d2a35');
  }},
  washington: {sky: ['#2b2a5e', '#514578'], glow: '#ffc0b4', ground: '#232150', draw() {
    const s = '#fff1e6', d = '#c9b4c4', r = rng(8); let t = '';
    for (let i = 0; i < 90; i++) { const left = r() < .5, x = left ? 330 + r() * 210 : 930 + r() * 260; t += O(x, 160 + r() * 22 - 12 * Math.sin(x / 26), 7 + r() * 7, ['#f7a8bd', '#e98aa8', '#ffc9d4'][i % 3]); }
    const cols = (x, w, y, h) => { let q = ''; for (let i = x; i < x + w; i += 9) q += box(i, y, 3.6, h); return P(q, d); };
    return hills(172, 20, 240, '#8d6f92') + P(poly(560, B, 564, 34, 569, 20, 574, 34, 578, B), s) + P(poly(569, B, 569, 20, 574, 34, 578, B), d)
      + P(box(690, 138, 230) + box(752, 126, 106, 12) + box(778, 100, 54, 26) + 'M780 100q2-40 25-42q23 2 25 42z' + box(799, 46, 12, 14) + box(804, 34, 2.4, 12), s) + cols(698, 220, 146, 32) + cols(783, 46, 104, 20) + L('M786 88H824M792 72H818', d, 1.6)
      + t + ground('#232150');
  }},
  neworleans: {sky: ['#2f1a4f', '#54306a'], glow: '#ffb35c', ground: '#1d1135', draw() {
    const w = '#f6e4cf', s = '#4a3f63', cs = ['#c8574a', '#3f8a7b', '#d99a3d', '#6d5aa6', '#c7788f'], sp = (x, b, y, h) => poly(x - b, y, x, y - h, x + b, y);
    const house = (x, i) => { const h = 58 + (i * 17) % 22, y = B - h; let d = P(box(x, y, 66), cs[i % 5]) + P(box(x - 2, y - 4, 70, 5), s); for (const fy of [y + 10, y + 36]) d += P([8, 28, 48].map(q => box(x + q, fy, 10, 17)).join(''), '#ffe4a0'); return d + P(box(x - 3, y + 29, 72, 2.5), '#1d1135') + L(Array.from({length: 12}, (_, k) => `M${x + k * 6} ${y + 20}v10`).join('') + `M${x - 3} ${y + 20}h72`, '#1d1135', 1.2); };
    return blocks(16, 0, W, 40, 78, '#8a5470') + [0, 1, 2, 3, 4, 5, 6, 7].map(i => house(60 + i * 70, i)).join('') + [0, 1, 2, 3, 4, 5, 6, 7].map(i => house(810 + i * 70, i + 2)).join('')
      + P(box(630, 104, 140) + box(630, 82, 28, 22) + box(742, 82, 28, 22) + box(680, 74, 40, 30), w) + P(sp(644, 15, 82, 40) + sp(756, 15, 82, 40) + sp(700, 21, 74, 58), s) + L('M700 18V6M696 10h8M644 44V36M756 44V36', w, 1.8)
      + P('M690 184V154q10-14 20 0V184zM648 184V160q6-9 12 0V184zM740 184V160q6-9 12 0V184z', s) + O(700, 118, 8, s) + P(box(642, 116, 7, 16) + box(751, 116, 7, 16) + box(664, 128, 7, 14) + box(729, 128, 7, 14), s) + ground('#1d1135');
  }},
  themepark: {sky: ['#1d1e5c', '#3b2f86'], glow: '#e58fc4', ground: '#17184a', draw() {
    const w = '#f3e3f4', sh = '#cdb2da', rf = '#4c62c9', sp = (x, b, y, h) => poly(x - b, y, x, y - h, x + b, y);
    const burst = (x, y, r, c) => { let d = ''; for (let i = 0; i < 14; i++) { const a = i * Math.PI / 7; d += `M${f(x + r * .35 * Math.cos(a))} ${f(y + r * .35 * Math.sin(a))}L${f(x + r * Math.cos(a))} ${f(y + r * Math.sin(a))}`; } return L(d, c, 2, ' stroke-linecap="round"'); };
    return burst(520, 48, 30, '#ffd23f') + burst(900, 44, 34, '#ff8fb8') + burst(586, 92, 16, '#8fe3ff') + burst(300, 64, 28, '#8fe3ff') + burst(1100, 70, 28, '#ffd23f') + hills(168, 26, 210, '#7a57a8')
      + P(box(640, 128, 120) + box(622, 108, 24) + box(754, 108, 24) + box(664, 92, 22) + box(714, 92, 22) + box(688, 66, 24), w) + P(box(638, 108, 8) + box(770, 108, 8) + box(680, 92, 6) + box(730, 92, 6) + box(706, 66, 6), sh)
      + P(sp(634, 16, 108, 38) + sp(766, 16, 108, 38) + sp(675, 14, 92, 38) + sp(725, 14, 92, 38) + sp(700, 16, 66, 48), rf) + L('M700 18V6M675 54V45M725 54V45', '#ffd23f', 1.8) + P('M700 6l10 3.500l-10 3.500z', '#ffd23f')
      + P('M686 184V158q14-20 28 0V184z', '#3b2f86') + P(box(697, 84, 6, 12) + box(672, 108, 5, 10) + box(722, 108, 5, 10) + box(631, 122, 5, 10) + box(763, 122, 5, 10), '#ffd98a')
      + wheel(930, 142, 34, '#ffc7e2', 1.8) + pines(7, 0, 610, 14, 34, '#241f63', 15) + pines(5, 790, 900, 14, 30, '#241f63', 15) + pines(3, 975, W, 14, 34, '#241f63', 15) + ground('#17184a');
  }},
  paris: {sky: ['#2d2b57', '#544471'], mid: '#a4708f', glow: '#ffb99a', ground: '#1f1d42', draw() {
    const ink = '#332a50', mid = '#8d6c86', r = rng(6); let roofs = '', w = '', ch = '';
    for (let x = 0; x < W; x += 58) { const h = 34 + r() * 18, y = B - h; if (x > 575 && x < 805) continue; roofs += box(x, y, 56) + poly(x, y, x + 6, y - 15, x + 50, y - 15, x + 56, y); ch += box(x + 12, y - 23, 6, 9) + box(x + 38, y - 21, 6, 7); for (let i = 7; i < 50; i += 11) { w += box(x + i, y + 7, 4.500, 8); if (r() < .6) w += box(x + i, y + 22, 4.500, 8); } }
    return O(830, 128, 26, '#ffe3bd', ' opacity=".85"') + hills(150, 44, 420, '#b98391', 40) + P(box(960, 96, 34, 40) + 'M956 98q1-24 13-27q12 3 13 27z', '#d9a6a2') + hills(166, 24, 260, mid)
      + P(`M642 184Q684 130 695 40H705Q716 130 758 184H732Q722 156 700 156Q678 156 668 184z` + box(698, 8, 4, 32) + box(692, 36, 16, 5) + box(681, 92, 38, 5) + box(662, 136, 76, 6), ink) + L('M686 100L712 132M714 100L688 132M691 60L707 88M709 60L693 88M664 146L650 180M736 146L750 180', '#8d6c86', 1.4)
      + P(roofs + ch, '#46386a') + P(w, '#ffd98a') + pines(2, 575, 650, 12, 20, '#1f1d42', 9) + pines(4, 750, 810, 12, 20, '#1f1d42', 9) + ground('#1f1d42');
  }},
  london: {sky: ['#263547', '#475468'], mid: '#93818c', glow: '#f0b68c', ground: '#1a2636', draw() {
    const ink = '#26354a', gold = '#e8b45e', st = '#8d7f80';
    const tw = x => P(box(x - 15, 84, 30) + poly(x - 15, 84, x - 8, 62, x + 8, 62, x + 15, 84) + box(x - 17, 74, 5, 12) + box(x + 12, 74, 5, 12) + box(x - 1, 48, 2, 14), st) + P(box(x - 5, 96, 10, 14) + box(x - 5, 122, 10, 14), '#4a4d5f');
    return blocks(6, 0, W, 26, 64, '#8f7f83') + P(poly(738, B, 752, 44, 756, 30, 760, 44, 774, B), '#5f6c82') + blocks(26, 0, 560, 18, 48, '#465368', '#ffe0a0', .3) + blocks(27, 700, 830, 18, 46, '#465368', '#ffe0a0', .3)
      + wheel(484, 118, 54, '#dfe6ee', 2.2) + P(box(596, 74, 26) + box(593, 70, 32, 5) + box(593, 46, 32, 25) + poly(594, 46, 609, 16, 624, 46) + box(608, 6, 2, 12), ink) + O(609, 58, 10, '#fff3d0') + L('M609 58V51M609 58L614 61', ink, 1.6) + L('M600 80V180M609 80V180M618 80V180', gold, 1, ' opacity=".7"')
      + P(box(622, 148, 110) + Array.from({length: 9}, (_, i) => poly(624 + i * 12, 148, 627 + i * 12, 136, 630 + i * 12, 148)).join(''), ink) + P(Array.from({length: 12}, (_, i) => box(628 + i * 8.500, 156, 3, 14)).join(''), gold)
      + L('M830 160Q875 150 884 86M966 86Q975 150 1040 160', '#7fb0cc', 3) + P(box(800, 160, 270, 6), '#7fb0cc') + P(box(884, 94, 82, 4) + box(884, 104, 82, 3), '#7fb0cc') + tw(880) + tw(970) + water('#1a2636', '#f0b68c');
  }},
  rome: {sky: ['#4b2342', '#7c3b4b'], glow: '#ffc37a', ground: '#321830', draw() {
    const s = '#f0c79a', d = '#7c3b4b', arch = (x, y, w, h) => `M${x} ${y + h}V${y + w / 2}a${w / 2} ${w / 2} 0 0 1 ${w} 0V${y + h}z`; let a = '';
    for (let i = 0; i < 11; i++) { const x = 554 + i * 24; a += arch(x, 150, 14, 30); a += arch(x, 114, 13, 26); if (x > 610) a += arch(x + 1, 82, 11, 20); }
    const cyp = (x, h) => `M${x} ${B + 2}q-9-${h * .4} 0-${h}q9 ${h * .6} 0 ${h}z`;
    return O(905, 124, 28, '#fff0c2', ' opacity=".9"') + hills(160, 40, 280, '#c4736a') + P(box(420, 122, 92) + box(442, 104, 48, 18) + 'M443 104q2-38 23-40q21 2 23 40z' + box(462, 52, 8, 12) + box(465, 42, 2, 10), '#a5535c')
      + P(`M544 184V110H560V104H606V76H820V184z`, s) + P(box(544, 107, 276, 3) + box(544, 143, 276, 3) + box(606, 74, 214, 4), '#c98f6d') + P(a, d)
      + P([848, 868, 890, 526, 390, 366, 960, 1000, 1120, 1150, 240, 200, 1290, 90].map((x, i) => cyp(x, 52 + (i * 13) % 34)).join(''), '#321830') + ground('#321830');
  }},
  tokyo: {sky: ['#28215a', '#4f3277'], glow: '#ff9fa8', ground: '#1a1642', draw() {
    const ink = '#251d50', red = '#f0553f', lit = '#ffdca0'; let p = '';
    for (let i = 0; i < 5; i++) { const y = 164 - i * 23, w = 74 - i * 9, x = 846; p += box(x - w * .28, y - 4, w * .56, 24) + `M${x - w / 2} ${y}q${w * .2}-3 ${w * .28}-12h${w * .44}q${w * .08} 9 ${w * .28} 12q-${w * .1} 3-${w * .14} 3h-${w * .72}q-${w * .04} 0-${w * .14}-3z`; }
    return O(500, 74, 26, '#ffd9cf', ' opacity=".9"') + peaks([[0, 180], [330, 176], [520, 122], [606, 72], [626, 72], [712, 122], [900, 176], [1400, 180]], '#7d679f') + P(poly(568, 94, 606, 72, 626, 72, 664, 94, 646, 90, 634, 102, 618, 90, 602, 104, 588, 90), '#fff3f0')
      + blocks(17, 0, W, 22, 64, '#4a3a7a', lit, .3)
      + P(`M694 184Q724 130 731 34H739Q746 130 776 184H764Q754 150 735 150Q716 150 706 184z` + box(734, 4, 2.400, 30) + box(722, 96, 26, 9) + box(728, 56, 14, 5), red) + L('M724 118H746M716 138H754', '#fff3f0', 2.6)
      + P(p + box(845, 40, 2.4, 24), '#a8323f') + blocks(19, 0, 690, 12, 34, ink, lit, .45) + blocks(20, 780, 806, 12, 30, ink, lit, .4) + blocks(28, 890, W, 12, 36, ink, lit, .45) + ground('#1a1642');
  }},
  city: {sky: ['#1b2a52', '#34416f'], mid: '#8f6a93', glow: '#f7a98a', ground: '#141d3b', draw() {
    const ink = '#1e2848', lit = '#ffe0a0', r = rng(40);
    return O(820, 118, 30, '#ffe2bd', ' opacity=".85"') + blocks(2, 0, W, 34, 90, '#7a6a8f') + blocks(44, 0, W, 34, 106, '#444d7c', lit, .22)
      + P(box(640, 62, 40) + poly(640, 62, 680, 44, 680, 62) + box(710, 82, 34) + box(716, 70, 22, 12) + box(726, 40, 2.4, 30) + box(560, 88, 40) + 'M560 88q20-18 40 0z', ink) + lights(r, 640, 62, 40, 118, lit, .45) + lights(r, 710, 82, 34, 98, lit, .45) + lights(r, 560, 88, 40, 92, lit, .45)
      + blocks(48, 0, W, 16, 52, ink, lit, .4) + water('#141d3b', '#f7a98a');
  }},
  beach: {sky: ['#0d4a66', '#16647a'], mid: '#6fae9e', glow: '#ffcf8f', ground: '#0a3a50', draw() {
    return O(700, 150, 44, '#fff0b8') + P(box(0, 146, W, 40), '#1f8a96') + L('M640 152h120M656 159h88M668 166h64', '#fff0b8', 2.4, ' stroke-linecap="round"')
      + P('M900 146q60-34 130-24q80 10 130 24z', '#2c6d78') + P(poly(560, 144, 584, 96, 584, 144) + poly(588, 144, 588, 104, 606, 144) + 'M552 146h58l-8 8h-42z', '#fff6e6')
      + P('M0 170q200-14 420 2t460 0t520-4V200H0z', '#f2cf94') + P('M0 184q260-8 560 2t840-4V200H0z', '#0a3a50')
      + P('M786 172q0-30 36-32q36 2 36 32q-9-6-18 0q-9-6-18 0q-9-6-18 0q-9-6-18 0z', '#ee6a52') + P('M804 172q2-24 18-32q-6 14 0 32zM840 172q-2-24-18-32q6 14 0 32z', '#fff1dc') + L('M822 140V188', '#0a3a50', 2.4)
      + [[452, 128, 26], [492, 96, -14], [946, 116, -22], [990, 90, 12], [240, 110, 18], [120, 86, -12], [1180, 118, -20], [1290, 92, 14]].map(([x, h, l]) => palm(x, h, '#0a3a50', l, 190)).join('');
  }},
  island: {sky: ['#3a1f5c', '#6b2f66'], glow: '#ff9f6b', ground: '#1b1a45', draw() {
    return O(545, 140, 34, '#ffe79c') + peaks([[0, 184], [440, 178], [600, 122], [676, 74], [700, 82], [724, 72], [800, 118], [900, 142], [1080, 178], [1400, 184]], '#7d3f70') + P(poly(676, 74, 700, 82, 724, 72, 800, 118, 860, 184, 742, 184, 716, 120), '#5a2e66')
      + P('M640 184q70-34 170-26q130 6 240 26z', '#2c5a58') + water('#1b1a45', '#ff9f6b', 7, 172) + [[438, 126, 24], [480, 96, -16], [930, 118, -24], [976, 88, 12], [220, 104, 18], [1200, 112, -18]].map(([x, h, l]) => palm(x, h, '#14133a', l, 192)).join('') + P('M380 200q70-26 150 0zM880 200q70-24 150 0zM170 200q60-20 110 0zM1140 200q60-22 120 0z', '#14133a');
  }},
  mountains: {sky: ['#1f3358', '#3d5480'], mid: '#97799c', glow: '#ffb48c', ground: '#14243f', draw() {
    return O(505, 116, 24, '#ffe9c9', ' opacity=".9"') + peaks([[0, 110], [130, 66], [250, 122], [380, 74], [500, 134], [610, 60], [690, 104], [790, 34], [900, 112], [1000, 66], [1120, 122], [1260, 58], [1400, 116]], '#8089a8', '#fff4ec', 28)
      + peaks([[0, 150], [160, 116], [320, 154], [470, 120], [610, 158], [740, 114], [860, 152], [1010, 116], [1170, 156], [1310, 120], [1400, 146]], '#4b5f86') + pines(13, 0, W, 20, 46, '#22395c', 17) + pines(21, 0, W, 10, 24, '#14243f', 12, B + 6) + ground('#14243f');
  }},
  snow: {sky: ['#1b3b63', '#33608c'], glow: '#f5c9cf', ground: '#24476f', draw() {
    const c = (x, y) => box(x - 7, y, 14, 9) + box(x - 1, y - 9, 1.6, 9);
    return peaks([[0, 96], [140, 50], [270, 116], [420, 62], [540, 118], [690, 26], [830, 108], [960, 54], [1090, 112], [1230, 44], [1400, 104]], '#7f9cc2', '#ffffff', 44) + P('M0 172q220-52 480-18t420-14t500 10V200H0z', '#e8f1fb') + P('M0 186q300-26 640-6t760-10V200H0z', '#c3d6ec')
      + L('M380 150L1020 62', '#1b2f4d', 1.4) + P([470, 590, 710, 830, 950].map(x => c(x, 150 - (x - 380) * .1375 + 9)).join(''), '#e0523f') + P(box(646, 112, 4, 60) + box(638, 111, 20, 3), '#1b2f4d')
      + P(box(800, 142, 46, 26), '#7a4630') + P(poly(792, 144, 823, 118, 854, 144), '#fff') + P(box(808, 150, 9, 9) + box(829, 150, 9, 9), '#ffd98a') + pines(10, 0, 560, 18, 40, '#1f4a5c', 26, 178) + pines(12, 870, W, 18, 42, '#1f4a5c', 26, 178) + ground('#24476f', 190);
  }},
  desert: {sky: ['#5a2340', '#8a3a44'], glow: '#ffc06e', ground: '#3a1830', draw() {
    const sag = (x, h) => { const w = h * .13, y = B + 2; return L(`M${x} ${y}V${y - h}M${x} ${f(y - h * .38)}h${f(-h * .24)}v${f(-h * .28)}M${x} ${f(y - h * .28)}h${f(h * .24)}v${f(-h * .34)}`, '#3a1830', f(w), ' stroke-linecap="round" stroke-linejoin="round"'); };
    return O(640, 128, 36, '#fff0b4') + P('M0 184V134H60L74 100H210L226 134H330L350 184zM760 184L772 124H792L800 78H918L928 124H950L968 184zM1060 184L1076 132H1100L1108 96H1260L1270 132H1310L1330 184z', '#b9524a') + P(box(803, 92, 112, 5) + box(79, 112, 130, 5) + box(1110, 110, 146, 5) + box(776, 136, 180, 4), '#d8735a')
      + hills(170, 22, 260, '#7a3044') + sag(478, 92) + sag(556, 50) + sag(1002, 78) + sag(250, 70) + sag(1190, 58) + sag(110, 48) + P(poly(700, 186, 706, 168, 712, 186) + poly(706, 186, 716, 170, 720, 186) + poly(692, 186, 696, 170, 704, 186), '#3a1830') + ground('#3a1830');
  }},
  forest: {sky: ['#17403f', '#2f625a'], mid: '#8fae86', glow: '#ffd59a', ground: '#0e2c30', draw() {
    return O(715, 118, 26, '#fff2c9', ' opacity=".95"') + hills(140, 44, 300, '#8fae93') + hills(156, 34, 230, '#5a8a78', 60) + pines(15, 0, W, 26, 50, '#33665e', 15, 176) + P('M380 200q80-34 320-32t330 32z', '#e9c793') + P('M430 200q90-26 270-24t280 24z', '#9fbfa8')
      + P(box(520, 150, 40, 22), '#7a4630') + P(poly(512, 152, 540, 130, 568, 152), '#3b2a2a') + P(box(534, 156, 10, 9), '#ffd98a') + P('M690 186h60q-6 9-16 9h-28q-10 0-16-9z', '#d0543a')
      + pines(18, 0, 470, 44, 104, '#0e2c30', 24, 198) + pines(25, 920, W, 44, 108, '#0e2c30', 24, 198);
  }},
  oldtown: {sky: ['#1d3f66', '#3c6087'], mid: '#a58fa3', glow: '#ffc594', ground: '#18304e', draw() {
    const walls = ['#f6e3c5', '#efb98a', '#f3cf9a', '#e9a68c', '#fbeedd'], r = rng(30); let h = '';
    for (const [y0, lift, k] of [[132, 34, .8], [160, 16, 1], [196, 0, 1.15]]) for (let x = 0; x < W;) { const w = (34 + r() * 22) * k, y = y0 - 22 * k - r() * 14 - lift * Math.exp(-(((x - 700) / 260) ** 2)), c = walls[Math.floor(r() * 5)]; h += P(box(x, y, w, 200 - y), c) + P(poly(x - 2, y, x + 5, y - 11 * k, x + w - 5, y - 11 * k, x + w + 2, y), r() < .5 ? '#c4553a' : '#a8442f'); let q = ''; for (let i = x + 6; i < x + w - 7; i += 12) q += box(i, y + 7, 5, 8); h += P(q, '#4a6485'); x += w + 1; }
    return O(870, 74, 24, '#fff0cf', ' opacity=".9"') + hills(150, 46, 460, '#8c96ab') + P(box(676, 60, 24, 70) + 'M674 60q2-22 14-24q12 2 14 24z' + box(687, 24, 2, 14) + box(730, 72, 60, 50) + 'M734 72q3-30 26-32q23 2 26 32z' + box(759, 28, 2, 14), '#fbeedd') + P(box(684, 72, 8, 13) + box(752, 84, 6, 12) + box(766, 84, 6, 12), '#4a6485') + h + ground('#18304e', 192);
  }},
  countryside: {sky: ['#24466b', '#37607a'], mid: '#8fae96', glow: '#ffd996', ground: '#1f3f38', draw() {
    let v = ''; for (let i = 0; i < 9; i++) v += `M${470 + i * 26} 200Q${540 + i * 16} 176 ${590 + i * 9} 160`;
    return O(560, 124, 30, '#fff3c4') + hills(142, 40, 330, '#8fb08a') + hills(156, 34, 280, '#64966f', 120) + hills(174, 26, 340, '#3f7558') + L(v, '#28564a', 3) + P(box(796, 134, 44, 34), '#c4503c') + P(poly(790, 136, 804, 116, 832, 116, 846, 136), '#fff3e0') + P(box(812, 148, 12, 20), '#fff3e0') + P(box(850, 112, 14, 56) + 'M850 112q7-10 14 0z', '#dfe6e6')
      + [[430, 26], [452, 20], [900, 24], [926, 30], [300, 28], [1100, 26], [1240, 30], [120, 24]].map(([x, s]) => O(x, 172 - s, s * .62, '#1f3f38') + P(box(x - 1.5, 172 - s, 3, s), '#1f3f38')).join('') + ground('#1f3f38', 188);
  }},
  away: {sky: ['#2f2380', '#4a3a9c'], glow: '#ffb59e', ground: '#231a63', alt: [
    {}, {sky: ['#0f4058', '#1f6076'], glow: '#ffd09a', ground: '#0b3044'}, {sky: ['#5c2049', '#853358'], glow: '#ffbd85', ground: '#431636'}, {sky: ['#1c4a3e', '#2b6451'], glow: '#ffdf9c', ground: '#13362e'}, {sky: ['#23386b', '#3d5793'], glow: '#ffc0b0', ground: '#192a52'}], draw(p) {
    // above the clouds, with a plane on its way
    return O(560, 146, 40, '#fff1cc') + L('M330 150Q560 20 852 70', '#fff', 2.4, ' stroke-dasharray="2 9" stroke-linecap="round" opacity=".8"')
      + `<g transform="translate(872 73) rotate(100) scale(2.300) translate(-12 -12)">${P('M21 16v-2l-8-5V3.500a1.500 1.500 0 0 0-3 0V9l-8 5v2l8-2.500V19l-2 1.500V22l3.500-1 3.500 1v-1.500L13 19v-5.500z', '#fff')}</g>`
      + [[-40, 172, 2.6], [190, 166, 2.2], [420, 174, 2.6], [640, 164, 2.4], [850, 174, 2.8], [1090, 166, 2.4], [1280, 174, 2.4]].map(([x, y, s]) => cloud(x, y, s, '#fff', .42)).join('') + [[60, 194, 3], [330, 196, 2.6], [560, 194, 3], [820, 198, 2.6], [1040, 194, 3], [1290, 196, 2.6]].map(([x, y, s]) => cloud(x, y, s, '#fff', .6)).join('') + ground(p.ground, 190);
  }}
};

// scene: words to look for in the title | airport codes
const PLACES = {
  chicago: ['chicago, wrigley, navy pier', 'ORD MDW CHI'],
  houston: ['houston, galleria, space center, johnson space center', 'IAH HOU'],
  newyork: ['new york, new york city, nyc, manhattan, brooklyn, broadway', 'JFK LGA EWR NYC'],
  vegas: ['las vegas, vegas', 'LAS'],
  sanfrancisco: ['san francisco, sf, bay area, golden gate, oakland, sausalito', 'SFO OAK'],
  losangeles: ['los angeles, hollywood, santa monica, malibu, burbank, long beach', 'LAX BUR LGB'],
  seattle: ['seattle, tacoma, bellevue', 'SEA'],
  washington: ['washington dc, washington d c, dc, national mall', 'DCA IAD'],
  neworleans: ['new orleans, nola, mardi gras, french quarter', 'MSY'],
  themepark: ['disney, disneyland, disney world, walt disney world, orlando, anaheim, universal studios, epcot, theme park, legoland', 'MCO SNA'],
  paris: ['paris', 'CDG ORY'],
  london: ['london', 'LHR LGW STN LCY LTN'],
  rome: ['rome, roma', 'FCO CIA'],
  tokyo: ['tokyo, japan, kyoto, osaka, hiroshima', 'HND NRT KIX'],
  island: ['hawaii, honolulu, waikiki, maui, kauai, oahu, kona, big island, tahiti, bora bora, fiji, bali, st lucia, saint lucia, samoa, costa rica', 'HNL OGG LIH KOA ITO PPT NAN DPS UVF SJO LIR'],
  beach: ['beach, coast, cruise, miami, fort lauderdale, tampa, key west, florida keys, destin, pensacola, gulf shores, panama city beach, myrtle beach, outer banks, hilton head, san diego, galveston, cancun, tulum, playa del carmen, cabo, cabo san lucas, puerto vallarta, mexico, jamaica, bahamas, nassau, aruba, curacao, barbados, bermuda, puerto rico, san juan, punta cana, dominican republic, turks and caicos, cayman, caribbean, maldives, phuket, santa barbara, sarasota, clearwater, st pete, naples florida, virginia beach', 'MIA FLL TPA EYW VPS PNS ECP MYR SAN CUN SJD PVR MBJ NAS AUA CUR BGI BDA SJU PUJ PLS GCM MLE HKT RSW SRQ PBI PIE SBA HHH'],
  snow: ['ski, skiing, snowboarding, snow, aspen, vail, breckenridge, telluride, steamboat springs, park city, whistler, tahoe, jackson hole, big sky, zermatt, iceland, reykjavik, alaska, anchorage, fairbanks, juneau, lapland, antarctica', 'ASE EGE HDN TEX JAC KEF ANC FAI JNU'],
  mountains: ['mountain, mountains, denver, boulder, colorado, colorado springs, estes park, salt lake city, utah, bozeman, montana, glacier national park, yellowstone, grand teton, wyoming, boise, idaho, asheville, smokies, smoky mountains, gatlinburg, pigeon forge, banff, calgary, switzerland, zurich, geneva, innsbruck, alps, patagonia, peru, cusco, machu picchu, nepal, queenstown, new zealand', 'DEN COS SLC BZN MSO FCA BOI AVL TYS YYC ZRH GVA INN CUZ ZQN KTM'],
  desert: ['desert, phoenix, scottsdale, tucson, sedona, arizona, grand canyon, flagstaff, palm springs, joshua tree, moab, zion, bryce canyon, monument valley, santa fe, albuquerque, taos, new mexico, el paso, big bend, marfa, reno, morocco, marrakech, dubai, abu dhabi, egypt, cairo', 'PHX TUS PSP ABQ SAF ELP FLG RNO RAK DXB AUH CAI'],
  forest: ['cabin, camping, lake, forest, national park, portland, oregon, olympic, redwood, yosemite, sequoia, maine, bar harbor, acadia, vermont, burlington, new hampshire, adirondacks, ozarks, hot springs, eureka springs, branson, minnesota, duluth, michigan, traverse city, wisconsin dells, vancouver, victoria, quebec, finland, norway, sweden', 'PDX PWM BGR BTV TVC DLH YVR YYJ'],
  oldtown: ['lisbon, porto, portugal, madrid, barcelona, seville, spain, florence, venice, milan, naples, amalfi, tuscany, sicily, italy, athens, greece, santorini, croatia, dubrovnik, split, prague, vienna, budapest, salzburg, munich, germany, berlin, amsterdam, brussels, bruges, copenhagen, stockholm, edinburgh, scotland, dublin, ireland, france, europe, istanbul, turkey, savannah, charleston, san miguel de allende, cartagena', 'LIS OPO MAD BCN SVQ FLR VCE MXP NAP PMO CTA ATH JTR DBV SPU PRG VIE BUD SZG MUC BER FRA AMS BRU CPH ARN EDI DUB NCE IST SAV CHS CTG'],
  countryside: ['napa, sonoma, wine country, farm, ranch, kentucky, lexington, iowa, des moines, nebraska, kansas, vineyard, finger lakes, amish country, lancaster, cotswolds', 'STS LEX DSM'],
  city: ['boston, philadelphia, atlanta, dallas, fort worth, austin, san antonio, nashville, memphis, st louis, saint louis, kansas city, minneapolis, st paul, detroit, cleveland, columbus, cincinnati, pittsburgh, indianapolis, milwaukee, baltimore, charlotte, raleigh, richmond, louisville, birmingham, jacksonville, oklahoma city, tulsa, omaha, sacramento, san jose, toronto, montreal, ottawa, mexico city, hong kong, singapore, seoul, shanghai, beijing, taipei, bangkok, sydney, melbourne, auckland, buenos aires, sao paulo, rio de janeiro', 'BOS PHL ATL DFW DAL AUS SAT BNA MEM STL MCI MSP DTW CLE CMH CVG PIT IND MKE BWI CLT RDU RIC SDF BHM JAX OKC TUL OMA SMF SJC YYZ YUL YOW MEX HKG SIN ICN PVG PEK TPE BKK SYD MEL AKL EZE GRU GIG']
};
const words = [], codes = {};
for (const [k, [w, c]] of Object.entries(PLACES)) { for (const x of w.split(', ')) words.push([x, k]); for (const x of c.split(' ')) codes[x] = k; }
words.sort((a, b) => b[0].length - a[0].length);   // the longest name wins, so "Palm Springs" beats "Springs"
const plain = s => ' ' + String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim() + ' ';

// where the outbound flights end: the flight before the longest stay
function airport(legs) {
  const F = (Array.isArray(legs) ? legs : []).filter(l => l?.type === 'flight' && l.to), day = l => Date.parse(l.date) || 0;
  let best = F[0], gap = 0;
  for (let i = 0; i < F.length - 1; i++) { const g = day(F[i + 1]) - day(F[i]); if (g > gap) { gap = g; best = F[i]; } }
  return String(best?.to ?? '').trim().toUpperCase();
}
export function themeFor(trip) {
  if (Object.hasOwn(SCENES, trip?.theme ?? '')) return trip.theme;
  const t = plain(trip?.title), a = airport(trip?.legs);
  return words.find(([w]) => t.includes(' ' + w + ' '))?.[1] ?? (Object.hasOwn(codes, a) ? codes[a] : 'away');
}

const drawn = {};
// {name, style, art}: put style on the banner and art where the drawing goes
export function scene(trip) {
  const name = themeFor(trip); let s = SCENES[name], n = 0;
  if (s.alt) { for (const c of plain(trip?.title)) n = (n * 31 + c.charCodeAt(0)) % 9973; n %= s.alt.length; s = {...s, ...s.alt[n]}; }
  const art = drawn[name + n] ??= `<svg class="art" viewBox="0 0 ${W} 200" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false">${s.draw(s)}</svg>`;
  return {name, style: `--s1:${s.sky[0]};--s2:${s.sky[1]};--mid:${s.mid ?? `color-mix(in srgb,${s.sky[1]},${s.glow})`};--glow:${s.glow};--gnd:${s.ground}`, art};
}
