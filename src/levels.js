// Les niveaux du joueur (en survie) : tuer des monstres et des créatures donne de l'expérience ;
// chaque niveau donne un point, à dépenser en améliorations (une case de plus dans le sac, une barre
// de faim plus grande, plus de cœurs, moins de dégâts…). Les niveaux montent de plus en plus
// lentement (jusqu'à 100), et chaque rang d'une amélioration coûte un point de plus que le
// précédent (le sac : un point de plus toutes les 5 cases) : on ne peut pas tout prendre (99 points
// pour bien plus que ça en tout).
export const LEVEL_MAX = 100;
// (l'expérience pour passer du niveau l au suivant : 46 au niveau 1, ~230 au niveau 10, ~2160 au 50)
export const xpFor = (l) => Math.round(40 + 6 * Math.pow(l, 1.5));

// base : le prix du premier rang ; il monte d'un point tous les step rangs (1 : à chaque rang)
export const PERKS = [
  { id: 'sac', nom: 'Sac plus grand', desc: '+1 case dans le sac', max: 25, base: 1, step: 5, ico: '🎒', fmt: (r) => '+' + r + ' case' + (r > 1 ? 's' : '') },
  { id: 'estomac', nom: 'Estomac', desc: '+1 cuisse : une barre de faim plus grande', max: 4, base: 2, ico: '🍖', fmt: (r) => '+' + r + ' cuisse' + (r > 1 ? 's' : '') },
  { id: 'vitalite', nom: 'Vitalité', desc: '+1 cœur', max: 4, base: 2, ico: '❤', fmt: (r) => '+' + r + ' cœur' + (r > 1 ? 's' : '') },
  { id: 'robustesse', nom: 'Robustesse', desc: '3 % de dégâts reçus en moins', max: 10, base: 1, ico: '🛡', fmt: (r) => '-' + r * 3 + ' % de dégâts' },
  { id: 'agilite', nom: 'Agilité', desc: '+2 % de vitesse de marche et de course', max: 5, base: 1, ico: '👟', fmt: (r) => '+' + r * 2 + ' % de vitesse' },
  { id: 'mineur', nom: 'Mineur', desc: '+5 % de vitesse pour casser les blocs', max: 6, base: 1, ico: '⛏', fmt: (r) => '+' + r * 5 + ' % pour casser' },
  { id: 'sobriete', nom: 'Sobriété', desc: '5 % de faim perdue en moins', max: 6, base: 1, ico: '🌿', fmt: (r) => '-' + r * 5 + ' % de faim perdue' },
];
export const PERK = Object.fromEntries(PERKS.map((p) => [p.id, p]));
// le prix du rang r (0 : le premier)
const priceOf = (p, r) => p.base + Math.floor(r / (p.step || 1));

// L'expérience donnée par une créature tuée (selon sa vie ; les monstres en donnent trois fois plus)
export function xpOfKill(sp, baby = false) {
  if (!sp || sp.villager || sp.prisoner || baby) return 0;
  const hp = Math.max(1, sp.health || 10);
  return Math.max(1, Math.round(hp * (sp.hostile || sp.robot ? 1.5 : 0.5)));
}

export class Levels {
  constructor() { this.reset(); this.onChange = null; this.onLevel = null; }
  reset() { this.level = 1; this.xp = 0; this.perks = {}; }
  rank(id) { return this.perks[id] || 0; }
  // (les points dépensés : la somme des prix des rangs pris)
  spent() { let n = 0; for (const p of PERKS) for (let r = 0; r < this.rank(p.id); r++) n += priceOf(p, r); return n; }
  points() { return Math.max(0, this.level - 1 - this.spent()); }
  cost(id) { const p = PERK[id], r = this.rank(id); return !p || r >= p.max ? null : priceOf(p, r); }
  buy(id) {
    const c = this.cost(id);
    if (c === null || c > this.points()) return false;
    this.perks[id] = this.rank(id) + 1;
    this.onChange?.();
    return true;
  }
  need() { return this.level >= LEVEL_MAX ? 0 : xpFor(this.level); }
  gain(n) {
    if (!(n > 0) || this.level >= LEVEL_MAX) return 0;
    this.xp += n;
    let up = 0;
    while (this.level < LEVEL_MAX && this.xp >= xpFor(this.level)) { this.xp -= xpFor(this.level); this.level++; up++; }
    if (this.level >= LEVEL_MAX) this.xp = 0;
    if (up) this.onLevel?.(this.level, up);
    this.onChange?.();
    return up;
  }
  // Les effets des améliorations
  bonus() {
    const r = (id) => this.rank(id);
    return { slots: r('sac'), hunger: 2 * r('estomac'), health: 2 * r('vitalite'), armor: 1 - 0.03 * r('robustesse'), speed: 1 + 0.02 * r('agilite'), mine: 1 + 0.05 * r('mineur'), drain: 1 - 0.05 * r('sobriete') };
  }
  serialize() { return { l: this.level, x: Math.round(this.xp), p: { ...this.perks } }; }
  load(d) {
    this.reset();
    if (!d || typeof d !== 'object') { this.onChange?.(); return; }
    this.level = Math.max(1, Math.min(LEVEL_MAX, Math.floor(+d.l) || 1));
    this.xp = Math.max(0, Math.min(xpFor(this.level), +d.x || 0));
    for (const p of PERKS) { const v = Math.floor(+d.p?.[p.id]) || 0; if (v > 0) this.perks[p.id] = Math.min(p.max, v); }
    // (des points en trop dépensés : un fichier modifié à la main ; on retire des rangs)
    while (this.spent() > this.level - 1) { const p = PERKS.find((x) => this.rank(x.id) > 0); if (!p) break; this.perks[p.id]--; }
    this.onChange?.();
  }
}

// ---------- L'écran des niveaux ----------
const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt !== undefined) e.textContent = txt; return e; };
// o = { levels, onBuy(id), onClose() }
// Une ligne par amélioration : l'icône, le nom et son effet actuel, les rangs (par groupes de 5),
// le bouton « + » avec son prix.
export function levelsScreen(root, o) {
  const L = o.levels;
  const draw = () => {
    root.replaceChildren();
    const pts = L.points(), need = L.need();
    const h = el('div', 'lv-head');
    const badge = el('div', 'lv-lvl');
    badge.append(el('small', '', 'Niveau'), el('b', '', String(L.level)));
    const mid = el('div', 'lv-mid');
    const bar = el('div', 'lv-bar'), fill = el('i');
    fill.style.width = (need ? Math.min(100, (L.xp / need) * 100) : 100) + '%';
    bar.appendChild(fill);
    mid.append(bar, el('span', 'lv-sub', L.level >= LEVEL_MAX ? 'Niveau maximum' : Math.floor(L.xp) + ' / ' + need + ' XP'));
    const x = el('button', 'lv-close', '✕');
    x.title = 'Fermer (Échap)';
    x.addEventListener('click', o.onClose);
    h.append(badge, mid, el('span', 'lv-pts' + (pts ? ' on' : ''), pts + ' pt' + (pts > 1 ? 's' : '')), x);
    root.appendChild(h);
    const list = el('div', 'lv-list');
    for (const p of PERKS) {
      const r = L.rank(p.id), c = L.cost(p.id);
      const row = el('div', 'lv-row' + (r ? ' has' : '') + (c === null ? ' max' : ''));
      row.title = p.desc;
      const name = el('div', 'lv-name');
      name.append(el('b', '', p.nom), el('small', '', r ? p.fmt(r) : p.desc));
      const pips = el('div', 'lv-pips');
      for (let i = 0; i < p.max; i++) { const d = el('i', i < r ? 'on' : ''); if (i && i % 5 === 0) d.classList.add('cut'); pips.appendChild(d); }
      const b = el('button', 'lv-buy', c === null ? 'Max' : '+ ' + c + ' pt' + (c > 1 ? 's' : ''));
      b.disabled = c === null || c > pts;
      b.title = c === null ? 'Au maximum' : 'Prendre le rang ' + (r + 1) + ' (' + c + ' point' + (c > 1 ? 's' : '') + ')';
      b.addEventListener('click', () => { o.onBuy(p.id); draw(); });
      row.append(el('span', 'lv-ico', p.ico), name, pips, el('span', 'lv-rank', r + '/' + p.max), b);
      list.appendChild(row);
    }
    root.appendChild(list);
    root.appendChild(el('p', 'lv-note', 'Un point par niveau, en tuant des monstres et des créatures. Les rangs coûtent de plus en plus cher.'));
  };
  root.dataset.lv = '1';
  draw();
  return draw;
}
