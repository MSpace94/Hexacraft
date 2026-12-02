// L'usine d'un objet physique (véhicule, vaisseau, plateforme) : tapis roulants, bras, entonnoirs,
// extracteurs, ventilateurs, presses, scies, assembleurs, répartiteurs, trieurs, laboratoires,
// réacteur nucléaire et centrale géothermique marchent à bord comme dans le monde.
// Chaque objet qui en porte a sa propre usine (une Industry, voir industry.js), qui lit et change ses
// blocs (sa grille locale) et ses coffres (« S<id>:q,r,y », voir containers.js). Le courant est celui
// du bord (voir vehindustry.js : tout l'objet est un seul réseau, sans câbles) : ses consommateurs s'y
// ajoutent, ses centrales y produisent, et tous tournent au même rapport. Les machines simples
// (concasseur, laminoir, haut fourneau, chaudières, foreuses) restent à vehindustry.js.
// Les tapis et leurs piles sont dessinés dans le repère de l'objet : ils le suivent quand il bouge.
// Seul l'hôte d'une partie fait tourner l'usine des objets.
import * as THREE from 'three';
import { Industry, isIndustrial } from './industry.js?v=1.2.0-mx5oyu98';
import { BLOCKS, AIR, DYNAMO, WIND_TURBINE, isLava, MAGMA } from './blocks.js?v=1.2.0-mx5oyu98';
import { hexToWorld, worldToHex } from './hex.js?v=1.2.0-mx5oyu98';

const key = (q, r, y) => q + ',' + r + ',' + y;
const parse = (k) => k.split(',').map(Number);
const SCAN = 1;  // s entre deux relevés des blocs d'un objet
const _a = new THREE.Vector3(), _b = new THREE.Vector3();
// (ce que vehindustry.js fait déjà tourner : on n'y touche pas)
const VIND = (B) => B.machine && B.machine !== 'reactor';
// (ce qui demande une usine à bord : tout l'industriel, sauf ce que vehindustry.js fait seul)
// (les réservoirs de fusée : voir rockets.js ; l'oxygène, les panneaux : voir orbital.js)
const WANTS = (id) => { const B = BLOCKS[id]; return !!B && isIndustrial(id) && !VIND(B) && id !== DYNAMO && id !== WIND_TURBINE && B.power !== 'store' && B.power !== 'link' && !B.rocketTank && !B.orbUse && !B.solar; };

export class StructIndustry {
  // g : { structs, containers, industry (celle du monde : ses réglages), world, scene, isClient() }
  constructor(g) {
    this.g = g;
    this.by = new Map();     // numéro d'objet -> { I, s, scanT, edited }
    this.saved = new Map();  // numéro d'objet -> ce qu'on a lu dans la sauvegarde (en attendant l'objet)
  }

  of(s) { return this.by.get(s?.id)?.I || null; }

  make(s) {
    const g = this.g, pre = 'S' + s.id + ':', E = { I: null, s, scanT: 0, edited: false };
    const W = {
      getBlock: (q, r, y) => s.blocks.get(key(q, r, y)) || AIR,
      setBlock: (q, r, y, id) => {
        const k = key(q, r, y), old = s.blocks.get(k) || AIR;
        if (old === id) return true;
        if (id === AIR) s.blocks.delete(k); else s.blocks.set(k, id);
        E.I.onBlock(q, r, y, id, old);
        E.edited = true;
        return true;
      },
      isLoaded: () => !s.unloaded,
      surface: () => ({ h: -1e9 }),
      gen: null,
    };
    const M = g.containers.map;
    const C = {
      map: { get: (k) => M.get(pre + k), set: (k, v) => M.set(pre + k, v), delete: (k) => M.delete(pre + k), has: (k) => M.has(pre + k) },
      at: (q, r, y) => g.containers.atStruct(s, key(q, r, y)),
    };
    const I = (E.I = new Industry(W, C));
    const base = g.industry;
    // (les réglages de l'usine du monde qui valent aussi à bord)
    Object.assign(I, {
      recipes: base.recipes, nameOf: base.nameOf, modelOf: base.modelOf, iconOf: base.iconOf, pseudo: base.pseudo, dropOf: base.dropOf, windDir: base.windDir,
      daylight: base.daylight,
      // (le vent, la fumée, ce qui tombe : à la vraie place de l'objet)
      windAt: (x, z) => { const p = this.toWorld(s, x, 64, z); return base.windAt?.(p.x, p.z) || {}; },
      onSmoke: (x, y, z, k) => { const p = this.toWorld(s, x, y, z); base.onSmoke?.(p.x, p.y, p.z, k); },
      onDrop: (it, c, y = 0) => { const p = this.toWorld(s, c.x, y + 0.5, c.z); base.onDrop?.(it, p, p.y); },
      onSpill: (it, p, v) => { const w = this.toWorld(s, p.x, p.y, p.z); base.onSpill?.(it, w.clone(), v ? v.clone().applyQuaternion(s.quat) : v); },
      // (le laboratoire : sa recherche, sous la clé « S<id>:q,r,y », voir research.js)
      labTick: (k, dt, ratio) => base.labTick?.(pre + k, dt, ratio),
      onMeltdown: (q, r, y) => { const p = this.toWorld(s, hexToWorld(q, r).x, y + 0.5, hexToWorld(q, r).z), h = worldToHex(p.x, p.z); base.onMeltdown?.(h.q, h.r, Math.floor(p.y)); },
    });
    // (le courant : celui du bord, voir vehindustry.js ; ici, ce qu'on y ajoute et ce qu'on y prend)
    I.power = function () {
      let prod = 0, use = 0;
      for (const [k, id] of this.nodes) {
        const B = BLOCKS[id];
        if (!B) continue;
        if (B.power === 'gen' && id !== DYNAMO && id !== WIND_TURBINE && !B.solar) { const [q, r, y] = parse(k); prod += this.genPower(q, r, y, id); }
        else if (B.power === 'use' && !VIND(B)) use += this.usePower(k, id);
      }
      s.sind = { prod, use };
      const V = s.vin, cap = V?.batJ || 0, J = g.orbital?.charge.get(s.id) || 0;
      for (const net of this.nets) { net.prod = (V?.prod || 0); net.demand = (V?.use || 0); net.ratio = V?.ratio || 0; net.cap = cap; net.stored = Math.min(cap, J); net.flow = 0; net.eff = 1; }
      this.charging.clear();
    };
    I.ratioAt = () => s.vin?.ratio || 0;
    // (les machines simples : vehindustry.js ; le réacteur : ici)
    const machine = I.machine.bind(I);
    I.machine = (k, q, r, y, id, kind, dt) => { if (kind === 'reactor') machine(k, q, r, y, id, kind, dt); };
    // (la centrale géothermique : la lave du monde, sous l'objet)
    I.lavaDepth = (q, r, y) => {
      const c = hexToWorld(q, r);
      for (let d = 1; d <= 6; d++) {
        const p = this.toWorld(s, c.x, y - d + 0.5, c.z), h = worldToHex(p.x, p.z), n = g.world.getBlock(h.q, h.r, Math.floor(p.y));
        if (isLava(n) || n === MAGMA) return d;
      }
      return 0;
    };
    // (à bord : pas de pollution du sol, pas de commandes de village, pas d'usure)
    I.pollute = () => {}; I.blight = () => {}; I.deliveries = () => {}; I.care = () => {}; I.fuelFire = () => {};
    I.group.matrixAutoUpdate = false;
    g.scene.add(I.group);
    const sv = this.saved.get(s.id);
    if (sv) { I.load(sv); this.saved.delete(s.id); }
    this.by.set(s.id, E);
    return E;
  }

  // Un point de la grille de l'objet -> le monde
  toWorld(s, x, y, z) { return this.g.structs.toWorld(s, _a.set(x, y, z), _b); }

  drop(id) {
    const E = this.by.get(id);
    if (!E) return;
    for (const B of E.I.belts.values()) E.I.hideBelt(B);
    this.g.scene.remove(E.I.group);
    this.by.delete(id);
  }

  // Les blocs de l'objet : l'usine les apprend (et les oublie)
  scan(E) {
    const { I, s } = E;
    const seen = new Set();
    for (const [k, id] of s.blocks) {
      if (!isIndustrial(id)) continue;
      seen.add(k);
      if (I.nodes.get(k) !== id) { const [q, r, y] = parse(k); I.onBlock(q, r, y, id, I.nodes.get(k) || AIR); }
    }
    for (const [k, id] of [...I.nodes]) if (!seen.has(k)) { const [q, r, y] = parse(k); I.onBlock(q, r, y, s.blocks.get(k) || AIR, id); }
  }

  update(dt) {
    const { structs, isClient } = this.g;
    const live = new Set();
    for (const s of structs.list) {
      if (!s.blocks?.size) continue;
      let E = this.by.get(s.id);
      if (!E) {
        // (un objet sans usine : on regarde de temps en temps s'il lui en faut une)
        if ((s._sindT = (s._sindT || 0) - dt) > 0) continue;
        s._sindT = SCAN;
        let any = false;
        for (const id of s.blocks.values()) if (WANTS(id)) { any = true; break; }
        if (!any) { s.sind = null; continue; }
        E = this.make(s);
      }
      live.add(s.id);
      if ((E.scanT -= dt) <= 0) {
        E.scanT = SCAN;
        this.scan(E);
        if (![...E.I.nodes.values()].some(WANTS)) { this.drop(s.id); s.sind = null; live.delete(s.id); continue; }
      }
      // (le dessin des tapis suit l'objet)
      E.I.group.visible = !s.unloaded && s.group.visible !== false;
      s.group.updateMatrix();
      E.I.group.matrix.copy(s.group.matrix);
      E.I.group.matrixWorldNeedsUpdate = true;
      if (isClient() || s.unloaded) continue;
      E.I.update(dt);
      E.I.animate(dt);
      if (E.edited) { E.edited = false; structs.refresh(s); structs.changed(s); }
    }
    for (const id of [...this.by.keys()]) if (!live.has(id)) this.drop(id);
  }

  // Les clics du joueur sur l'usine d'un objet (voir main.js) : comme dans le monde
  beltClick(s, q, r, y, held) { return this.of(s)?.beltClick(q, r, y, held) || null; }
  link(s, a, b) { const E = this.by.get(s.id) || this.make(s); const err = E.I.link(a, b); this.scan(E); return err; }
  configure(s, q, r, y, item) { const E = this.by.get(s.id) || this.make(s); this.scan(E); return E.I.configure(q, r, y, item); }
  ratio(s) { return s.vin?.ratio || 0; }

  // Sauvegarde : l'usine de chaque objet (tapis et leurs piles, filtres, liquides, réacteurs)
  serialize() {
    const out = [];
    for (const [id, E] of this.by) out.push([id, E.I.serialize()]);
    for (const [id, d] of this.saved) out.push([id, d]);
    return out;
  }
  load(list) {
    for (const id of [...this.by.keys()]) this.drop(id);
    this.saved.clear();
    for (const e of Array.isArray(list) ? list : []) if (Array.isArray(e) && Number.isInteger(e[0]) && e[1] && typeof e[1] === 'object') this.saved.set(e[0], e[1]);
  }
}
