// Les ranks et les permissions.
//
// Une permission est un nom à points (hexa.tp, hexa.rank.give…). On donne des motifs : le nom exact,
// un groupe (hexa.rank.*), tout (*), ou une exception (-hexa.ban : retirée même si un motif plus large
// la donne). Pour décider : les permissions du joueur lui-même d'abord, puis ses ranks du plus
// prioritaire au moins prioritaire (chacun suivi de ceux dont il hérite) ; dans chaque source, le motif
// le plus précis l'emporte (à égalité, l'exception). La première source qui en parle décide.
// Sans motif qui en parle : la commande est permise si elle est pour tout le monde (niveau « all »),
// sinon il faut hexa.level.mod (modérateurs) ou hexa.level.admin (administrateurs).
//
// L'hôte (ou le joueur seul) a tous les droits. Les opérateurs (/op) ont le rank admin.
import { permMatch, permSpecificity, colorHex } from './core.js?v=1.2.0-mx5oyu98';

const now = () => Date.now();
const key = (n) => String(n || '').toLowerCase();
export const LEVELS = ['all', 'mod', 'admin'];

export class Perms {
  constructor() { this.clear(); }
  clear() {
    this.ranks = new Map();   // id -> { id, name, color, prefix, suffix, priority, perms: [{p, until}], inherits: [], hidden }
    this.players = new Map(); // pseudo (minuscules) -> { name, ranks: [{ id, until, by }], perms: [{ p, until }] }
    this.history = [];        // [{ t, by, who, what }]
    this.defaultRank = 'joueur';
    this.cache = new Map();
    this.seed();
  }
  // Les ranks de départ (un monde neuf, ou une ancienne sauvegarde)
  seed() {
    const add = (id, name, color, priority, perms, inherits = [], prefix = '') => {
      if (!this.ranks.has(id)) this.ranks.set(id, { id, name, color, prefix, suffix: '', priority, perms: perms.map((p) => ({ p, until: null })), inherits });
    };
    add('joueur', 'Joueur', 'gray', 0, []);
    add('vip', 'VIP', 'gold', 10, ['hexa.kit.*', 'hexa.enderchest'], ['joueur'], '[VIP] ');
    add('moderateur', 'Modérateur', 'aqua', 50, ['hexa.level.mod'], ['vip'], '[Modo] ');
    add('admin', 'Admin', 'red', 100, ['*'], ['moderateur'], '[Admin] ');
  }
  serialize() {
    const live = (l) => l.filter((e) => e.until === null || e.until > now());
    return {
      r: [...this.ranks.values()].map((r) => ({ ...r, perms: live(r.perms) })),
      p: [...this.players.values()].map((p) => ({ ...p, ranks: live(p.ranks), perms: live(p.perms) })).filter((p) => p.ranks.length || p.perms.length),
      h: this.history.slice(-300),
      d: this.defaultRank,
    };
  }
  load(d) {
    this.ranks = new Map();
    this.players = new Map();
    this.history = [];
    this.cache.clear();
    if (d && typeof d === 'object') {
      for (const r of Array.isArray(d.r) ? d.r : []) {
        if (!r || typeof r.id !== 'string') continue;
        this.ranks.set(key(r.id), {
          id: key(r.id), name: String(r.name || r.id).slice(0, 32), color: typeof r.color === 'string' ? r.color : 'white',
          prefix: String(r.prefix || '').slice(0, 32), suffix: String(r.suffix || '').slice(0, 32), priority: Number.isFinite(r.priority) ? r.priority : 0,
          perms: (Array.isArray(r.perms) ? r.perms : []).filter((e) => typeof e?.p === 'string').map((e) => ({ p: e.p, until: Number.isFinite(e.until) ? e.until : null })),
          inherits: (Array.isArray(r.inherits) ? r.inherits : []).filter((x) => typeof x === 'string').map(key),
        });
      }
      for (const p of Array.isArray(d.p) ? d.p : []) {
        if (!p || typeof p.name !== 'string') continue;
        this.players.set(key(p.name), {
          name: p.name.slice(0, 32),
          ranks: (Array.isArray(p.ranks) ? p.ranks : []).filter((e) => typeof e?.id === 'string').map((e) => ({ id: key(e.id), until: Number.isFinite(e.until) ? e.until : null, by: String(e.by || '') })),
          perms: (Array.isArray(p.perms) ? p.perms : []).filter((e) => typeof e?.p === 'string').map((e) => ({ p: e.p, until: Number.isFinite(e.until) ? e.until : null })),
        });
      }
      if (Array.isArray(d.h)) this.history = d.h.filter((e) => e && typeof e.what === 'string').slice(-300);
      if (typeof d.d === 'string') this.defaultRank = key(d.d);
    }
    // (les ranks de départ pour une sauvegarde sans ranks ; sinon seulement ceux qui doivent exister :
    // admin pour /op, joueur par défaut — un rank supprimé ne revient pas)
    if (!this.ranks.size) this.seed();
    else {
      if (!this.ranks.has('admin')) this.ranks.set('admin', { id: 'admin', name: 'Admin', color: 'red', prefix: '[Admin] ', suffix: '', priority: 100, perms: [{ p: '*', until: null }], inherits: [] });
      if (!this.ranks.has(this.defaultRank)) this.defaultRank = this.ranks.has('joueur') ? 'joueur' : [...this.ranks.values()].sort((a, b) => a.priority - b.priority)[0].id;
    }
  }
  changed() { this.cache.clear(); this.onChange?.(); }
  log(by, who, what) { this.history.push({ t: now(), by, who, what }); if (this.history.length > 300) this.history.shift(); }

  // ---------- Un joueur ----------
  entry(name, make = false) {
    let p = this.players.get(key(name));
    if (!p && make) this.players.set(key(name), (p = { name, ranks: [], perms: [] }));
    return p || null;
  }
  // Ses ranks en cours (le rank par défaut s'il n'en a pas), du plus prioritaire au moins prioritaire
  ranksOf(name) {
    const p = this.entry(name), t = now();
    const ids = (p?.ranks || []).filter((e) => (e.until === null || e.until > t) && this.ranks.has(e.id)).map((e) => e.id);
    if (!ids.includes(this.defaultRank) && this.ranks.has(this.defaultRank)) ids.push(this.defaultRank);
    return ids.map((id) => this.ranks.get(id)).sort((a, b) => b.priority - a.priority);
  }
  top(name) { return this.ranksOf(name)[0] || null; }
  // Un rank et tous ceux dont il hérite (sans boucle), dans l'ordre
  chain(id, seen = new Set()) {
    const r = this.ranks.get(id);
    if (!r || seen.has(id)) return [];
    seen.add(id);
    return [r, ...r.inherits.flatMap((x) => this.chain(x, seen))];
  }
  // Les sources de motifs, de la plus forte à la plus faible
  sources(name) {
    const t = now(), live = (l) => l.filter((e) => e.until === null || e.until > t).map((e) => e.p);
    const p = this.entry(name), out = [];
    if (p?.perms.length) out.push({ from: 'joueur', pats: live(p.perms) });
    const seen = new Set();
    for (const r of this.ranksOf(name)) for (const c of this.chain(r.id, seen)) out.push({ from: 'rank ' + c.id, pats: live(c.perms) });
    return out;
  }
  // Ce que disent les motifs sur perm : true, false, ou null (personne n'en parle) ; why : l'explication
  decide(name, perm) {
    const ck = key(name) + '|' + perm;
    if (this.cache.has(ck)) return this.cache.get(ck);
    let res = { ok: null, why: 'aucun motif' };
    for (const s of this.sources(name)) {
      let best = null;
      for (const raw of s.pats) {
        const neg = raw[0] === '-', pat = neg ? raw.slice(1) : raw;
        if (!permMatch(pat, perm)) continue;
        const sp = permSpecificity(pat);
        if (!best || sp > best.sp || (sp === best.sp && neg)) best = { sp, neg, raw };
      }
      if (best) { res = { ok: !best.neg, why: `${best.raw} (${s.from})` }; break; }
    }
    this.cache.set(ck, res);
    return res;
  }
  // La permission, avec le niveau de la commande pour défaut
  allowed(name, perm, level = 'admin') {
    const d = this.decide(name, perm);
    if (d.ok !== null) return d.ok;
    if (level === 'all') return true;
    if (level === 'mod') return this.decide(name, 'hexa.level.mod').ok === true || this.decide(name, 'hexa.level.admin').ok === true;
    return this.decide(name, 'hexa.level.admin').ok === true;
  }

  // ---------- Changements ----------
  give(name, id, secs, by) {
    const p = this.entry(name, true), until = Number.isFinite(secs) ? now() + secs * 1000 : null;
    p.ranks = p.ranks.filter((e) => e.id !== id);
    p.ranks.push({ id, until, by });
    this.log(by, name, `rank ${id} donné${until ? ' pour ' + Math.round(secs) + ' s' : ''}`);
    this.changed();
  }
  take(name, id, by) {
    const p = this.entry(name);
    if (!p || !p.ranks.some((e) => e.id === id)) return false;
    p.ranks = p.ranks.filter((e) => e.id !== id);
    this.log(by, name, `rank ${id} retiré`);
    this.changed();
    return true;
  }
  setPerm(list, perm, secs) {
    const i = list.findIndex((e) => e.p === perm), until = Number.isFinite(secs) ? now() + secs * 1000 : null;
    if (i >= 0) list[i].until = until; else list.push({ p: perm, until });
  }
  // Les ranks/permissions temporaires qui viennent d'expirer (rend vrai si quelque chose a changé)
  expire() {
    const t = now();
    let n = 0;
    const cut = (l, who, what) => { for (let i = l.length - 1; i >= 0; i--) if (l[i].until !== null && l[i].until <= t) { this.log('(expiré)', who, what(l[i])); l.splice(i, 1); n++; } };
    for (const p of this.players.values()) { cut(p.ranks, p.name, (e) => `rank ${e.id} expiré`); cut(p.perms, p.name, (e) => `permission ${e.p} expirée`); }
    for (const r of this.ranks.values()) cut(r.perms, 'rank ' + r.id, (e) => `permission ${e.p} expirée`);
    if (n) this.changed();
    return n > 0;
  }
  // Ce qui s'affiche dans le chat : préfixe, couleur, suffixe (celui du rank le plus prioritaire)
  display(name) {
    const r = this.top(name);
    return r ? { pre: r.prefix || '', suf: r.suffix || '', col: colorHex(r.color), rank: r.name } : { pre: '', suf: '', col: null, rank: '' };
  }
}
