// L'entretien des usines (installé sur Industry, voir industry.js) :
//  - l'usure : une machine qui travaille s'use (en panne à 100 %, au bout de 2 heures de travail,
//    deux fois plus vite si elle chauffe trop) ; une pièce de rechange la répare (le joueur, ou les
//    robots d'une station de maintenance, voir main.js et drones.js) ;
//  - la chaleur : les grosses machines chauffent en travaillant ; l'air, l'eau et les
//    refroidisseurs qui les touchent les refroidissent, un tuyau d'eau aussi (il en boit). À 100 %
//    elles s'arrêtent (surchauffe) jusqu'à redescendre à 60 % ; elles réchauffent l'air autour ;
//  - la pollution de l'eau : les machines près de l'eau, les puits de pétrole et les raffineries
//    la salissent ; les stations d'épuration la nettoient. Les purificateurs nettoient l'air, et
//    les arbres absorbent un peu des deux (replanter aide) ;
//  - la pile à combustible ; le rapport de l'ordinateur central.
import { NEIGHBORS, hexToWorld, worldToHex, cellKey } from './hex.js?v=1.2.0-mx5oyu98';
import { BLOCKS, ITEMS, isWater, NUKE_HOT, SPARE_PART } from './blocks.js?v=1.2.0-mx5oyu98';
import { FCELL_W, FCELL_H2, FCELL_O2, FCELL_WATER } from './liquids.js?v=1.2.0-mx5oyu98';

const AROUND = [...NEIGHBORS.map(([q, r]) => [q, r, 0]), [0, 0, 1], [0, 0, -1]];
const parse = (k) => k.split(',').map(Number);
const POL_CELL = 16;
const unCell = (k) => [((Math.floor(k / 16777216)) << 8) >> 8, ((k % 16777216) << 8) >> 8];
const cellOf = (q, r) => { const c = hexToWorld(q, r); return [Math.floor(c.x / POL_CELL), Math.floor(c.z / POL_CELL)]; };

export const WEAR_TIME = 2 * 3600;   // secondes de travail avant la panne
export const COOLER_ID = 4224;
// La chaleur que prend chaque grosse machine (% par seconde, en travaillant) ; l'air en reprend 0,3 %/s
const HEAT_MACHINE = { blast: 0.8, drill: 0.5 };
const HEAT_FMACH = { furnace: 0.8, anvil: 0.7, regoven: 0.6, reaction: 0.4 };
const HEAT_AIR = 0.3, HEAT_WATER = 0.25, HEAT_COOLER = 0.6, HEAT_PIPE = 1.5, PIPE_MB = 20;
// La pollution de l'eau (par seconde) ; elle se dissipe bien plus lentement que celle de l'air
const WPOL_MACHINE = { boiler: 0.5, blast: 1.2, crusher: 0.3, mill: 0.3, drill: 0.5 };
const WPOL_DERRICK = 0.8, WPOL_REFINERY = 1.5, WPOL_FMACH = 0.4;

// Les machines qui s'usent (pas le réacteur : il a sa propre chaleur)
export function wearable(B) {
  if (!B) return false;
  if (B.machine) return B.machine !== 'reactor';
  return !!(B.fmach || B.assembler || B.crucible || ['refinery', 'derrick', 'pump', 'genset', 'scoop', 'fcell'].includes(B.fluid));
}
export function heatSrc(B) {
  if (!B) return 0;
  if (B.machine) return HEAT_MACHINE[B.machine] || 0;
  if (B.fmach) return HEAT_FMACH[B.fmach] || 0;
  if (B.fluid === 'refinery') return 0.6;
  if (B.fluid === 'genset' && B.burn?.he3) return 0.7; // (le réacteur à fusion)
  return 0;
}

const methods = {
  upkeepClear() { this.wear.clear(); this.heat.clear(); this.overheat.clear(); this.waterPol.clear(); },
  upkeepSave() {
    return {
      wear: [...this.wear].filter(([, v]) => v > 0.5).map(([k, v]) => [k, Math.round(v * 10) / 10]),
      heat: [...this.heat].filter(([, v]) => v > 1).map(([k, v]) => [k, Math.round(v)]),
      water: [...this.waterPol].map(([k, v]) => [k, Math.round(v * 10) / 10]),
    };
  },
  upkeepLoad(d) {
    this.upkeepClear();
    for (const [k, v] of d?.wear || []) if (typeof k === 'string' && Number.isFinite(v)) this.wear.set(k, Math.min(100, Math.max(0, v)));
    for (const [k, v] of d?.heat || []) if (typeof k === 'string' && Number.isFinite(v)) { this.heat.set(k, Math.min(100, Math.max(0, v))); if (v >= 100) this.overheat.add(k); }
    for (const [k, v] of d?.water || []) if (Number.isFinite(k) && Number.isFinite(v)) this.waterPol.set(k, v);
  },

  // Arrêtée : en panne, ou en surchauffe
  stopped(k) { return (this.wear.get(k) || 0) >= 100 || this.overheat.has(k); },
  isBroken(k) { return (this.wear.get(k) || 0) >= 100; },
  halt(k) {
    const box = this.containers.map.get(k);
    if (box && box.type === 'machine') box.active = 0;
    this.gensetW.delete(k);
  },
  // Réparée (une pièce de rechange) : vrai si elle en avait besoin
  repair(k) {
    const w = this.wear.get(k) || 0;
    if (w < 1) return false;
    this.wear.delete(k);
    return true;
  },
  wearOf(k) { return this.wear.get(k) || 0; },

  // (chaque seconde) l'usure et la chaleur de chaque machine
  care(dt) {
    for (const [k, id] of this.nodes) {
      const B = BLOCKS[id];
      if (!wearable(B)) continue;
      const [q, r, y] = parse(k);
      if (!this.loaded(q, r)) continue;
      const box = this.containers.map.get(k);
      const on = !this.stopped(k) && (!!box?.active || this.fbusy.has(k) || (this.gensetW.get(k) || 0) > 0);
      // la chaleur
      const src = heatSrc(B);
      let h = this.heat.get(k) || 0;
      if (src || h) {
        let cool = HEAT_AIR;
        for (const [dq, dr, dy] of AROUND) { const n = this.get(q + dq, r + dr, y + dy); if (isWater(n)) cool += HEAT_WATER; else if (n === COOLER_ID) cool += HEAT_COOLER; }
        // (un tuyau d'eau qui la touche : il boit un peu d'eau, et la refroidit bien)
        if (h > 15) {
          const w = this.fluidNets(q, r, y).find((n) => n.f === 'water' && n.n >= 1);
          if (w) { this.drain(w, Math.min(w.n, PIPE_MB * dt)); cool += HEAT_PIPE; }
        }
        h = Math.max(0, Math.min(100, h + ((on ? src : 0) - cool) * dt));
        if (h >= 100 && !this.overheat.has(k)) { this.overheat.add(k); this.onMachine?.('hot', q, r, y, id); }
        else if (this.overheat.has(k) && h < 60) { this.overheat.delete(k); this.onMachine?.('cool', q, r, y, id); }
        if (h > 0.01) this.heat.set(k, h); else this.heat.delete(k);
      }
      // l'usure
      if (on) {
        const before = this.wear.get(k) || 0;
        const w = Math.min(100, before + (100 / WEAR_TIME) * dt * (h > 70 ? 2 : 1));
        this.wear.set(k, w);
        if (w >= 100 && before < 100) this.onMachine?.('broken', q, r, y, id);
      }
    }
    for (const k of this.heat.keys()) if (!this.nodes.has(k)) { const [q, r] = parse(k); if (this.loaded(q, r)) { this.heat.delete(k); this.overheat.delete(k); } }
    for (const k of this.wear.keys()) if (!this.nodes.has(k)) { const [q, r] = parse(k); if (this.loaded(q, r)) this.wear.delete(k); }
  },
  // Les points chauds (pour la température de l'air, voir seasons.js) : [x, y, z, °C]
  hotSpots() {
    const out = [];
    for (const [k, h] of this.heat) {
      if (h < 30) continue;
      const [q, r, y] = parse(k), c = hexToWorld(q, r);
      out.push([c.x, y + 0.5, c.z, h * 0.25]);
    }
    for (const [k, id] of this.nodes) {
      if (!BLOCKS[id]?.nuke) continue;
      const box = this.containers.map.get(k), h = box?.cook || 0;
      if (h < 30) continue;
      const [q, r, y] = parse(k), c = hexToWorld(q, r);
      out.push([c.x, y + 0.5, c.z, h * 0.3]);
    }
    return out.slice(0, 64);
  },

  // ---------- La pile à combustible ----------
  fuelCell(k, q, r, y, dt) {
    const nets = this.fluidNets(q, r, y);
    const h2 = nets.find((n) => n.f === 'lh2' && n.n > 0), o2 = nets.find((n) => n.f === 'lox' && n.n > 0);
    if (!h2 || !o2) { this.gensetW.delete(k); return; }
    this.drain(h2, Math.min(h2.n, FCELL_H2 * dt));
    this.drain(o2, Math.min(o2.n, FCELL_O2 * dt));
    const w = nets.find((n) => n.f === 'water' && n.cap > n.n);
    if (w) this.pour(w, 'water', Math.min(w.cap - w.n, FCELL_WATER * dt));
    this.gensetW.set(k, FCELL_W);
  },

  // ---------- La pollution de l'eau, les purificateurs, les arbres ----------
  nearWater(q, r, y) {
    for (const [dq, dr, dy] of AROUND) if (isWater(this.get(q + dq, r + dr, y + dy))) return true;
    for (let d = 2; d <= 3; d++) if (isWater(this.get(q, r, y - d))) return true;
    return false;
  },
  waterPolAt(x, z) { return this.waterPol.get(cellKey(Math.floor(x / POL_CELL), Math.floor(z / POL_CELL))) || 0; },
  waterPollute(dt) {
    const W = this.waterPol, add = (q, r, v) => { const [sx, sz] = cellOf(q, r), ck = cellKey(sx, sz); W.set(ck, (W.get(ck) || 0) + v); };
    for (const [k, id] of this.nodes) {
      const B = BLOCKS[id];
      const [q, r, y] = parse(k);
      if (B.waterClean || B.airClean) {
        if (!this.loaded(q, r) || !(this.ratioAt(k) > 0)) continue;
        // (les purificateurs : leur carré et les 8 autour)
        const [sx, sz] = cellOf(q, r), P = B.waterClean ? W : this.pollution, k1 = (B.waterClean ? 3 : 2.5) * dt * this.ratioAt(k);
        for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) {
          const ck = cellKey(sx + dx, sz + dz), v = P.get(ck);
          if (!v) continue;
          const n = v - k1 * (dx || dz ? 0.5 : 1);
          if (n <= 0.05) P.delete(ck); else P.set(ck, n);
        }
        continue;
      }
      let src = 0;
      if (B.fluid === 'derrick') src = this.fbusy.has(k) ? WPOL_DERRICK : 0;
      else if (B.fluid === 'refinery') src = this.fbusy.has(k) ? WPOL_REFINERY * (this.nearWater(q, r, y) ? 1 : 0.3) : 0;
      else if (B.machine && WPOL_MACHINE[B.machine]) src = this.containers.map.get(k)?.active ? WPOL_MACHINE[B.machine] : 0;
      else if (B.fmach) src = this.fbusy.has(k) ? WPOL_FMACH : 0;
      if (!src || !this.loaded(q, r)) continue;
      if (B.fluid !== 'derrick' && B.fluid !== 'refinery' && !this.nearWater(q, r, y)) continue;
      add(q, r, src * dt);
    }
    // elle se dissipe lentement (moitié en 10 minutes environ), et s'étale un peu
    for (const [k, v] of W) { const n = v * 0.9988 ** dt - 0.004 * dt; if (n <= 0.05) W.delete(k); else W.set(k, n); }
  },
  // Les arbres absorbent la pollution (un carré tout boisé : 0,6 par seconde) : quelques colonnes au
  // hasard dans les carrés les plus pollués, toutes les 5 secondes
  treesAbsorb(dt) {
    this.treeT = (this.treeT || 0) + dt;
    if (this.treeT < 5) return;
    const T = this.treeT;
    this.treeT = 0;
    const cells = new Set([...this.pollution.keys(), ...this.waterPol.keys()]);
    let n = 0;
    for (const ck of cells) {
      if (n++ > 40) break;
      const [sx, sz] = unCell(ck);
      let hits = 0;
      for (let i = 0; i < 4; i++) {
        const x = (sx + Math.random()) * POL_CELL, z = (sz + Math.random()) * POL_CELL, h = worldToHex(x, z);
        if (!h || !this.loaded(h.q, h.r)) continue;
        const top = this.world.surface(h.q, h.r).h;
        for (let y = top + 1; y >= top - 10 && y > 0; y--) { const B = BLOCKS[this.get(h.q, h.r, y)]; if (B?.leaves || B?.sapling) { hits++; break; } }
      }
      if (!hits) continue;
      const f = hits / 4;
      for (const [P, k1] of [[this.pollution, 0.6], [this.waterPol, 0.2]]) {
        const v = P.get(ck);
        if (!v) continue;
        const nv = v - k1 * f * T;
        if (nv <= 0.05) P.delete(ck); else P.set(ck, nv);
      }
    }
  },

  // ---------- Ce qu'en dit le bloc (voir describe) ----------
  upkeepLines(k, id) {
    const B = BLOCKS[id], lines = [];
    if (B?.fluid === 'fcell') lines.push(this.gensetW.get(k) ? 'Elle brûle de l\'hydrogène et de l\'oxygène liquides (' + FCELL_H2 + ' et ' + FCELL_O2 + ' mB/s) : ' + FCELL_W + ' W, et rend un peu d\'eau' : 'À l\'arrêt : relie-la à un réseau d\'hydrogène liquide ET à un réseau d\'oxygène liquide (l\'électrolyseur en fait avec de l\'eau)');
    if (B?.airClean) lines.push('Il nettoie l\'air de son carré (16 × 16 blocs) et, moitié moins, des carrés voisins');
    if (B?.waterClean) lines.push('Elle nettoie l\'eau polluée de son carré et, moitié moins, des carrés voisins');
    if (B?.central) lines.push('Clic droit : les réseaux électriques, les stocks des coffres reliés, les alertes');
    if (B?.maint) lines.push('Range des Pièces de rechange dans son coffre : ses robots vont réparer seuls les machines usées (à 20 blocs)');
    if (wearable(B)) {
      const w = this.wear.get(k) || 0;
      lines.push(w >= 100 ? '⚠ EN PANNE : clic droit avec une Pièce de rechange pour la réparer' : 'Usure : ' + Math.round(w) + ' %' + (w > 80 ? ' (bientôt en panne : une Pièce de rechange la remet à neuf)' : ''));
    }
    const h = this.heat.get(k);
    if (h !== undefined || heatSrc(B)) lines.push(this.overheat.has(k) ? '⚠ SURCHAUFFE (' + Math.round(h) + ' %) : arrêtée jusqu\'à 60 % ; refroidis-la (eau, refroidisseur, tuyau d\'eau)' : 'Chaleur : ' + Math.round(h || 0) + ' %' + ((h || 0) > 70 ? ' (elle s\'use deux fois plus vite)' : ''));
    return lines;
  },

  // ---------- L'ordinateur central ----------
  // Tous les réseaux électriques (le sien en premier), les stocks des coffres qui touchent son
  // réseau, et les alertes de toutes les usines
  centralReport(k) {
    if (this.dirty) this.rebuild();
    const mine = this.netOf.get(k);
    const nets = this.nets.filter((n) => n.members.length > 1 || n === mine).map((n) => ({
      mine: n === mine, prod: Math.round(n.prod), demand: Math.round(n.demand), ratio: Math.round(n.ratio * 100) / 100,
      stored: Math.round(n.stored), cap: n.cap, members: n.members.length,
      at: (() => { const [q, r, y] = parse(n.members[0]); const c = hexToWorld(q, r); return [Math.round(c.x), y, Math.round(c.z)]; })(),
    })).sort((a, b) => (b.mine - a.mine) || (b.prod - a.prod)).slice(0, 40);
    // les coffres reliés : ceux qui touchent un bloc de son réseau
    const stock = new Map(), seen = new Set();
    if (mine) {
      for (const m of mine.members) {
        const [q, r, y] = parse(m);
        if (!this.loaded(q, r)) continue;
        for (const [dq, dr, dy] of [[0, 0, 0], ...AROUND]) {
          const kk = (q + dq) + ',' + (r + dr) + ',' + (y + dy);
          if (seen.has(kk)) continue;
          seen.add(kk);
          const b = this.containers.map.get(kk);
          if (!b || b.type !== 'chest') continue;
          for (const s of b.slots) if (s) stock.set(s.id, (stock.get(s.id) || 0) + s.n);
        }
      }
    }
    const chests = [...seen].filter((kk) => this.containers.map.get(kk)?.type === 'chest').length;
    // les alertes
    const alerts = [], where = (kk) => { const [q, r, y] = parse(kk), c = hexToWorld(q, r); return ' (' + Math.round(c.x) + ', ' + y + ', ' + Math.round(c.z) + ')'; };
    const name = (kk) => BLOCKS[this.nodes.get(kk)]?.name || 'Machine';
    for (const [kk, id] of this.nodes) {
      if (!BLOCKS[id]?.nuke) continue;
      const h = this.containers.map.get(kk)?.cook || 0;
      if (h > 70) alerts.push({ lvl: 'bad', txt: '☢ Réacteur nucléaire à ' + Math.round(h) + ' % de chaleur' + where(kk) });
      else if (h > 50) alerts.push({ lvl: 'warn', txt: 'Réacteur nucléaire chaud : ' + Math.round(h) + ' %' + where(kk) });
    }
    for (const [kk, w] of this.wear) if (w >= 100) alerts.push({ lvl: 'bad', txt: 'En panne : ' + name(kk) + where(kk) }); else if (w > 85) alerts.push({ lvl: 'warn', txt: 'Usée à ' + Math.round(w) + ' % : ' + name(kk) + where(kk) });
    for (const kk of this.overheat) alerts.push({ lvl: 'bad', txt: 'Surchauffe : ' + name(kk) + where(kk) });
    for (const [kk, h] of this.heat) if (h > 80 && !this.overheat.has(kk)) alerts.push({ lvl: 'warn', txt: 'Chaude (' + Math.round(h) + ' %) : ' + name(kk) + where(kk) });
    for (const n of this.nets) {
      if (n.demand > 0 && n.ratio < 0.99) alerts.push({ lvl: n.ratio < 0.5 ? 'bad' : 'warn', txt: 'Réseau en manque de courant : ' + Math.round(n.ratio * 100) + ' % servi' + where(n.members[0]) });
      if (n.cap > 0 && n.stored / n.cap < 0.1 && n.demand > n.prod) alerts.push({ lvl: 'warn', txt: 'Batteries presque vides (' + Math.round((n.stored / n.cap) * 100) + ' %)' + where(n.members[0]) });
    }
    const top = (P, what) => [...P].filter(([, v]) => v > 20).sort((a, b) => b[1] - a[1]).slice(0, 3).forEach(([ck, v]) => {
      const [sx, sz] = unCell(ck);
      alerts.push({ lvl: v > 40 ? 'bad' : 'warn', txt: what + ' forte (' + Math.round(v) + ') vers (' + Math.round((sx + 0.5) * POL_CELL) + ', ' + Math.round((sz + 0.5) * POL_CELL) + ')' });
    });
    top(this.pollution, 'Pollution de l\'air');
    top(this.waterPol, 'Pollution de l\'eau');
    alerts.sort((a, b) => (a.lvl === 'bad' ? 0 : 1) - (b.lvl === 'bad' ? 0 : 1));
    const machines = [...this.nodes.values()].filter((id) => wearable(BLOCKS[id])).length;
    return {
      nets, chests, stocks: [...stock].sort((a, b) => b[1] - a[1]).slice(0, 120).filter(([id]) => BLOCKS[id] || ITEMS[id]),
      alerts: alerts.slice(0, 60), machines, broken: [...this.wear.values()].filter((w) => w >= 100).length, hot: this.overheat.size,
      airPol: Math.round([...this.pollution.values()].reduce((a, b) => a + b, 0)), waterPol: Math.round([...this.waterPol.values()].reduce((a, b) => a + b, 0)),
      prod: this.statsReport?.() || null, // (les statistiques d'usine, voir factstats.js)
    };
  },
};

export function installUpkeep(Industry) { Object.assign(Industry.prototype, methods); }
export { NUKE_HOT, SPARE_PART };
