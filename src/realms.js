// Les mondes séparés : chaque astre solide est un monde à part, et l'espace en est un autre (voir
// spacegen.js). Un seul est chargé à la fois ; chacun a ses blocs, ses objets physiques, ses animaux,
// ses coffres, ses rails... dans son propre fichier (voir save.js : readRealm / writeRealm), et ses
// propres coordonnées (son origine au centre de sa carte, son tour du monde : wrapOf).
// La partie elle-même (le joueur, le temps, le carnet, les repères...) reste dans le fichier du monde.
//
// Ce fichier : les noms des mondes, ce qui leur appartient dans une sauvegarde, et le rangement des
// vieilles sauvegardes (d'avant les mondes séparés : tous les astres étaient sur une même carte, à
// OLD_ZONE blocs l'un de l'autre) dans leurs mondes.
import { OLD_ZONE, Z_VOID, oldZoneOfQ, zoneBody, bodyZone, wrapOf } from './spacegen.js?v=1.2.0-mx5oyu98';

const SQ3 = Math.sqrt(3) / 2;
const CS = 16;

// Ce qui, dans data.world, appartient au monde chargé (le reste est à la partie)
export const REALM_KEYS = ['chunks', 'gen', 'carts', 'structs', 'tracks', 'trains', 'cmdblocks', 'ropes', 'animals', 'hexaliens', 'containers',
  'industry', 'structInd', 'heat', 'photos', 'radio', 'cartLoads', 'ghosts', 'cartons', 'phys', 'targets', 'weapons', 'orbital', 'explored'];

// Le nom d'un monde (celui de son fichier) : 'hexa', l'identifiant de l'astre, ou 'espace'
export function realmKey(k) {
  if (k === 0) return 'hexa';
  if (k < 0) return 'espace';
  return zoneBody(k)?.id || 'z' + k;
}
// (l'inverse ; null : inconnu)
export function realmOfKey(rk) {
  if (rk === 'hexa') return 0;
  if (rk === 'espace') return Z_VOID;
  if (typeof rk !== 'string') return null;
  if (/^z\d+$/.test(rk)) return +rk.slice(1);
  const k = bodyZone(rk);
  return k > 0 ? k : null;
}
// Le type de générateur d'un monde (voir gen.js) ; home : celui de la planète d'origine (le type de la partie)
export const realmGenType = (k, home) => (k === 0 ? home : k < 0 ? 'espace' : 'planet:' + (zoneBody(k)?.id || ''));
export const realmName = (k) => (k < 0 ? "l'espace" : zoneBody(k)?.name || 'Hexa');

// ---------- Le tour du monde ----------
// q ramené entre -N/2 et N/2
export function wrapQ(q, N) {
  if (!N) return q;
  const h = N / 2;
  return q >= -h && q < h ? q : q - Math.floor((q + h) / N) * N;
}
// Une position (x, z) ramenée dans le tour (le décalage à ajouter à x, 0 si rien)
export function wrapShiftX(x, z, N) {
  if (!N) return 0;
  const q = x - z / (2 * SQ3);
  return wrapQ(q, N) - q;
}

// ---------- Les vieilles sauvegardes ----------
// data : une sauvegarde d'avant les mondes séparés (data.world : tous les astres). Renvoie
// { realms: Map(clé du monde -> son data.world), here (zone du joueur), player (sa position dans
// son monde) } ; data.world ne garde que ce qui est à la partie.
export function splitLegacy(data) {
  const W = data.world || {};
  const realms = new Map();
  const R = (k) => {
    const rk = realmKey(k);
    let o = realms.get(rk);
    if (!o) realms.set(rk, (o = {}));
    return o;
  };
  const push = (k, field, v) => { const o = R(k); (o[field] ||= []).push(v); };
  // Une colonne q de l'ancienne carte : [son monde, son décalage en q dans ce monde]
  const zq = (q) => {
    const k = oldZoneOfQ(q);
    if (k < 0) return [Z_VOID, 0];
    const q1 = q - k * OLD_ZONE;
    return [k, wrapQ(q1, wrapOf(k)) - q];
  };
  const zxz = (x, z) => zq(x - z / (2 * SQ3));
  // une clé "q,r,y" : [monde, nouvelle clé]
  const zkey = (s) => {
    const p = String(s).split(',');
    if (p.length !== 3 || !p.every((v) => /^-?\d+$/.test(v))) return null;
    const [k, d] = zq(+p[0]);
    return [k, (+p[0] + d) + ',' + p[1] + ',' + p[2]];
  };

  // les objets physiques (et ce qui les suit : leurs coffres, leurs cordes...)
  const sRealm = new Map();
  for (const s of Array.isArray(W.structs) ? W.structs : []) {
    if (!s || !Number.isFinite(s.x) || !Number.isFinite(s.z)) continue;
    const [k, d] = zxz(s.x, s.z);
    sRealm.set(s.id, k);
    push(k, 'structs', { ...s, x: s.x + d });
  }
  // les blocs
  for (const [key, v] of Object.entries(W.chunks || {})) {
    const [cq, cr] = key.split(',').map(Number);
    if (!Number.isFinite(cq) || !Number.isFinite(cr)) continue;
    const [k, d] = zq(cq * CS + CS / 2);
    const o = R(k);
    const nk = (cq + Math.round(d / CS)) + ',' + cr;
    (o.chunks ||= {})[nk] = o.chunks[nk] ? o.chunks[nk] : v; // (deux chunks au même endroit du tour : le premier reste)
  }
  // les versions du générateur (celles de la planète d'origine seulement)
  const gen = {};
  for (const [v, list] of Object.entries(W.gen || {})) {
    if (typeof list !== 'string') continue;
    const keep = [];
    for (const key of list.split(';')) {
      const [cq, cr] = key.split(',').map(Number);
      if (!Number.isFinite(cq)) continue;
      const [k, d] = zq(cq * CS + CS / 2);
      if (k === 0) keep.push((cq + Math.round(d / CS)) + ',' + cr);
    }
    if (keep.length) gen[v] = keep.join(';');
  }
  R(0).gen = gen;
  // les listes rangées par case : [clé, ...]
  const byKey = (field, list, keyAt = 0) => {
    for (const e of Array.isArray(list) ? list : []) {
      const key = Array.isArray(e) ? e[keyAt] : e;
      if (typeof key === 'string' && key[0] === 'S') { // (dans un objet physique)
        const k = sRealm.get(Number(key.slice(1).split(':')[0]));
        if (k !== undefined) push(k, field, e);
        continue;
      }
      const z = zkey(key);
      if (!z) continue;
      if (Array.isArray(e)) { const c = e.slice(); c[keyAt] = z[1]; push(z[0], field, c); } else push(z[0], field, z[1]);
    }
  };
  byKey('containers', W.containers);
  byKey('radio', W.radio);
  byKey('cmdblocks', W.cmdblocks);
  byKey('phys', W.phys);
  byKey('targets', W.targets);
  // les choses posées (x, z)
  const byPos = (field, list) => {
    for (const e of Array.isArray(list) ? list : []) {
      if (!e || !Number.isFinite(e.x) || !Number.isFinite(e.z)) continue;
      const [k, d] = zxz(e.x, e.z);
      push(k, field, { ...e, x: e.x + d });
    }
  };
  byPos('cartons', W.cartons);
  // les wagonnets, et leurs chargements (qui les désignent par leur rang)
  const cartAt = [];
  for (const e of Array.isArray(W.carts) ? W.carts : []) {
    if (!e || !Number.isFinite(e.x) || !Number.isFinite(e.z)) { cartAt.push(null); continue; }
    const [k, d] = zxz(e.x, e.z), o = R(k);
    (o.carts ||= []).push({ ...e, x: e.x + d });
    cartAt.push([k, o.carts.length - 1]);
  }
  for (const e of Array.isArray(W.cartLoads) ? W.cartLoads : []) {
    const c = cartAt[e?.i];
    if (c) push(c[0], 'cartLoads', { ...e, i: c[1] });
  }
  // les projections de schématiques (q, r, y)
  for (const e of Array.isArray(W.ghosts) ? W.ghosts : []) {
    if (!e || !Number.isInteger(e.q)) continue;
    const [k, d] = zq(e.q);
    push(k, 'ghosts', { ...e, q: e.q + d });
  }
  // les cordes : à leurs bouts (un objet physique, ou un point du monde)
  for (const e of Array.isArray(W.ropes) ? W.ropes : []) {
    const end = e?.a?.s != null ? e.a : e?.b?.s != null ? e.b : e?.a;
    let k = end?.s != null ? sRealm.get(end.s) : null, d = 0;
    if (k == null) { if (!Array.isArray(end?.p)) continue; [k, d] = zxz(end.p[0], end.p[2]); }
    const fix = (x) => (x && x.s == null && Array.isArray(x.p) ? { ...x, p: [x.p[0] + d, x.p[1], x.p[2]] } : x);
    push(k, 'ropes', { ...e, a: fix(e.a), b: fix(e.b) });
  }
  // les animaux (et les villageois : leur maison suit)
  for (const e of Array.isArray(W.animals) ? W.animals : []) {
    if (!Array.isArray(e)) continue;
    if (typeof e[1] !== 'number') { push(0, 'animals', e); continue; } // (villages, colonie : la planète d'origine)
    const [k, d] = zxz(e[1], e[3]);
    const c = e.slice();
    c[1] = e[1] + d;
    for (let i = 6; i < c.length; i++) if (typeof c[i] === 'number' && Math.abs(c[i] - e[1]) < 5000 && i + 1 < c.length && typeof c[i + 1] === 'number') { c[i] += d; break; } // (sa maison : x, z)
    push(k, 'animals', c);
  }
  // le chauffage, les photos, l'industrie, les armes, les stations : par case
  const heat = W.heat && typeof W.heat === 'object' ? W.heat : null;
  if (heat) {
    for (const key of Array.isArray(heat.h) ? heat.h : []) { const z = zkey(key); if (z) { const o = R(z[0]); (o.heat ||= { w: 0, h: [] }).h.push(z[1]); } }
    R(0).heat = { ...(R(0).heat || { h: [] }), w: heat.w || 0 };
  }
  const ph = W.photos && typeof W.photos === 'object' ? W.photos : null;
  if (ph) {
    for (const e of Array.isArray(ph.frames) ? ph.frames : []) {
      const z = zkey(e?.[0]);
      if (!z) continue;
      const o = R(z[0]);
      (o.photos ||= { next: ph.next, last: ph.last, images: ph.images, frames: [] }).frames.push([z[1], ...e.slice(1)]);
    }
    R(0).photos ||= { next: ph.next, last: ph.last, images: ph.images, frames: [] };
  }
  const ind = W.industry && typeof W.industry === 'object' ? W.industry : null;
  if (ind) {
    for (const f of ['energy', 'pollution', 'config', 'fluids', 'work']) {
      for (const e of Array.isArray(ind[f]) ? ind[f] : []) {
        const z = zkey(e?.[0]);
        if (!z) { if (typeof e?.[0] === 'string' && e[0][0] === 'S') { const k = sRealm.get(Number(e[0].slice(1).split(':')[0])); if (k !== undefined) (((R(k).industry ||= {})[f]) ||= []).push(e); } continue; }
        (((R(z[0]).industry ||= {})[f]) ||= []).push([z[1], ...e.slice(1)]);
      }
    }
    for (const B of Array.isArray(ind.conveyors) ? ind.conveyors : []) {
      const z = zkey(B?.k);
      if (z) ((R(z[0]).industry ||= {}).conveyors ||= []).push({ ...B, k: z[1] });
    }
    R(0).industry = { ...(R(0).industry || {}), orders: ind.orders || [] };
  }
  const wp = W.weapons && typeof W.weapons === 'object' ? W.weapons : null;
  if (wp) {
    const of = (k) => (R(k).weapons ||= { ws: [], ch: [], tm: [], tc: [], wt: [] });
    for (const f of ['ws', 'wt']) for (const e of Array.isArray(wp[f]) ? wp[f] : []) { const z = zkey(e?.[0]); if (z) of(z[0])[f].push([z[1], ...e.slice(1)]); }
    for (const f of ['ch', 'tm', 'tc']) for (const e of Array.isArray(wp[f]) ? wp[f] : []) { const k = sRealm.get(e?.[0]); if (k !== undefined) of(k)[f].push(e); }
  }
  const ob = W.orbital && typeof W.orbital === 'object' ? W.orbital : null;
  if (ob) {
    const of = (k) => (R(k).orbital ||= { sites: [], ships: [], charge: [], launch: [], bays: [], caps: [], welds: [], joins: [], shipWelds: [] });
    for (const f of ['sites', 'launch', 'bays', 'welds', 'joins']) {
      for (const e of Array.isArray(ob[f]) ? ob[f] : []) { const key = Array.isArray(e) ? e[0] : e, z = zkey(key); if (z) of(z[0])[f].push(Array.isArray(e) ? [z[1], ...e.slice(1)] : z[1]); }
    }
    for (const f of ['ships', 'charge', 'shipWelds']) for (const e of Array.isArray(ob[f]) ? ob[f] : []) { const k = sRealm.get(e?.[0]); if (k !== undefined) of(k)[f].push(e); }
  }
  // les rails : par leurs bouts ("q,r,y")
  const tr = W.tracks && typeof W.tracks === 'object' ? W.tracks : null;
  if (tr) {
    const of = (k) => (R(k).tracks ||= { links: [], switches: [], names: [], limits: [] });
    for (const c of Array.isArray(tr.links) ? tr.links : []) {
      const a = zkey(c?.a), b = zkey(c?.b);
      if (a && b && a[0] === b[0]) of(a[0]).links.push({ ...c, a: a[1], b: b[1] });
    }
    for (const f of ['switches', 'names', 'limits']) for (const e of Array.isArray(tr[f]) ? tr[f] : []) { const z = zkey(e?.[0]); if (z) of(z[0])[f].push([z[1], ...e.slice(1)]); }
  }
  // (les trains roulent sur des voies refaites : ceux de la planète d'origine seulement)
  if (Array.isArray(W.trains)) R(0).trains = W.trains;
  if (Array.isArray(W.hexaliens)) R(0).hexaliens = W.hexaliens;
  // la carte explorée (cases de 16 blocs)
  const ex = typeof data.explored === 'string' && data.explored ? data.explored.split(';') : [];
  for (const c of ex) {
    const [i, j] = c.split(',').map(Number);
    if (!Number.isFinite(i) || !Number.isFinite(j)) continue;
    const x = (i + 0.5) * 16, z = (j + 0.5) * 16, [k, d] = zxz(x, z);
    (R(k).explored ||= []).push(Math.floor((x + d) / 16) + ',' + j);
  }
  for (const o of realms.values()) if (Array.isArray(o.explored)) o.explored = o.explored.join(';');
  delete data.explored;
  // le joueur
  let here = 0, player = data.player;
  if (data.player && Number.isFinite(data.player.x) && Number.isFinite(data.player.z)) {
    const [k, d] = zxz(data.player.x, data.player.z);
    here = k;
    player = { ...data.player, x: data.player.x + d };
  }
  R(here);
  const world = {};
  for (const [f, v] of Object.entries(W)) if (!REALM_KEYS.includes(f)) world[f] = v;
  // (les repères de la carte : chacun dans son monde)
  if (Array.isArray(W.waypoints)) world.waypoints = W.waypoints.map((w) => { if (!w || !Number.isFinite(w.x) || !Number.isFinite(w.z)) return w; const [k, d] = zxz(w.x, w.z); return { ...w, x: w.x + d, k }; });
  // (la rébellion : ses vaisseaux rangés avec leur monde, ses colonies et son village de départ en
  // coordonnées de leur astre ; hk : le monde du village de départ)
  const rb = W.rebellion;
  if (rb && typeof rb === 'object') {
    const R2 = { ...rb };
    if (Array.isArray(rb.ships)) R2.ships = rb.ships.map((e) => Array.isArray(e) && e[1] && sRealm.has(e[0]) ? [e[0], { ...e[1], k: sRealm.get(e[0]) }] : e);
    if (Array.isArray(rb.factions)) R2.factions = rb.factions.map((f) => {
      if (!f || typeof f !== 'object') return f;
      const g = { ...f };
      if (Array.isArray(f.home) && f.home.length >= 2 && f.home.every(Number.isFinite)) { const [k, d] = zxz(f.home[0], f.home[1]); g.home = [f.home[0] + d, f.home[1]]; g.hk = k; }
      if (Array.isArray(f.colonies)) g.colonies = f.colonies.map((C) => { if (!C || !Number.isFinite(C.x) || !Number.isFinite(C.z)) return C; const [, d] = zxz(C.x, C.z); return { ...C, x: C.x + d }; });
      return g;
    });
    world.rebellion = R2;
  }
  return { realms, here, player, world };
}
