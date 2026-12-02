// Le dessin en pixels hexagonaux (comme les textures du jeu : pointe en haut, rangées impaires
// décalées) : la grille, son image PNG, l'éditeur de pixels, l'aperçu d'un bloc. Partagé par
// l'éditeur de mods du jeu (modsui.js) et l'atelier des contenus (outils/atelier-contenus.js).
const canvasOf = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });

// ---------- Grille de pixels hexagonaux (comme outils/textures-*.cjs : pointe en haut, rangées impaires décalées) ----------
export const GRID = { block: { cols: 16, rows: 18, w: 48, outline: false }, icon: { cols: 18, rows: 20, w: 26, outline: true } };
export const kindOf = (face) => (face === 'icone' ? 'icon' : 'block');
export const geom = (G, w) => { const R = w / Math.sqrt(3), dy = R * 1.5; return { R, dy, W: Math.ceil(G.cols * w + w / 2), H: Math.ceil((G.rows - 1) * dy + 2 * R) }; };
export const CH = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';
const hash = (c, r, s = 0) => { let h = (c * 374761393 + r * 668265263 + s * 2147483647) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
export const hexRgb = (s) => [parseInt(s.slice(1, 3), 16), parseInt(s.slice(3, 5), 16), parseInt(s.slice(5, 7), 16)];
// une grille : { cols, rows, cells: [couleur '#rrggbb' | null], grain }
export function newGrid(face, fill = '#8a8f99') {
  const G = GRID[kindOf(face)];
  const cells = new Array(G.cols * G.rows).fill(face === 'icone' ? null : fill);
  if (face === 'icone') for (let r = 4; r < G.rows - 4; r++) for (let c = 4; c < G.cols - 4; c++) cells[r * G.cols + c] = fill;
  return { face, cols: G.cols, rows: G.rows, cells, grain: true };
}
export function packGrid(g) {
  const pal = [...new Set(g.cells.filter(Boolean))].slice(0, CH.length);
  return { p: pal, d: g.cells.map((c) => (c ? CH[pal.indexOf(c)] ?? CH[0] : '.')).join(''), grain: g.grain ? 1 : 0 };
}
export function unpackGrid(face, o) {
  const G = GRID[kindOf(face)], g = newGrid(face);
  if (!o || typeof o.d !== 'string') return null;
  g.cells = [...o.d.padEnd(G.cols * G.rows, '.')].slice(0, G.cols * G.rows).map((ch) => (ch === '.' ? null : o.p?.[CH.indexOf(ch)] || null));
  g.grain = !!o.grain;
  return g;
}
// couleur affichée d'une case (avec le grain), ou null
export function cellColor(g, c, r) {
  if (c < 0 || r < 0 || c >= g.cols || r >= g.rows) return null;
  const v = g.cells[r * g.cols + c];
  if (!v) return null;
  const rgb = hexRgb(v);
  if (!g.grain) return rgb;
  const k = 0.92 + hash(c, r, 7) * 0.16;
  return rgb.map((x) => Math.max(0, Math.min(255, Math.round(x * k))));
}
const NB = (r) => (r & 1 ? [[0, -1], [1, -1], [-1, 0], [1, 0], [0, 1], [1, 1]] : [[-1, -1], [0, -1], [-1, 0], [1, 0], [-1, 1], [0, 1]]);
// L'image (PNG) de la grille, à la taille du jeu (voir render dans outils/textures-robots.cjs)
export function renderGrid(g) {
  const G = GRID[kindOf(g.face)], { R, dy, W, H } = geom(G, G.w), w = G.w;
  const cv = canvasOf(W, H), ctx = cv.getContext('2d'), img = ctx.createImageData(W, H), out = img.data;
  const color = (c, r) => {
    const v = cellColor(g, c, r);
    if (v || !G.outline) return v;
    return NB(r).some(([dc, dr]) => g.cells[(r + dr) * g.cols + c + dc] && c + dc >= 0 && c + dc < g.cols && r + dr >= 0 && r + dr < g.rows) ? [18, 19, 23] : null;
  };
  for (let py = 0; py < H; py++) for (let px = 0; px < W; px++) {
    const r0 = Math.round((py - R) / dy);
    let best = null, bd = Infinity;
    for (let r = r0 - 1; r <= r0 + 1; r++) {
      if (r < 0 || r >= g.rows) continue;
      const off = r & 1 ? w / 2 : 0, c0 = Math.round((px - w / 2 - off) / w);
      for (let c = c0 - 1; c <= c0 + 1; c++) {
        if (c < 0 || c >= g.cols) continue;
        const cx = c * w + w / 2 + off, cy = r * dy + R, d = (px - cx) ** 2 + (py - cy) ** 2;
        if (d < bd) { bd = d; best = [c, r, cx, cy]; }
      }
    }
    if (!best) continue;
    const [c, r, cx, cy] = best, ax = Math.abs(px - cx), ay = Math.abs(py - cy);
    if (ax > w / 2 + 0.01 || ay > R - ax / Math.sqrt(3) + 0.01) continue;
    const col = color(c, r);
    if (!col) continue;
    const i = (py * W + px) * 4;
    out[i] = col[0]; out[i + 1] = col[1]; out[i + 2] = col[2]; out[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  return cv;
}
// Une image importée -> la grille (la couleur au centre de chaque case)
export function gridFromImage(face, im) {
  const G = GRID[kindOf(face)], g = newGrid(face), { R, dy, W, H } = geom(G, 10);
  const cv = canvasOf(W, H), ctx = cv.getContext('2d');
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(im, 0, 0, W, H);
  const d = ctx.getImageData(0, 0, W, H).data;
  for (let r = 0; r < G.rows; r++) for (let c = 0; c < G.cols; c++) {
    const x = Math.min(W - 1, Math.round(c * 10 + 5 + (r & 1 ? 5 : 0))), y = Math.min(H - 1, Math.round(r * dy + R)), i = (y * W + x) * 4;
    g.cells[r * G.cols + c] = d[i + 3] < 100 ? null : '#' + [d[i], d[i + 1], d[i + 2]].map((v) => v.toString(16).padStart(2, '0')).join('');
  }
  g.grain = false;
  return g;
}

// Le bidon d'un liquide : une icône toute faite, de la couleur du liquide
export function canisterGrid(color) {
  const g = newGrid('icone'), set = (c, r, v) => { if (c >= 0 && r >= 0 && c < g.cols && r < g.rows) g.cells[r * g.cols + c] = v; };
  const shade = (k) => '#' + hexRgb(color).map((x) => Math.max(0, Math.min(255, Math.round(x * k))).toString(16).padStart(2, '0')).join('');
  g.cells.fill(null);
  for (let r = 4; r <= 17; r++) for (let c = 4; c <= 13; c++) set(c, r, c <= 5 ? '#b8bec8' : c >= 12 ? '#5e636c' : '#8a8f99');
  for (let c = 7; c <= 10; c++) { set(c, 2, '#3a3d44'); set(c, 3, '#3a3d44'); }
  for (let c = 10; c <= 12; c++) set(c, 1, '#3a3d44');
  for (let r = 7; r <= 15; r++) for (let c = 5; c <= 12; c++) set(c, r, c === 5 ? shade(1.35) : c >= 11 ? shade(0.7) : r === 7 ? shade(1.2) : shade(1));
  for (let c = 4; c <= 13; c++) { set(c, 6, '#6b6e75'); set(c, 16, '#6b6e75'); }
  g.grain = true;
  return g;
}

// ---------- L'éditeur de pixels ----------
export class PixelEditor {
  constructor(onChange) {
    this.onChange = onChange;
    this.g = null;
    this.color = '#8a8f99';
    this.tool = 'brush';
    this.cv = Object.assign(document.createElement('canvas'), { className: 'ed' });
    this.undo = [];
    const at = (ev) => {
      const b = this.cv.getBoundingClientRect(), x = ((ev.clientX - b.left) * this.cv.width) / b.width, y = ((ev.clientY - b.top) * this.cv.height) / b.height;
      return this.cellAt(x, y);
    };
    let down = false;
    this.cv.addEventListener('pointerdown', (ev) => { if (!this.g) return; down = true; this.cv.setPointerCapture(ev.pointerId); this.pushUndo(); this.apply(at(ev), ev.button === 2); });
    this.cv.addEventListener('pointermove', (ev) => { if (down && (this.tool === 'brush' || this.tool === 'erase')) this.apply(at(ev), ev.buttons === 2); });
    this.cv.addEventListener('pointerup', () => { down = false; });
    this.cv.addEventListener('contextmenu', (ev) => ev.preventDefault());
  }
  set(g) { this.g = g; this.undo = []; const G = GRID[kindOf(g.face)], cw = G.cols > 16 ? 22 : 26, { W, H } = geom(G, cw); this.cw = cw; this.cv.width = W; this.cv.height = H; this.cv.style.width = W + 'px'; this.draw(); }
  pushUndo() { this.undo.push(this.g.cells.slice()); if (this.undo.length > 60) this.undo.shift(); }
  back() { const u = this.undo.pop(); if (u) { this.g.cells = u; this.draw(); this.onChange(); } }
  cellAt(x, y) {
    const G = this.g, { R, dy } = geom(G, this.cw), w = this.cw, r0 = Math.round((y - R) / dy);
    let best = null, bd = Infinity;
    for (let r = r0 - 1; r <= r0 + 1; r++) {
      if (r < 0 || r >= G.rows) continue;
      const off = r & 1 ? w / 2 : 0;
      for (let c = Math.round((x - w / 2 - off) / w) - 1; c <= Math.round((x - w / 2 - off) / w) + 1; c++) {
        if (c < 0 || c >= G.cols) continue;
        const d = (x - c * w - w / 2 - off) ** 2 + (y - r * dy - R) ** 2;
        if (d < bd) { bd = d; best = [c, r]; }
      }
    }
    return bd < w * w ? best : null;
  }
  apply(cell, right) {
    if (!cell) return;
    const g = this.g, [c, r] = cell, i = r * g.cols + c, tool = right ? 'erase' : this.tool;
    if (tool === 'pick') { if (g.cells[i]) { this.color = g.cells[i]; this.onPick?.(this.color); } return; }
    if (tool === 'fill') {
      const from = g.cells[i], to = this.color;
      if (from === to) return;
      const st = [[c, r]], seen = new Set();
      while (st.length) {
        const [x, y] = st.pop(), k = y * g.cols + x;
        if (x < 0 || y < 0 || x >= g.cols || y >= g.rows || seen.has(k) || g.cells[k] !== from) continue;
        seen.add(k); g.cells[k] = to;
        for (const [dx, dy] of NB(y)) st.push([x + dx, y + dy]);
      }
    } else if (tool === 'noise') {
      // (varie un peu la couleur : un aspect naturel)
      const v = g.cells[i] || this.color, k = 0.85 + Math.random() * 0.3;
      g.cells[i] = '#' + hexRgb(v).map((x) => Math.max(0, Math.min(255, Math.round(x * k))).toString(16).padStart(2, '0')).join('');
    } else g.cells[i] = tool === 'erase' ? (g.face === 'icone' ? null : g.cells[i] && this.g.face !== 'icone' ? null : null) : this.color;
    this.draw();
    this.onChange();
  }
  draw() {
    const g = this.g, ctx = this.cv.getContext('2d'), w = this.cw, { R, dy } = geom(g, w);
    ctx.clearRect(0, 0, this.cv.width, this.cv.height);
    for (let r = 0; r < g.rows; r++) for (let c = 0; c < g.cols; c++) {
      const cx = c * w + w / 2 + (r & 1 ? w / 2 : 0), cy = r * dy + R;
      ctx.beginPath();
      for (let k = 0; k < 6; k++) { const a = Math.PI / 6 + (k * Math.PI) / 3; ctx.lineTo(cx + Math.cos(a) * (R - 0.4), cy + Math.sin(a) * (R - 0.4)); }
      ctx.closePath();
      const col = cellColor(g, c, r);
      if (col) { ctx.fillStyle = 'rgb(' + col.join(',') + ')'; ctx.fill(); }
      else { ctx.strokeStyle = '#ffffff14'; ctx.stroke(); }
    }
  }
}

// L'aperçu d'un bloc (un prisme hexagonal vu de trois quarts) ou d'une icône, dans le canvas cv.
// side, top : images (canvas ou <img> chargées) ; icon : l'image d'un objet (sinon un bloc)
export function drawPreview(cv, { side, top, icon, light = 0 }) {
  const ctx = cv.getContext('2d'), W = cv.width;
  ctx.clearRect(0, 0, W, W);
  ctx.imageSmoothingEnabled = false;
  if (icon) { const k = Math.min((W * 0.7) / icon.width, (W * 0.7) / icon.height); ctx.drawImage(icon, (W - icon.width * k) / 2, (W - icon.height * k) / 2, icon.width * k, icon.height * k); return; }
  if (!side) return;
  top ||= side;
  const cx = W / 2, cy = W * 0.42, R = W * 0.3, sq = 0.5, h = W * 0.36;
  const P = (k) => { const a = (Math.PI / 3) * k + Math.PI / 6; return [cx + Math.cos(a) * R, cy + Math.sin(a) * R * sq]; };
  const shades = [0.62, 0.8, 0.7];
  for (const k of [0, 1, 2]) {
    const [x0, y0] = P(k), [x1, y1] = P(k + 1);
    ctx.save();
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.lineTo(x1, y1 + h); ctx.lineTo(x0, y0 + h); ctx.closePath(); ctx.clip();
    ctx.setTransform((x1 - x0) / side.width, (y1 - y0) / side.width, 0, h / side.height, x0, y0);
    ctx.drawImage(side, 0, 0);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = 'rgba(0,0,0,' + (1 - shades[k]) + ')';
    ctx.fillRect(0, 0, W, W);
    ctx.restore();
  }
  ctx.save();
  ctx.beginPath();
  for (let k = 0; k < 6; k++) ctx.lineTo(...P(k));
  ctx.closePath(); ctx.clip();
  ctx.drawImage(top, cx - R, cy - R * sq, R * 2, R * 2 * sq);
  ctx.restore();
  if (light > 0) { ctx.globalCompositeOperation = 'lighter'; const g = ctx.createRadialGradient(cx, cy + h / 2, 10, cx, cy + h / 2, W * 0.5); g.addColorStop(0, 'rgba(255,220,140,' + light / 40 + ')'); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, W); ctx.globalCompositeOperation = 'source-over'; }
}
