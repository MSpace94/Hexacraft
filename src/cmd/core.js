// Le cœur du système de commandes : lecture de la ligne, arbre des syntaxes, types d'arguments,
// validation, permissions, exécution (avec ses limites) et autocomplétion.
//
// Une commande se déclare sans toucher à ce fichier (voir registry.add et les modules de builtin/) :
//
//   sys.add({
//     name: 'tag', aliases: [], perm: 'hexa.tag', level: 'mod', desc: 'Les étiquettes',
//     syntax: [
//       ['<cibles:entities> add <tag:name>', (ctx, a) => …],   // sous-permission : hexa.tag.add
//       ['<cibles:entities> list', (ctx, a) => …],
//     ],
//   });
//
// Dans une syntaxe : un mot = un mot-clé ; <nom:type> = un argument obligatoire ; [nom:type] = un
// argument facultatif (seulement à la fin) ; un type terminé par « ... » prend tout le reste de la ligne.
// La sous-permission d'une variante est « perm.<premier mot-clé> » (ou { perm: '…' } en 3e élément).

export class CmdError extends Error {
  constructor(msg, extra = null) { super(msg); if (extra) Object.assign(this, extra); }
}
export const fail = (m, extra) => { throw new CmdError(m, extra); };

export const MAX_DEPTH = 16;        // commandes imbriquées (execute run, alias, commandes perso...)
export const MAX_BUDGET = 4000;     // commandes lancées en tout par une seule commande tapée
export const MAX_FORK = 1000;       // contextes à la fois dans un /execute (as @e…)

// ---------- Lecture ----------
// Un mot : jusqu'à l'espace, mais un [..] ou {..} va jusqu'à sa fermante (sélecteurs, données) ; une
// chaîne "entre guillemets" ou 'entre apostrophes' (\" à l'intérieur)
export class Reader {
  constructor(s, i = 0) { this.s = s; this.i = i; }
  ws() { while (this.s[this.i] === ' ') this.i++; }
  get more() { this.ws(); return this.i < this.s.length; }
  peek() { this.ws(); return this.s[this.i]; }
  rest() { this.ws(); const r = this.s.slice(this.i); this.i = this.s.length; return r; }
  quoted() {
    const q = this.s[this.i];
    let out = '';
    this.i++;
    while (this.i < this.s.length && this.s[this.i] !== q) {
      if (this.s[this.i] === '\\' && this.i + 1 < this.s.length) this.i++;
      out += this.s[this.i++];
    }
    if (this.i >= this.s.length) fail('Guillemet non fermé');
    this.i++;
    return out;
  }
  // (raw : le texte tel quel, guillemets compris)
  word(raw = false) {
    this.ws();
    const a = this.i, c = this.s[this.i];
    if (!raw && (c === '"' || c === '\'')) return this.quoted();
    let depth = 0, q = null;
    for (; this.i < this.s.length; this.i++) {
      const ch = this.s[this.i];
      if (q) { if (ch === '\\') this.i++; else if (ch === q) q = null; continue; }
      if (depth && (ch === '"' || ch === '\'')) q = ch;
      else if (ch === '[' || ch === '{') depth++;
      else if ((ch === ']' || ch === '}') && depth) depth--;
      else if (ch === ' ' && !depth) break;
    }
    return this.s.slice(a, this.i);
  }
  need(what) { if (!this.more) fail(`Il manque ${what}`); return this.word(); }
  end() { if (this.more) fail(`Texte en trop à la fin : « ${this.s.slice(this.i)} »`); }
}
// Les mots d'une ligne (pour l'autocomplétion : le dernier peut être entamé)
export function tokens(s) {
  const r = new Reader(s), out = [];
  for (;;) {
    r.ws();
    if (r.i >= s.length) break;
    const a = r.i;
    try { r.word(true); } catch { r.i = s.length; }
    out.push({ a, b: r.i, t: s.slice(a, r.i) });
  }
  if (!s.length || s.endsWith(' ')) out.push({ a: s.length, b: s.length, t: '' });
  return out;
}
const unquote = (t) => (/^(".*"|'.*')$/.test(t) ? t.slice(1, -1).replace(/\\(.)/g, '$1') : t);

// ---------- Durées : 30s, 5m, 2h, 1j (ou 1d), 1sem, perm ----------
export function parseDuration(w) {
  const t = String(w).toLowerCase();
  if (/^(perm|permanent|toujours|infini)$/.test(t)) return Infinity;
  let total = 0, any = false;
  const re = /(\d+(?:[.,]\d+)?)\s*(ms|s|sec|m|min|h|j|d|sem|w|mo)?/gy;
  let m;
  while (re.lastIndex < t.length && (m = re.exec(t))) {
    any = true;
    const n = parseFloat(m[1].replace(',', '.')), u = m[2] || 's';
    total += n * ({ ms: 0.001, s: 1, sec: 1, m: 60, min: 60, h: 3600, j: 86400, d: 86400, sem: 604800, w: 604800, mo: 2592000 })[u];
  }
  if (!any || re.lastIndex !== t.length || !Number.isFinite(total) || total <= 0) return null;
  return total;
}
export function fmtDuration(s) {
  if (!Number.isFinite(s)) return 'définitivement';
  s = Math.max(0, Math.round(s));
  const d = Math.floor(s / 86400), h = Math.floor((s % 86400) / 3600), m = Math.floor((s % 3600) / 60), r = s % 60;
  return [d && d + ' j', h && h + ' h', m && m + ' min', (r || !(d || h || m)) && r + ' s'].filter(Boolean).slice(0, 2).join(' ');
}

// ---------- Les types d'arguments ----------
// Chacun : parse(r, ctx, sys) → la valeur (ou CmdError) ; suggest(ctx, sys, partiel) → des mots ; label
const lower = (s) => String(s).toLowerCase();
export const TYPES = {
  word: { label: 'mot', parse: (r) => { const w = r.word(); if (!w) fail('Il manque un mot'); return w; } },
  name: {
    label: 'nom',
    parse: (r) => { const w = r.word(); if (!/^[0-9A-Za-zÀ-ÿ_.+-]{1,40}$/.test(w)) fail(`Nom invalide : « ${w} » (lettres, chiffres, _ . + -, 40 au plus)`); return w; },
  },
  string: { label: 'texte', parse: (r) => { if (!r.more) fail('Il manque un texte'); return r.word(); } },
  text: { label: 'texte…', greedy: true, parse: (r) => { const t = r.rest(); if (!t) fail('Il manque un texte'); return t; } },
  int: { label: 'entier', parse: (r, ctx, sys, o) => {
    const w = r.need('un nombre entier');
    if (!/^[+-]?\d+$/.test(w)) fail(`Nombre entier attendu : « ${w} »`);
    const n = Number(w);
    if (o?.min !== undefined && n < o.min) fail(`Au moins ${o.min} (reçu : ${n})`);
    if (o?.max !== undefined && n > o.max) fail(`Au plus ${o.max} (reçu : ${n})`);
    return n;
  } },
  number: { label: 'nombre', parse: (r, ctx, sys, o) => {
    const w = r.need('un nombre'), n = Number(w.replace(',', '.'));
    if (!Number.isFinite(n)) fail(`Nombre attendu : « ${w} »`);
    if (o?.min !== undefined && n < o.min) fail(`Au moins ${o.min} (reçu : ${n})`);
    if (o?.max !== undefined && n > o.max) fail(`Au plus ${o.max} (reçu : ${n})`);
    return n;
  } },
  bool: {
    label: 'true|false',
    parse: (r) => { const w = lower(r.need('true ou false')); if (/^(true|oui|on|1|vrai)$/.test(w)) return true; if (/^(false|non|off|0|faux)$/.test(w)) return false; fail(`true ou false attendu : « ${w} »`); },
    suggest: () => ['true', 'false'],
  },
  duration: {
    label: 'durée',
    parse: (r) => { const w = r.need('une durée (30s, 5m, 2h, 1j, perm)'), d = parseDuration(w); if (d === null) fail(`Durée invalide : « ${w} » (ex. 30s, 5m, 2h, 1j, perm)`); return d; },
    suggest: () => ['30s', '5m', '1h', '1j', '7j', 'perm'],
  },
  pos: { label: 'x y z', parse: (r, ctx, sys) => sys.parsePos(r, ctx), suggest: () => ['~ ~ ~', '^ ^ ^'], words: 3 },
  pos2: { label: 'x z', parse: (r, ctx, sys) => sys.parsePos2(r, ctx), suggest: () => ['~ ~'], words: 2 },
  // (en degrés, comme Minecraft : lacet 0 = vers le sud (+z), tangage positif = vers le bas)
  rot: { label: 'lacet tangage', parse: (r, ctx) => {
    const a = [r.need('le lacet'), r.need('le tangage')].map((w, i) => {
      const base = i ? ctx.rot.pitch : ctx.rot.yaw, rel = w[0] === '~', n = Number(rel ? w.slice(1) || 0 : w);
      if (!Number.isFinite(n)) fail(`Angle invalide : « ${w} »`);
      const rad = (n * Math.PI) / 180;
      return rel ? base - rad : i ? -rad : Math.PI - rad;
    });
    return { yaw: a[0], pitch: Math.max(-Math.PI / 2, Math.min(Math.PI / 2, a[1])) };
  }, suggest: () => ['~ ~'], words: 2 },
  entities: { label: 'cibles', parse: (r, ctx, sys) => sys.sel.parse(r, ctx, { players: false }), suggest: (ctx, sys) => sys.sel.suggest(ctx) },
  entity: { label: 'cible', parse: (r, ctx, sys) => sys.sel.parse(r, ctx, { one: true }), suggest: (ctx, sys) => sys.sel.suggest(ctx) },
  players: { label: 'joueurs', parse: (r, ctx, sys) => sys.sel.parse(r, ctx, { players: true }), suggest: (ctx, sys) => sys.sel.suggest(ctx, true) },
  player: { label: 'joueur', parse: (r, ctx, sys) => sys.sel.parse(r, ctx, { players: true, one: true }), suggest: (ctx, sys) => sys.sel.suggest(ctx, true) },
  // (un pseudo, même d'un joueur absent : bannir, donner un rank…)
  pseudo: {
    label: 'pseudo',
    parse: (r, ctx, sys) => {
      const w = r.need('un pseudo');
      if (w[0] === '@') { const l = sys.sel.select(w, ctx).filter((e) => e.player); if (l.length !== 1) fail(`${w} doit désigner exactement un joueur (trouvés : ${l.length})`); return l[0].name; }
      if (!/^[0-9A-Za-zÀ-ÿ_.\- ]{1,32}$/.test(w)) fail(`Pseudo invalide : « ${w} »`);
      return sys.knownName(w);
    },
    suggest: (ctx, sys) => sys.knownNames(),
  },
  holders: { label: 'cibles|*', parse: (r, ctx, sys) => sys.sel.holders(r, ctx), suggest: (ctx, sys) => ['*', ...sys.sel.suggest(ctx)] },
  item: { label: 'objet', parse: (r, ctx, sys) => { const w = r.need('un objet'), id = sys.g.itemId(w); if (id === null) fail(`Objet inconnu : « ${w} »`); return { id, name: w }; }, suggest: (ctx, sys, p) => sys.g.itemNames(p) },
  block: { label: 'bloc', parse: (r, ctx, sys) => { const w = r.need('un bloc'), id = sys.g.blockId(w); if (id === null) fail(`Bloc inconnu : « ${w} »`); return { id, name: w }; }, suggest: (ctx, sys, p) => sys.g.blockNames(p) },
  objective: { label: 'objectif', parse: (r, ctx, sys) => { const w = r.need('un objectif'); if (!sys.g.scoreboard().objectives.has(w)) fail(`Objectif inconnu : ${w}`); return w; }, suggest: (ctx, sys) => [...sys.g.scoreboard().objectives.keys()] },
  rank: { label: 'rank', parse: (r, ctx, sys) => { const w = lower(r.need('un rank')); if (!sys.perms.ranks.has(w)) fail(`Rank inconnu : ${w} (/rank list)`); return w; }, suggest: (ctx, sys) => [...sys.perms.ranks.keys()] },
  perm: {
    label: 'permission',
    parse: (r) => { const w = lower(r.need('une permission')); if (!/^-?(\*|[a-z0-9_-]+(\.[a-z0-9_*-]+)*)$/.test(w)) fail(`Permission invalide : ${w} (ex. hexa.tp, hexa.rank.*, -hexa.ban)`); return w; },
    suggest: (ctx, sys) => sys.knownPerms(),
  },
  team: { label: 'équipe', parse: (r, ctx, sys) => { const w = r.need('une équipe'); if (!sys.data.teams.has(w)) fail(`Équipe inconnue : ${w}`); return w; }, suggest: (ctx, sys) => [...sys.data.teams.keys()] },
  color: {
    label: 'couleur',
    parse: (r) => { const w = lower(r.need('une couleur')); if (!COLORS[w] && !/^#[0-9a-f]{6}$/.test(w) && w !== 'reset') fail(`Couleur inconnue : ${w}`); return w; },
    suggest: () => [...Object.keys(COLORS), 'reset'],
  },
  // le reste de la ligne : une commande (execute run, schedule, alias…)
  command: { label: 'commande…', greedy: true, parse: (r) => { const t = r.rest().replace(/^\//, ''); if (!t) fail('Il manque la commande'); return t; }, command: true },
  realm: { label: 'astre', parse: (r, ctx, sys) => { const w = r.need('un astre'), k = sys.g.realmOf(w); if (k === null) fail(`Astre inconnu : ${w}`); return k; }, suggest: (ctx, sys) => sys.g.realmNames() },
};
export const COLORS = {
  black: '#000000', dark_blue: '#0000aa', dark_green: '#00aa00', dark_aqua: '#00aaaa', dark_red: '#aa0000', dark_purple: '#aa00aa', gold: '#ffaa00', gray: '#aaaaaa',
  dark_gray: '#555555', blue: '#5555ff', green: '#55ff55', aqua: '#55ffff', red: '#ff5555', light_purple: '#ff55ff', yellow: '#ffff55', white: '#ffffff',
};
export const colorHex = (c) => (!c || c === 'reset' ? null : COLORS[c] || (/^#[0-9a-f]{6}$/i.test(c) ? c : null));
// Un type « enum » : un des mots donnés
export const oneOf = (words, label = null) => ({
  label: label || words.join('|'),
  parse: (r) => { const w = lower(r.need(words.join(', '))); if (!words.includes(w)) fail(`« ${w} » inconnu : ${words.join(', ')}`); return w; },
  suggest: () => words,
});

// ---------- Une syntaxe, lue une fois pour toutes ----------
function compile(spec, types) {
  const parts = spec.trim() ? spec.trim().split(/\s+/) : [];
  return parts.map((p, i) => {
    const m = /^([<[])([A-Za-zÀ-ÿ_0-9]+):([A-Za-z0-9_]+)(\.\.\.)?([>\]])$/.exec(p);
    if (!m) {
      if (/^[<[]/.test(p)) throw new Error(`Syntaxe mal écrite : ${spec} (${p})`);
      return { lit: p.toLowerCase(), alts: p.toLowerCase().split('|') };
    }
    const type = types[m[3]];
    if (!type) throw new Error(`Type d'argument inconnu : ${m[3]} (dans ${spec})`);
    if (m[1] === '[' && parts.slice(i + 1).some((x) => !x.startsWith('['))) throw new Error(`Argument facultatif avant un obligatoire : ${spec}`);
    return { arg: m[2], type, tname: m[3], opt: m[1] === '[', greedy: !!m[4] || !!type.greedy };
  });
}
// Le texte d'une syntaxe, pour l'aide : add <tag:nom> → add <tag>
export const usageOf = (cmd, v) => `/${cmd.name}${v.nodes.length ? ' ' : ''}${v.nodes.map((n) => (n.lit ? n.lit : `${n.opt ? '[' : '<'}${n.arg}${n.opt ? ']' : '>'}`)).join(' ')}`;

// ---------- Le registre ----------
export class Registry {
  constructor(types) {
    this.types = types;
    this.cmds = new Map();   // nom -> commande
    this.byAlias = new Map(); // nom ou alias -> commande
  }
  add(def) {
    if (!def?.name || !Array.isArray(def.syntax)) throw new Error('Commande mal déclarée : il faut name et syntax');
    const name = def.name.toLowerCase();
    for (const n of [name, ...(def.aliases || []).map(lower)]) {
      const o = this.byAlias.get(n);
      if (o && o.name !== name) throw new Error(`Conflit de commandes : /${n} est déjà pris par /${o.name}`);
    }
    const cmd = {
      level: 'all', perm: 'hexa.' + name, desc: '', where: 'host', ...def, name, aliases: (def.aliases || []).map(lower),
      variants: def.syntax.map((s, i) => {
        const [spec, run, o = {}] = s;
        const nodes = compile(spec, this.types), first = nodes.find((n) => n.lit);
        return { spec, run, nodes, i, ...o, perm: o.perm === null ? null : o.perm ? (o.perm.includes('.') ? o.perm : `${def.perm || 'hexa.' + name}.${o.perm}`) : first ? `${def.perm || 'hexa.' + name}.${first.alts[0]}` : null };
      }),
    };
    this.cmds.set(name, cmd);
    for (const n of [name, ...cmd.aliases]) this.byAlias.set(n, cmd);
    return cmd;
  }
  remove(name) {
    const c = this.cmds.get(lower(name));
    if (!c) return false;
    this.cmds.delete(c.name);
    for (const n of [c.name, ...c.aliases]) this.byAlias.delete(n);
    return true;
  }
  get(name) { return this.byAlias.get(lower(name)) || null; }
  list() { return [...this.cmds.values()].sort((a, b) => (a.name < b.name ? -1 : 1)); }
}

// ---------- Faire correspondre une ligne à une variante ----------
// Rend { v, args } pour la première variante qui va jusqu'au bout ; sinon l'erreur de celle qui est
// allée le plus loin (avec son usage)
export function match(cmd, text, start, ctx, sys) {
  let best = null;
  for (const v of cmd.variants) {
    const r = new Reader(text, start), args = {};
    let k = 0, err = null;
    try {
      for (const n of v.nodes) {
        if (!r.more) {
          if (n.opt) break;
          fail(n.lit ? `Il manque « ${n.alts.join(' | ')} »` : `Il manque <${n.arg}> (${n.type.label})`);
        }
        if (n.lit) {
          const at = r.i, w = lower(r.word());
          if (!n.alts.includes(w)) { r.i = at; fail(`« ${w} » inattendu : ${n.alts.join(' | ')} attendu`); }
          args['_' + k] = w;
        } else args[n.arg] = n.type.parse(r, ctx, sys, n.type.opts);
        k++;
      }
      if (r.more) fail(`Texte en trop : « ${r.s.slice(r.i)} »`);
      return { v, args };
    } catch (e) {
      if (!(e instanceof CmdError)) throw e;
      err = e;
    }
    // (la plus avancée : celle dont plus de mots-clés correspondent, puis le plus d'arguments lus)
    const score = k * 2 + (v.nodes[k]?.lit ? 0 : 1);
    if (!best || score > best.score) best = { score, err, v };
  }
  const tip = best ? usageOf(cmd, best.v) : `/${cmd.name}`;
  fail(best?.err?.message || 'Syntaxe invalide', { usage: tip, cmd: cmd.name });
}

// ---------- Les permissions d'un motif ----------
// (motifs : hexa.tp, hexa.rank.*, *, -hexa.ban : une exception)
export function permMatch(pattern, perm) {
  if (pattern === '*' || pattern === perm) return true;
  if (pattern.endsWith('.*')) return perm === pattern.slice(0, -2) || perm.startsWith(pattern.slice(0, -1));
  return false;
}
export const permSpecificity = (pattern) => (pattern === '*' ? 0 : pattern.split('.').length * 2 - (pattern.endsWith('.*') ? 1 : 0));
