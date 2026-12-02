// L'écran du réseau électrique (clic droit sur un câble, un transformateur ou une batterie, sans bloc
// en main) : production, consommation, charge des batteries, et un graphique des 10 dernières minutes
// (voir industry.netReport). main.js fournit o : fetch(cb) (le rapport, tout de suite ou plus tard pour
// un invité), icon(id, taille), name(id), onClose()

const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt !== undefined) e.textContent = txt; return e; };
// des watts lisibles : 950 W, 12,4 kW, 1,2 MW
export const watts = (w) => {
  const a = Math.abs(w);
  if (a >= 1e6) return (w / 1e6).toFixed(2).replace('.', ',') + ' MW';
  if (a >= 1e4) return (w / 1e3).toFixed(1).replace('.', ',') + ' kW';
  return Math.round(w) + ' W';
};
const joules = (j) => (j >= 1e6 ? (j / 1e6).toFixed(2).replace('.', ',') + ' MJ' : j >= 1e3 ? Math.round(j / 1e3) + ' kJ' : Math.round(j) + ' J');
const COL = { prod: '#f0c040', use: '#f06050', charge: '#3aa8f0' };

export class PowerScreen {
  constructor() { this.root = null; this.o = null; this.timer = 0; this.rep = null; }
  get isOpen() { return !!this.root; }

  open(root, o) {
    this.root = root;
    this.o = o;
    root.replaceChildren(el('p', 'pw-note', 'Lecture du réseau…'));
    this.pull();
    clearInterval(this.timer);
    this.timer = setInterval(() => this.pull(), 1000);
  }
  close() { clearInterval(this.timer); this.timer = 0; this.root = null; this.o = null; }
  pull() { const o = this.o; o?.fetch((rep) => { if (this.o === o) this.show(rep); }); }

  show(rep) {
    const { root, o } = this;
    if (!root) return;
    this.rep = rep;
    root.replaceChildren();
    const head = el('div', 'pw-head');
    head.append(el('h2', '', 'Réseau électrique'));
    const x = el('button', 'pw-close', 'Fermer');
    x.addEventListener('click', () => o.onClose());
    if (!rep) { root.append(head, el('p', 'pw-note', 'Ce bloc ne fait partie d\'aucun réseau.')); head.appendChild(x); return; }
    head.appendChild(el('span', 'pw-sub', rep.members + ' blocs · ' + rep.cables + ' câbles · ' + rep.transfos + ' transformateur' + (rep.transfos > 1 ? 's' : '')));
    head.appendChild(x);
    root.appendChild(head);
    // les chiffres
    const tiles = el('div', 'pw-tiles');
    const tile = (label, val, cls, sub) => { const t = el('div', 'pw-tile ' + (cls || '')); t.append(el('span', 'pw-l', label), el('b', '', val)); if (sub) t.appendChild(el('span', 'pw-s', sub)); tiles.appendChild(t); };
    tile('Production', watts(rep.prod), 'prod', rep.eff < 1 ? 'pertes en ligne : ' + Math.round((1 - rep.eff) * 100) + ' %' : 'sans pertes');
    tile('Consommation', watts(rep.demand), 'use', rep.demand ? 'servie à ' + Math.round(rep.ratio * 100) + ' %' : 'rien ne tourne');
    const pct = rep.cap ? Math.round((rep.stored / rep.cap) * 100) : 0;
    tile('Batteries', rep.cap ? pct + ' %' : 'aucune', 'charge', rep.cap ? joules(rep.stored) + ' / ' + joules(rep.cap) + (rep.flow > 0 ? ' · charge ' + watts(rep.flow) : rep.flow < 0 ? ' · décharge ' + watts(-rep.flow) : '') : '');
    const bal = rep.prod - rep.demand;
    tile('Bilan', (bal >= 0 ? '+' : '') + watts(bal), bal >= 0 ? 'ok' : 'bad', bal >= 0 ? 'le réseau suffit' : rep.flow < 0 ? 'les batteries complètent' : 'il manque du courant : les machines ralentissent');
    root.appendChild(tiles);
    if (rep.eff < 1) root.appendChild(el('p', 'pw-warn', 'Trop de câbles pour ce réseau : une partie du courant se perd. Ajoute un transformateur.'));
    // le graphique
    const box = el('div', 'pw-graph');
    const leg = el('div', 'pw-leg');
    for (const [k, t] of [['prod', 'Production'], ['use', 'Consommation'], ['charge', 'Charge des batteries (%)']]) { const s = el('span'); const i = el('i'); i.style.background = COL[k]; s.append(i, document.createTextNode(t)); leg.appendChild(s); }
    box.appendChild(leg);
    const cv = el('canvas');
    box.appendChild(cv);
    root.appendChild(box);
    requestAnimationFrame(() => this.draw(cv, rep));
    // qui produit, qui consomme
    const lists = el('div', 'pw-lists');
    for (const [title, list, empty] of [['Ce qui produit', rep.gens, 'Aucune source qui produit'], ['Ce qui consomme', rep.users, 'Aucune machine branchée']]) {
      const c = el('div', 'pw-list');
      c.appendChild(el('h3', '', title));
      if (!list.length) c.appendChild(el('p', 'pw-note', empty));
      for (const [id, n, w] of list) { const r = el('div', 'pw-row'); r.append(o.icon(id, 24), el('span', 'pw-n', (n > 1 ? n + ' × ' : '') + o.name(id)), el('b', '', watts(w))); c.appendChild(r); }
      lists.appendChild(c);
    }
    root.appendChild(lists);
  }

  draw(cv, rep) {
    const W = cv.clientWidth || 600, H = cv.clientHeight || 200, dpr = window.devicePixelRatio || 1;
    cv.width = W * dpr; cv.height = H * dpr;
    const g = cv.getContext('2d');
    g.scale(dpr, dpr);
    const L = 54, R = 40, T = 8, B = 22, w = W - L - R, h = H - T - B;
    const pts = rep.hist.concat([[rep.prod, Math.min(rep.demand, rep.demand * rep.ratio), rep.cap ? rep.stored / rep.cap : 0]]);
    const N = 121, max = Math.max(10, ...pts.map((p) => Math.max(p[0], p[1]))) * 1.1;
    g.font = '11px "Segoe UI", system-ui, sans-serif';
    g.fillStyle = '#8ea0ad'; g.strokeStyle = '#2c353d'; g.lineWidth = 1;
    // la grille : 4 traits de watts, une marque par 2 minutes
    for (let i = 0; i <= 4; i++) {
      const y = T + h - (h * i) / 4;
      g.beginPath(); g.moveTo(L, y); g.lineTo(L + w, y); g.stroke();
      g.textAlign = 'right'; g.fillText(watts((max * i) / 4), L - 6, y + 4);
      g.textAlign = 'left'; g.fillText(i * 25 + ' %', L + w + 6, y + 4);
    }
    g.textAlign = 'center';
    for (let m = 0; m <= 10; m += 2) { const xx = L + w - (w * m) / 10; g.fillText(m ? '-' + m + ' min' : 'maintenant', xx, H - 6); }
    // les courbes (la dernière à droite : maintenant)
    const X = (i) => L + w - (w * (pts.length - 1 - i)) / (N - 1);
    const line = (f, col, dash) => {
      g.strokeStyle = col; g.lineWidth = 2; g.setLineDash(dash || []);
      g.beginPath();
      pts.forEach((p, i) => { const y = T + h - f(p) * h; if (i) g.lineTo(X(i), y); else g.moveTo(X(i), y); });
      g.stroke();
    };
    if (rep.cap) line((p) => p[2], COL.charge, [5, 4]);
    line((p) => p[1] / max, COL.use);
    line((p) => p[0] / max, COL.prod);
    g.setLineDash([]);
    if (pts.length < 3) { g.fillStyle = '#8ea0ad'; g.textAlign = 'center'; g.fillText('L\'historique se remplit (un point toutes les ' + rep.step + ' s, tant que la zone est chargée)', L + w / 2, T + h / 2); }
  }
}
