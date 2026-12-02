// Les statistiques d'usine (voir l'onglet Production de l'ordinateur central, centralui.js) :
// - ce que les machines fabriquent et consomment, minute par minute, sur la dernière heure (objets,
//   et liquides en mB : clés 'f:<liquide>') ;
// - ce que fait chaque sorte de machine, seconde par seconde : elle travaille, elle attend son
//   entrée, sa sortie est pleine, elle manque de courant, ou elle est à l'arrêt (panne, surchauffe,
//   structure incomplète). De là, les goulots d'étranglement : « les concasseurs attendent leur
//   entrée 60 % du temps ».
// Installé sur Industry (comme upkeep.js) ; gardé dans la sauvegarde.
import { BLOCKS } from './blocks.js?v=1.2.0-mx5oyu98';

const MINUTES = 60;              // l'historique : une heure
const KEYS_MAX = 60;             // objets différents gardés par minute
export const STATES = ['work', 'noin', 'full', 'power', 'stop'];
const empty = () => ({ made: new Map(), used: new Map(), st: new Map() });
// (le nom d'une sorte de machine : sans « (allumé) »…)
const kindName = (id) => String(BLOCKS[BLOCKS[id]?.pick ?? id]?.name || BLOCKS[id]?.name || '?').replace(/\s*\(.*\)\s*$/, '');

const methods = {
  statsClear() { this.fs = { t: 0, cur: empty(), hist: [] }; this.astate = new Map(); },
  // n objets (ou mB de liquide) fabriqués / consommés
  statMade(key, n) { if (n > 0 && this.fs) this.fs.cur.made.set(key, (this.fs.cur.made.get(key) || 0) + n); },
  statUsed(key, n) { if (n > 0 && this.fs) this.fs.cur.used.set(key, (this.fs.cur.used.get(key) || 0) + n); },

  // (chaque seconde) l'état de chaque machine, puis une minute de plus dans l'historique
  statsTick(dt) {
    if (!this.fs) this.statsClear();
    const S = this.fs.cur.st;
    for (const [k, id] of this.nodes) {
      const st = this.machineState(k, id);
      if (!st) continue;
      const name = kindName(id);
      let o = S.get(name);
      if (!o) S.set(name, (o = { work: 0, noin: 0, full: 0, power: 0, stop: 0, n: 0 }));
      o[st] += dt;
      o.n += dt; // (secondes-machines : divisé par 60, le nombre moyen de machines)
    }
    this.fs.t += dt;
    if (this.fs.t >= 60) {
      this.fs.t = 0;
      this.fs.hist.push(this.fs.cur);
      if (this.fs.hist.length > MINUTES) this.fs.hist.shift();
      this.fs.cur = empty();
    }
  },
  // Ce que fait une machine en ce moment : un des STATES, ou null (pas une machine de production)
  machineState(k, id) {
    const B = BLOCKS[id];
    if (!B) return null;
    const [q, r, y] = k.split(',').map(Number);
    if (!this.loaded(q, r)) return null;
    const P = () => this.ratioAt(k) > 0;
    if (B.machine) {
      const kind = B.machine;
      if (kind === 'boiler' || kind === 'reactor') return null; // (des sources de courant : voir l'écran du réseau)
      if (this.stopped?.(k)) return 'stop';
      const box = this.containers.map.get(k);
      if (!box) return 'noin';
      if (kind === 'blast') {
        if (!box.whole) return 'stop';
        if (!this.busy(k, kind, box)) return box.input ? 'full' : 'noin';
        return box.burn > 0 ? 'work' : 'noin'; // (pas de combustible : il attend aussi une entrée)
      }
      if (!P()) return 'power';
      if (this.busy(k, kind, box)) return 'work';
      if (kind === 'drill') return box.done ? 'noin' : 'full';
      return box.input && box.output ? 'full' : 'noin';
    }
    if (B.fmach) {
      if (this.stopped?.(k)) return 'stop';
      if (!P()) return 'power';
      const s = this.fstate.get(k) || '';
      return s === 'work' || s.startsWith('smelt') ? 'work' : s === 'full' || s.startsWith('out') ? 'full' : 'noin';
    }
    if (B.assembler) {
      if (!this.config.get(k)) return null;
      if (!P()) return 'power';
      return this.astate.get(k) || 'noin';
    }
    return null;
  },

  // Le rapport (pour l'écran) : par minute sur l'heure (la minute en cours comprise), les totaux par
  // heure, les machines et les goulots d'étranglement
  statsReport() {
    if (!this.fs) this.statsClear();
    const mins = [...this.fs.hist, this.fs.cur];
    const span = Math.max(1 / 60, (this.fs.hist.length * 60 + this.fs.t) / 3600); // (heures couvertes)
    const sum = (f) => { const m = new Map(); for (const x of mins) for (const [k, n] of x[f]) m.set(k, (m.get(k) || 0) + n); return m; };
    const made = sum('made'), used = sum('used');
    const keys = [...new Set([...made.keys(), ...used.keys()])];
    // (par heure ; net : fabriqué moins consommé)
    const items = keys.map((k) => ({ k, made: Math.round((made.get(k) || 0) / span), used: Math.round((used.get(k) || 0) / span) }))
      .sort((a, b) => b.made + b.used - (a.made + a.used)).slice(0, 40);
    // les 5 plus fabriqués : leur courbe, minute par minute (les minutes finies ; sans elles, la
    // minute en cours, ramenée à une minute entière)
    const top = [...made].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([k]) => k);
    const done = this.fs.hist.length ? this.fs.hist : null, k60 = 60 / Math.max(5, this.fs.t);
    const series = top.map((k) => ({ k, v: done ? done.map((x) => Math.round(x.made.get(k) || 0)) : [Math.round((this.fs.cur.made.get(k) || 0) * k60)] }));
    // les machines : la part du temps dans chaque état
    const st = new Map();
    for (const x of mins) for (const [name, o] of x.st) {
      let a = st.get(name);
      if (!a) st.set(name, (a = { work: 0, noin: 0, full: 0, power: 0, stop: 0, n: 0 }));
      for (const s of [...STATES, 'n']) a[s] += o[s];
    }
    const machines = [...st].map(([name, a]) => ({ name, count: Math.max(1, Math.round(a.n / Math.max(1, mins.length * 60 - (60 - this.fs.t)))), ...Object.fromEntries(STATES.map((s) => [s, a.n ? a[s] / a.n : 0])) }))
      .sort((a, b) => b.count - a.count);
    // les goulots : ce qui fait le plus attendre, le pire d'abord
    const why = { noin: 'attendent leur entrée', full: 'ont leur sortie pleine', power: 'manquent de courant', stop: "sont à l'arrêt (panne, surchauffe ou structure incomplète)" };
    const fix = {
      noin: 'ajoute des machines en amont, ou apporte-leur plus de matière',
      full: 'vide leur sortie : un tapis, un bras, un extracteur, ou plus de machines en aval',
      power: 'ajoute des générateurs ou des batteries à leur réseau',
      stop: 'répare-les (pièce de rechange), refroidis-les, ou complète leur structure',
    };
    const jams = [];
    // (le courant, l'arrêt : un problème dès 10 % ; attendre : au-delà d'un quart du temps)
    for (const m of machines) for (const s of ['noin', 'full', 'power', 'stop']) {
      const hard = s === 'power' || s === 'stop';
      if (m[s] < (hard ? 0.1 : 0.25)) continue;
      const some = hard && m.count > 1 && m[s] < 0.9 ? ' (environ ' + Math.max(1, Math.round(m[s] * m.count)) + ' sur ' + m.count + ')' : '';
      jams.push({ score: m[s] * m.count * (hard ? 2 : 1), txt: m.name + ' (' + m.count + ') : ' + Math.round(m[s] * 100) + ' % du temps, elles ' + why[s] + some, fix: fix[s], lvl: m[s] > 0.6 || hard ? 'bad' : 'warn' });
    }
    jams.sort((a, b) => b.score - a.score);
    return { minutes: mins.length, span: Math.round(span * 60), items, series, live: !done, machines: machines.slice(0, 30), jams: jams.slice(0, 8) };
  },

  statsSave() {
    if (!this.fs) return null;
    const pack = (x) => [[...x.made].slice(0, KEYS_MAX), [...x.used].slice(0, KEYS_MAX), [...x.st].map(([n, o]) => [n, ...STATES.map((s) => Math.round(o[s])), Math.round(o.n)])];
    return { t: Math.round(this.fs.t), h: this.fs.hist.map(pack), c: pack(this.fs.cur) };
  },
  statsLoad(d) {
    this.statsClear();
    if (!d || typeof d !== 'object') return;
    const unpack = (a) => {
      const x = empty();
      if (!Array.isArray(a)) return x;
      const ok = (k) => (Number.isInteger(k) || (typeof k === 'string' && k.length < 60));
      for (const [k, n] of Array.isArray(a[0]) ? a[0] : []) if (ok(k) && Number.isFinite(n)) x.made.set(k, n);
      for (const [k, n] of Array.isArray(a[1]) ? a[1] : []) if (ok(k) && Number.isFinite(n)) x.used.set(k, n);
      for (const e of Array.isArray(a[2]) ? a[2] : []) {
        if (!Array.isArray(e) || typeof e[0] !== 'string' || e.length !== STATES.length + 2) continue;
        const o = { n: +e[STATES.length + 1] || 0 };
        STATES.forEach((s, i) => { o[s] = +e[i + 1] || 0; });
        x.st.set(e[0].slice(0, 60), o);
      }
      return x;
    };
    this.fs.hist = (Array.isArray(d.h) ? d.h : []).slice(-MINUTES).map(unpack);
    this.fs.cur = unpack(d.c);
    this.fs.t = Math.max(0, Math.min(59, +d.t || 0));
  },
};

export function installStats(Industry) { Object.assign(Industry.prototype, methods); }
