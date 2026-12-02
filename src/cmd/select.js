// Les sélecteurs de cibles, comme dans Minecraft : @s (celui qui exécute), @p (le joueur le plus
// proche), @a (tous les joueurs), @r (un joueur au hasard), @e (toutes les entités), @n (l'entité la
// plus proche), avec leurs filtres entre crochets :
//   x y z dx dy dz distance limit sort name tag team type gamemode scores level x_rotation y_rotation
// et un filtre en plus : astre=<astre> (chaque astre est un monde à part, voir realms.js).
// Une cible peut aussi être un pseudo (ou le nom d'une entité suivie : vache-12).
//
// Une entité : { player, name, holder (sa clé pour les scores et les étiquettes), type, pos, yaw, pitch,
// mode, realm, self (le joueur de cette fenêtre), client (en ligne), ref (l'animal) }
import { fail, Reader } from './core.js?v=1.2.0-mx5oyu98';

const SORTS = ['nearest', 'furthest', 'random', 'arbitrary'];
const MODES = ['survival', 'creative', 'adventure', 'spectator'];
export const SELECTOR_KEYS = ['x', 'y', 'z', 'dx', 'dy', 'dz', 'distance', 'limit', 'sort', 'name', 'tag', 'team', 'type', 'gamemode', 'scores', 'level', 'x_rotation', 'y_rotation', 'astre'];

// 3, 1..5, ..5, 1..
export function range(v, what) {
  const m = /^(-?\d+(?:\.\d+)?|-?\.\d+)?(\.\.)?(-?\d+(?:\.\d+)?|-?\.\d+)?$/.exec(String(v));
  if (!m || (m[1] === undefined && m[3] === undefined)) fail(`Intervalle invalide pour ${what} : ${v} (ex. 3, 1..5, ..5, 2..)`);
  const lo = m[1] === undefined ? -Infinity : Number(m[1]), hi = m[2] ? (m[3] === undefined ? Infinity : Number(m[3])) : lo;
  if (lo > hi) fail(`Intervalle invalide pour ${what} : le minimum dépasse le maximum`);
  return [lo, hi];
}
// Les arguments a=b,c=!d (les {..} et [..] restent entiers)
export function selArgs(body) {
  const out = [];
  let depth = 0, q = null, a = 0;
  for (let i = 0; i <= body.length; i++) {
    const c = body[i];
    if (q) { if (c === q) q = null; continue; }
    if (c === '"' || c === '\'') q = c;
    else if (c === '{' || c === '[') depth++;
    else if (c === '}' || c === ']') depth--;
    else if ((c === ',' || c === undefined) && !depth) {
      const s = body.slice(a, i).trim();
      a = i + 1;
      if (!s) continue;
      const k = s.indexOf('=');
      if (k < 0) fail(`Filtre de sélecteur invalide : « ${s} » (clé=valeur)`);
      let v = s.slice(k + 1).trim();
      const not = v[0] === '!';
      if (not) v = v.slice(1).trim();
      if (/^(".*"|'.*')$/.test(v)) v = v.slice(1, -1);
      out.push({ k: s.slice(0, k).trim().toLowerCase(), v, not });
    }
  }
  return out;
}

export class Selectors {
  constructor(sys) { this.sys = sys; }
  get g() { return this.sys.g; }
  all() { return this.g.entities(); }
  // Celui qui exécute (@s) : l'entité du contexte (execute as), sinon le joueur qui a tapé la commande
  self(ctx) { return ctx.as || null; }

  // Une cible écrite dans la ligne : sélecteur ou nom (one : une seule ; players : des joueurs seulement)
  parse(r, ctx, o = {}) {
    const w = r.need(o.one ? 'une cible' : 'des cibles');
    const list = this.select(w, ctx, o);
    if (!list.length) fail(w[0] === '@' ? `Aucune entité ne correspond à ${w}` : `Introuvable : ${w}${o.players ? " (pas connecté ?)" : ''}`);
    if (o.one && list.length > 1) fail(`${w} désigne ${list.length} entités : une seule ici (ajoute limit=1)`);
    if (o.players && list.some((e) => !e.player)) fail(`${w} doit désigner des joueurs seulement`);
    return o.one ? list[0] : list;
  }
  // Des « porteurs » de scores : un sélecteur, un nom (même absent), ou *
  holders(r, ctx) {
    const w = r.need('des cibles (sélecteur, nom ou *)');
    if (w === '*') return '*';
    if (w[0] === '@') { const l = this.select(w, ctx); if (!l.length) fail(`Aucune entité ne correspond à ${w}`); return l.map((e) => e.holder); }
    if (w.length > 40) fail('Nom trop long (40 caractères au plus)');
    return [w];
  }
  select(w, ctx, o = {}) {
    if (w[0] !== '@') {
      const n = w.toLowerCase();
      const e = this.all().find((x) => x.name.toLowerCase() === n || x.holder.toLowerCase() === n);
      return e ? [e] : [];
    }
    const kind = w[1];
    if (!'sprane'.includes(kind || ' ') || (w.length > 2 && w[2] !== '[')) fail(`Sélecteur inconnu : ${w} (@s, @p, @a, @r, @e, @n)`);
    const body = w.length > 2 ? w.slice(3, w.endsWith(']') ? -1 : undefined) : '';
    if (w.length > 2 && !w.endsWith(']')) fail('Crochet non fermé dans le sélecteur');
    return this.filter(kind, selArgs(body), ctx, o);
  }
  filter(kind, args, ctx, o) {
    const g = this.g, me = this.self(ctx);
    let list = kind === 's' ? (me ? [me] : []) : kind === 'e' || kind === 'n' ? this.all() : this.all().filter((e) => e.player);
    let limit = kind === 'p' || kind === 'r' || kind === 'n' ? 1 : Infinity;
    let sort = kind === 'p' || kind === 'n' ? 'nearest' : kind === 'r' ? 'random' : 'arbitrary';
    const base = { x: ctx.pos.x, y: ctx.pos.y, z: ctx.pos.z }, box = {};
    let dist = null, here = kind === 'p' || kind === 'n';
    const tests = [];
    const test = (not, f) => tests.push(not ? (e) => !f(e) : f);
    const num = (v, k) => { const n = Number(v); if (v === '' || !Number.isFinite(n)) fail(`Nombre attendu pour ${k} : ${v}`); return n; };
    const seen = new Set();
    for (const { k, v, not } of args) {
      if (seen.has(k) && !['tag', 'type', 'name', 'team', 'gamemode'].includes(k)) fail(`Filtre ${k} en double`);
      seen.add(k);
      switch (k) {
        case 'x': case 'y': case 'z': base[k] = num(v, k); here = true; break;
        case 'dx': case 'dy': case 'dz': box[k[1]] = num(v, k); here = true; break;
        case 'distance': dist = range(v, k); if (Number.isFinite(dist[0]) && dist[0] < 0) fail('distance ne peut pas être négative'); here = true; break;
        case 'limit': limit = num(v, k); if (limit < 1 || !Number.isInteger(limit)) fail('limit : un entier d\'au moins 1'); break;
        case 'sort': if (!SORTS.includes(v)) fail(`sort inconnu : ${v} (${SORTS.join(', ')})`); sort = v; if (v === 'nearest' || v === 'furthest') here = true; break;
        case 'name': test(not, (e) => e.name === v); break;
        case 'tag': test(not, (e) => (v === '' ? !g.tagsOf(e.holder).size : g.tagsOf(e.holder).has(v))); break;
        case 'team': test(not, (e) => { const t = g.teamOf(e.holder); return v === '' ? !t : t === v; }); break;
        case 'type': {
          const t = v.toLowerCase().replace(/^(minecraft|hexacraft):/, '');
          if (t !== 'player' && !g.isMobType(t)) fail(`Type d'entité inconnu : ${v}`);
          test(not, (e) => (e.player ? t === 'player' : e.type === t));
          break;
        }
        case 'gamemode': {
          const m = { survie: 'survival', creatif: 'creative', 'créatif': 'creative', spectateur: 'spectator', aventure: 'adventure' }[v] || v;
          if (!MODES.includes(m)) fail(`gamemode inconnu : ${v}`);
          test(not, (e) => e.player && e.mode === m);
          break;
        }
        case 'level': { const [lo, hi] = range(v, k); test(not, () => lo <= 0 && hi >= 0); break; } // (pas d'expérience dans le jeu : niveau 0)
        case 'x_rotation': { const [lo, hi] = range(v, k); test(not, (e) => { const d = (-e.pitch * 180) / Math.PI; return d >= lo && d <= hi; }); break; }
        case 'y_rotation': { const [lo, hi] = range(v, k); test(not, (e) => { const d = ((((Math.PI - e.yaw) * 180) / Math.PI + 540) % 360) - 180; return d >= lo && d <= hi; }); break; }
        case 'scores': {
          const cond = selArgs(v.replace(/^\{|\}$/g, '')).map((c) => [c.k, range(c.v, c.k)]);
          const sb = g.scoreboard();
          test(not, (e) => cond.every(([ob, [lo, hi]]) => { const s = sb.entry(e.holder, ob, false); return !!s && s.v >= lo && s.v <= hi; }));
          break;
        }
        case 'astre': {
          const rk = g.realmOf(v);
          if (rk === null) fail(`Astre inconnu : ${v}`);
          test(not, (e) => e.realm === rk);
          break;
        }
        default: fail(`Filtre de sélecteur inconnu : ${k} (${SELECTOR_KEYS.join(', ')})`);
      }
    }
    const hasBox = Object.keys(box).length > 0;
    const d = (e) => Math.hypot(e.pos.x - base.x, e.pos.y - base.y, e.pos.z - base.z);
    list = list.filter((e) => {
      if (here && e.realm !== ctx.realm) return false; // (la distance n'a de sens que sur le même astre)
      if (dist) { const x = d(e); if (x < dist[0] || x > dist[1]) return false; }
      if (hasBox) {
        const ax = (p, b, s = 0) => (s >= 0 ? p >= b - 1 && p <= b + s + 1 : p >= b + s - 1 && p <= b + 1);
        if (!ax(e.pos.x, base.x, box.x) || !ax(e.pos.y, base.y, box.y) || !ax(e.pos.z, base.z, box.z)) return false;
      }
      return tests.every((f) => f(e));
    });
    if (sort === 'nearest') list.sort((a, b) => d(a) - d(b));
    else if (sort === 'furthest') list.sort((a, b) => d(b) - d(a));
    else if (sort === 'random') for (let i = list.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [list[i], list[j]] = [list[j], list[i]]; }
    return Number.isFinite(limit) ? list.slice(0, limit) : list;
  }
  // Pour l'autocomplétion : les sélecteurs, les joueurs, et les filtres d'un sélecteur entamé
  suggest(ctx, players = false) {
    return ['@s', '@p', '@a', '@r', ...(players ? [] : ['@e', '@n']), ...this.all().filter((e) => e.player).map((e) => e.name)];
  }
  // (le dernier mot est un sélecteur entamé : @a[ta → @a[tag=, @a[team= …)
  suggestInside(part) {
    const m = /^(@[sprane]\[)(.*)$/.exec(part);
    if (!m) return null;
    const body = m[2], cut = Math.max(body.lastIndexOf(','), -1), last = body.slice(cut + 1), head = m[1] + body.slice(0, cut + 1);
    const eq = last.indexOf('=');
    if (eq < 0) return SELECTOR_KEYS.filter((k) => k.startsWith(last.toLowerCase())).map((k) => head + k + '=');
    const k = last.slice(0, eq).toLowerCase(), v = last.slice(eq + 1).replace(/^!/, ''), neg = last[eq + 1] === '!' ? '!' : '';
    const g = this.g;
    const vals = {
      sort: SORTS, gamemode: MODES, type: ['player', ...g.mobTypes()],
      tag: [...new Set(this.all().flatMap((e) => [...g.tagsOf(e.holder)]))], team: [...this.sys.data.teams.keys()],
      name: this.all().filter((e) => e.player).map((e) => e.name), astre: g.realmNames(), limit: ['1', '5', '10'], distance: ['..5', '..10', '..50'],
    }[k] || [];
    return vals.filter((x) => x.toLowerCase().startsWith(v.toLowerCase())).map((x) => head + k + '=' + neg + x);
  }
}
export { Reader };
