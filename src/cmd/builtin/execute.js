// /execute : comme dans Minecraft, une chaîne de clauses qui changent le contexte (qui exécute, où, vers
// où l'on regarde, sur quel astre), le filtrent (if / unless), et lancent une commande à la fin (run).
// Chaque clause s'applique à tous les contextes en cours : « as @a » en fait un par joueur.
//
//   execute as <cibles> | at <cibles> | positioned <x y z> | positioned as <cibles> | align <axes>
//           | facing <x y z> | facing entity <cibles> <eyes|feet> | rotated <lacet tangage> | rotated as <cibles>
//           | anchored <eyes|feet> | in <astre>
//           | if|unless entity <cibles> | score <cible> <objectif> matches <intervalle>
//                     | score <cible> <objectif> <|<=|=|>=|> <source> <objectif> | block <x y z> <bloc>
//                     | tag <cible> <étiquette> | variable <nom> matches <intervalle> | variable <nom> exists
//                     | rank <joueur> <rank> | permission <joueur> <permission> | astre <astre>
//                     | online <pseudo> | event <nom>
//           | store result|success score <cibles> <objectif> | store result|success variable <nom>
//           | run <commande>
import { Reader, TYPES, fail, CmdError, MAX_FORK, tokens, oneOf } from '../core.js?v=1.2.0-mx5oyu98';
import { range } from '../select.js?v=1.2.0-mx5oyu98';

const AXES = oneOf(['x', 'y', 'z', 'xy', 'xz', 'yz', 'xyz'], 'axes');
const ANCHOR = oneOf(['eyes', 'feet']);
const COMPARE = oneOf(['<', '<=', '=', '>=', '>']);
const RANGE = { label: 'intervalle', parse: (r) => range(r.need('un intervalle'), 'matches'), suggest: () => ['1', '1..', '..0', '0..10'] };
// (ce que contient chaque clause : des mots-clés, ou des arguments à lire par contexte)
const CLAUSES = {
  as: [['cibles', 'entities']],
  at: [['cibles', 'entities']],
  positioned: { as: [['cibles', 'entities']], _: [['pos', 'pos']] },
  align: [['axes', AXES]],
  facing: { entity: [['cibles', 'entities'], ['ancre', ANCHOR]], _: [['pos', 'pos']] },
  rotated: { as: [['cibles', 'entities']], _: [['rot', 'rot']] },
  anchored: [['ancre', ANCHOR]],
  in: [['astre', 'realm']],
  if: 'cond', unless: 'cond',
  store: { result: 'store', success: 'store' },
  run: 'run',
};
const CONDS = {
  entity: [['cibles', 'entitiesAny']],
  score: [['cible', 'holder'], ['objectif', 'objective']],
  block: [['pos', 'pos'], ['bloc', 'block']],
  tag: [['cible', 'entitiesAny'], ['étiquette', 'word']],
  variable: [['nom', 'word']],
  rank: [['joueur', 'pseudo'], ['rank', 'rank']],
  permission: [['joueur', 'pseudo'], ['permission', 'perm']],
  astre: [['astre', 'realm']],
  online: [['joueur', 'pseudo']],
  event: [['nom', 'word']],
};
const STORE = { score: [['cibles', 'holders'], ['objectif', 'objective']], variable: [['nom', 'name']] };
const typeOf = (t) => (typeof t === 'string' ? (t === 'entitiesAny' ? TYPES.entities : t === 'holder' ? TYPES.holders : TYPES[t]) : t);
const wordsOf = (t) => (t === 'pos' ? 3 : t === 'rot' ? 2 : 1);

// La chaîne, lue sans rien résoudre (les arguments sont lus pour chaque contexte, voir evaluate).
// stop : la position du mot entamé (autocomplétion) : on s'y arrête en disant ce qu'on attend
class Want { constructor(words, type, label, at = 0) { this.words = words; this.type = type; this.label = label; this.at = at; } }
function readChain(line, start, stop = Infinity) {
  const r = new Reader(line, start), ops = [];
  const at = () => { r.ws(); return r.i; };
  const lit = (choices, label) => {
    if (at() >= stop) throw new Want(choices, null, label);
    const w = r.word().toLowerCase();
    if (!choices.includes(w)) fail(`« ${w} » inattendu : ${choices.join(' | ')}`);
    return w;
  };
  const args = (spec) => {
    const out = [];
    for (const [name, t] of spec) {
      const n = wordsOf(t), parts = [];
      for (let i = 0; i < n; i++) {
        if (at() >= stop) throw new Want(null, t, name);
        if (!r.more) fail(`Il manque <${name}>`);
        parts.push(r.word(true));
      }
      out.push({ name, t, raw: parts.join(' ') });
    }
    return out;
  };
  for (;;) {
    if (!r.more && at() < stop) break;
    const k = lit(Object.keys(CLAUSES), 'clause');
    const c = CLAUSES[k];
    if (k === 'run') {
      r.ws();
      if (r.i >= stop || r.i >= line.length) { if (r.i >= stop) throw new Want(null, 'command', 'commande', r.i); fail('Il manque la commande après run'); }
      ops.push({ k, cmd: line.slice(r.i), at: r.i });
      return ops;
    }
    if (c === 'cond') {
      const ck = lit(Object.keys(CONDS), 'condition');
      let a = args(CONDS[ck]);
      // (score : « matches <intervalle> » ou « <op> <source> <objectif> » ; variable : « matches … » ou « exists »)
      if (ck === 'score') {
        const t = lit(['matches', '<', '<=', '=', '>=', '>'], 'test');
        a.push(...(t === 'matches' ? args([['intervalle', RANGE]]) : args([['source', 'holder'], ['objectif2', 'objective']])));
        a.push({ name: 'op', raw: t });
      } else if (ck === 'variable') {
        const t = lit(['matches', 'exists', '='], 'test');
        if (t !== 'exists') a.push(...args([[t === '=' ? 'valeur' : 'intervalle', t === '=' ? 'string' : RANGE]]));
        a.push({ name: 'op', raw: t });
      }
      ops.push({ k, cond: ck, a });
    } else if (k === 'store') {
      const what = lit(['result', 'success'], 'result|success'), where = lit(Object.keys(STORE), 'score|variable');
      ops.push({ k, what, where, a: args(STORE[where]) });
    } else if (Array.isArray(c)) ops.push({ k, a: args(c) });
    else {
      // positioned / facing / rotated : un mot-clé (as, entity), ou directement les arguments
      r.ws();
      if (r.i >= stop) throw new Want(Object.keys(c).filter((x) => x !== '_'), c._?.[0]?.[1], c._?.[0]?.[0]);
      const save = r.i, w = r.word().toLowerCase();
      if (c[w]) ops.push({ k, sub: w, a: args(c[w]) });
      else { r.i = save; ops.push({ k, sub: '_', a: args(c._) }); }
    }
  }
  return ops;
}
// Un argument lu dans un contexte
const val = (sys, ctx, a, t = a.t) => {
  const ty = typeOf(t);
  if (t === 'entitiesAny') { const l = sys.sel.select(a.raw, ctx); return l; }
  if (t === 'holder') { const r = new Reader(a.raw), h = sys.sel.holders(r, ctx); if (h === '*') fail('* n\'est pas accepté ici'); return h; }
  const r = new Reader(a.raw), v = ty.parse(r, ctx, sys, ty.opts);
  r.end();
  return v;
};
function test(sys, ctx, op) {
  const A = op.a, g = sys.g;
  switch (op.cond) {
    case 'entity': return val(sys, ctx, A[0]).length;
    case 'score': {
      const hs = val(sys, ctx, A[0]), o = val(sys, ctx, A[1]), sb = g.scoreboard(), opn = A[A.length - 1].raw;
      let n = 0;
      for (const h of hs) {
        const e = sb.entry(h, o, false);
        if (!e) continue;
        if (opn === 'matches') { const [lo, hi] = A[2].raw ? range(A[2].raw, 'matches') : [0, 0]; if (e.v >= lo && e.v <= hi) n++; continue; }
        const src = val(sys, ctx, A[2]), o2 = val(sys, ctx, A[3]);
        if (src.length !== 1) fail('La source de la comparaison doit être une seule entité');
        const b = sb.entry(src[0], o2, false);
        if (!b) continue;
        if ({ '<': e.v < b.v, '<=': e.v <= b.v, '=': e.v === b.v, '>=': e.v >= b.v, '>': e.v > b.v }[opn]) n++;
      }
      return n;
    }
    case 'block': { const p = val(sys, ctx, A[0]), b = val(sys, ctx, A[1]); return g.blockAt(p, ctx.realm, b.id) ? 1 : 0; }
    case 'tag': { const l = val(sys, ctx, A[0]), t = A[1].raw; return l.filter((e) => g.tagsOf(e.holder).has(t)).length; }
    case 'variable': {
      const name = A[0].raw, opn = A[A.length - 1].raw, v = sys.data.vars.get(name);
      if (opn === 'exists') return v !== undefined ? 1 : 0;
      if (opn === '=') return String(v) === new Reader(A[1].raw).word() ? 1 : 0;
      const [lo, hi] = range(A[1].raw, 'matches');
      return typeof v === 'number' && v >= lo && v <= hi ? 1 : 0;
    }
    case 'rank': { const n = val(sys, ctx, A[0]), rk = val(sys, ctx, A[1]); return sys.perms.ranksOf(n).some((r) => r.id === rk) ? 1 : 0; }
    case 'permission': { const n = val(sys, ctx, A[0]), p = val(sys, ctx, A[1]); return g.isOwnerName(n) || sys.perms.allowed(n, p, 'admin') ? 1 : 0; }
    case 'astre': return ctx.realm === val(sys, ctx, A[0]) ? 1 : 0;
    case 'online': return g.isOnline(val(sys, ctx, A[0])) ? 1 : 0;
    case 'event': return sys.data.events.get(A[0].raw)?.active ? 1 : 0;
  }
  return 0;
}
// Les clauses, une à une, sur tous les contextes
function evaluate(sys, ctx0, ops) {
  let list = [ctx0];
  const stores = [];
  for (const op of ops) {
    if (op.k === 'run') {
      let n = 0, ok = 0;
      for (const c of list) {
        const res = sys.exec(op.cmd.replace(/^\/+/, ''), { ...c, depth: c.depth + 1 }, { noRate: true });
        n += res.n; if (res.ok) ok++;
        for (const s of stores) store(sys, c, s, s.what === 'result' ? res.n : res.ok ? 1 : 0);
        if (c.budget.n > 4000) break;
      }
      return { n, ok, count: list.length };
    }
    const next = [];
    for (const c of list) {
      const A = op.a;
      switch (op.k) {
        case 'as': for (const e of val(sys, c, A[0])) next.push(sys.sub(c, { as: e })); break;
        case 'at': for (const e of val(sys, c, A[0])) next.push(sys.sub(c, { pos: e.pos, rot: { yaw: e.yaw, pitch: e.pitch }, realm: e.realm })); break;
        case 'positioned':
          if (op.sub === 'as') for (const e of val(sys, c, A[0])) next.push(sys.sub(c, { pos: e.pos, realm: e.realm }));
          else { const p = val(sys, c, A[0]); next.push(sys.sub(c, { pos: p })); }
          break;
        case 'align': { const ax = A[0].raw, p = { ...c.pos }; for (const a of ax) p[a] = Math.floor(p[a]); next.push(sys.sub(c, { pos: p })); break; }
        case 'facing': {
          const look = (t) => { const dx = t.x - c.pos.x, dy = t.y - (c.pos.y + (c.anchor === 'eyes' ? 1.62 : 0)), dz = t.z - c.pos.z, h = Math.hypot(dx, dz); return { yaw: Math.atan2(-dx, -dz), pitch: Math.atan2(dy, h) }; };
          if (op.sub === 'entity') for (const e of val(sys, c, A[0])) { const eye = new Reader(A[1].raw).word() === 'eyes' ? 1.62 : 0; next.push(sys.sub(c, { rot: look({ x: e.pos.x, y: e.pos.y + eye, z: e.pos.z }) })); }
          else next.push(sys.sub(c, { rot: look(val(sys, c, A[0])) }));
          break;
        }
        case 'rotated':
          if (op.sub === 'as') for (const e of val(sys, c, A[0])) next.push(sys.sub(c, { rot: { yaw: e.yaw, pitch: e.pitch } }));
          else next.push(sys.sub(c, { rot: val(sys, c, A[0]) }));
          break;
        case 'anchored': next.push({ ...c, anchor: A[0].raw }); break;
        case 'in': { const k = val(sys, c, A[0]); next.push(sys.sub(c, { realm: k })); break; }
        case 'if': case 'unless': { const n = test(sys, c, op); if ((n > 0) === (op.k === 'if')) next.push(c); break; }
        case 'store': stores.push(op); next.push(c); break;
      }
      if (next.length > MAX_FORK) fail(`Trop de contextes à la fois (${MAX_FORK} au plus) : réduis les sélecteurs (limit=…)`);
    }
    list = next;
  }
  // (sans run : la chaîne est un test, comme dans Minecraft)
  for (const c of list) for (const s of stores) store(sys, c, s, list.length);
  return { test: true, count: list.length };
}
function store(sys, ctx, s, n) {
  if (s.where === 'variable') { sys.data.vars.set(s.a[0].raw, n); return; }
  const hs = val(sys, ctx, s.a[0], 'holder'), o = val(sys, ctx, s.a[1]), sb = sys.g.scoreboard();
  for (const h of hs) sb.entry(h, o).v = n | 0;
}

export function install(sys) {
  sys.add({
    name: 'execute', level: 'mod', perm: 'hexa.execute', desc: 'Lancer des commandes avec conditions, pour d\'autres entités, ailleurs',
    help: [
      'Clauses : as, at, positioned, align, facing, rotated, anchored, in, if, unless, store, run — combinables.',
      'Ex. : /execute as @a[tag=equipe_rouge] at @s run tp ~ ~5 ~',
      'Ex. : /execute if score @p points matches 10.. run say Bravo !',
      'Ex. : /execute unless entity @e[type=zombie,distance=..20] run say Rien à craindre',
    ],
    syntax: [[`<chaine:command>`, (ctx, a) => {
      const line = 'execute ' + a.chaine, ops = readChain(line, 8);
      if (!ops.length) fail('Il manque une clause (as, at, if, run…)');
      const res = evaluate(sys, ctx, ops);
      if (res.test) { ctx.out(res.count ? `Test réussi (${res.count})` : 'Test échoué', res.count ? 'sys' : 'err'); return res.count; }
      if (!res.count) ctx.out('Aucun contexte : la commande n\'a pas été lancée', 'err');
      return res.n;
    }, { perm: null }]],
    complete: (line, toks, ctx) => {
      const last = toks[toks.length - 1];
      try {
        const ops = readChain(line, 8, last.a), run = ops[ops.length - 1];
        // (après run : on complète la commande lancée)
        if (run?.k === 'run') { const res = sys.inspect('/' + line.slice(run.at), ctx.src); return { ...res, at: run.at + res.at - 1 }; }
        return { list: [], usage: ['/execute … run <commande>'], at: last.a };
      } catch (e) {
        if (e instanceof Want) {
          if (e.type === 'command') { const res = sys.inspect('/' + line.slice(e.at), ctx.src); return { ...res, at: e.at + res.at - 1 }; }
          let words = e.words || [];
          if (e.type) {
            const ty = typeOf(e.type);
            const inside = /^(entities|entitiesAny|holder|holders)$/.test(String(e.type)) ? sys.sel.suggestInside(last.t) : null;
            words = [...words, ...(inside || ty?.suggest?.(ctx, sys, last.t) || [])];
          }
          const p = last.t.toLowerCase();
          return { list: words.filter((w) => w.toLowerCase().startsWith(p) || w.startsWith('@')).filter((w) => w.toLowerCase().startsWith(p)).map((v) => ({ v, d: e.label })), hint: e.type ? `<${e.label}> ${typeOf(e.type)?.label || ''}` : null, usage: ['/execute <clauses…> run <commande>'], at: last.a };
        }
        if (e instanceof CmdError) return { list: [], usage: ['/execute <clauses…> run <commande>'], at: last.a, err: e.message };
        throw e;
      }
    },
  });
}
export { tokens };
