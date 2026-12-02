// La logistique par drones : un Port de drones est un coffre branché au réseau électrique. On lui
// donne un nom, une destination (un autre port) et, si on veut, une règle (voir rules.js : ce qu'il
// envoie). Les Drones de livraison rangés dans son coffre sont sa flotte : chacun emporte une pile
// vers le port de destination, la dépose dans son coffre, puis revient. Sur la même planète (ou dans
// la même station), on les voit voler ; entre deux stations, ou entre une planète et une station, le
// voyage est plus long (ils passent par l'espace) et invisible.
// Un port peut attendre d'avoir assez à envoyer (min), et un automate peut le retenir ou le faire
// partir (hold, go : voir main.js). Les robots des stations de maintenance volent comme eux (fix :
// ils vont réparer une machine, voir upkeep.js).
// Tout se décide chez l'hôte ; les invités reçoivent les vols (state) pour les dessiner.
import * as THREE from 'three';
import { hexToWorld } from './hex.js?v=1.2.0-mx5oyu98';
import { BLOCKS, ITEMS, makeSlot } from './blocks.js?v=1.2.0-mx5oyu98';
import { matchRule } from './rules.js?v=1.2.0-mx5oyu98';

export const DRONE_PORT = 4771, DRONE_ITEM = 4772;
export const DRONE_V = 12;            // blocs par seconde (sur place)
export const DRONE_NEAR = 2000;       // plus loin : le voyage passe par l'espace
export const DRONE_LOAD = 64, DRONE_MAX = 8, DRONE_PERIOD = 3, DRONE_W = 60;
const parse = (k) => k.split(',').map(Number);

export class Drones {
  // g : { scene, containers, insert(box, slot) -> reste, powered(k), isPort(k), nameTaken }
  constructor(g) {
    this.g = g;
    this.ports = new Map();  // clé -> { name, to (nom), rule, t }
    this.flights = [];       // { from, to, items: [[id, n, w]], t, T, back, far }
    this.meshes = new Map(); // (le dessin des vols)
    this.remote = false;     // (invité : les vols viennent de l'hôte)
    this.uid = 0;
  }
  clear() { this.ports.clear(); this.flights = []; for (const m of this.meshes.values()) this.g.scene.remove(m); this.meshes.clear(); }

  port(k) {
    let P = this.ports.get(k);
    if (!P) {
      let n = this.ports.size + 1;
      const names = new Set([...this.ports.values()].map((p) => p.name));
      while (names.has('Port ' + n)) n++;
      P = { name: 'Port ' + n, to: '', rule: '', t: 0, min: 0, holdT: 0, go: false };
      this.ports.set(k, P);
    }
    return P;
  }
  byName(name) { for (const [k, P] of this.ports) if (P.name === name) return k; return null; }
  set(k, { name, to, rule, min }) {
    const P = this.port(k);
    if (min !== undefined) P.min = Math.max(0, Math.min(4096, Math.floor(+min) || 0));
    const nm = String(name || '').trim().slice(0, 32);
    if (nm && nm !== P.name) { if (this.byName(nm)) return 'Ce nom est déjà pris par un autre port'; P.name = nm; }
    P.to = String(to || '').slice(0, 32);
    P.rule = String(rule || '').slice(0, 200);
    return null;
  }
  remove(k) { this.ports.delete(k); }
  pos(k) { const [q, r, y] = parse(k), c = hexToWorld(q, r); return new THREE.Vector3(c.x, y + 1.1, c.z); }
  // (la flotte d'un port : les drones rangés dans son coffre)
  fleet(box) { return Math.min(DRONE_MAX, box ? box.slots.reduce((n, s) => n + (s?.id === DRONE_ITEM ? s.n : 0), 0) : 0); }
  busy(k) { return this.flights.filter((f) => f.from === k).length; }
  travel(a, b) {
    const d = this.pos(a).distanceTo(this.pos(b));
    return d < DRONE_NEAR ? { T: Math.max(2, d / DRONE_V), far: false } : { T: Math.min(300, 30 + d / 5e4), far: true };
  }

  // (chez l'hôte, chaque seconde)
  slow(dt) {
    const { containers } = this.g;
    for (const [k, P] of this.ports) {
      if (!this.g.isPort(k)) { if (this.g.loaded(k)) this.ports.delete(k); continue; }
      if (P.holdT > 0) { P.holdT -= dt; continue; } // (retenu par un automate)
      if (!P.to || ((P.t += dt) < DRONE_PERIOD && !P.go)) continue;
      P.t = 0;
      const forced = P.go;
      P.go = false;
      const dest = this.byName(P.to);
      if (!dest || dest === k || !this.g.powered(k)) continue;
      const [q, r, y] = parse(k), box = containers.at(q, r, y);
      if (!box || this.busy(k) >= this.fleet(box)) continue;
      // une pile (pas les drones eux-mêmes), que la règle laisse passer
      const ok = (s) => s && s.id !== DRONE_ITEM && (!P.rule.trim() || matchRule(P.rule, s.id));
      // (assez à envoyer ? sauf si un automate le fait partir)
      if (P.min > 0 && !forced && box.slots.reduce((n, s) => n + (ok(s) ? s.n : 0), 0) < P.min) continue;
      const i = box.slots.findIndex(ok);
      if (i < 0) continue;
      const s = box.slots[i], n = Math.min(s.n, DRONE_LOAD);
      const items = [[s.id, n, s.w || 0]];
      s.n -= n;
      if (s.n <= 0) box.slots[i] = null;
      const { T, far } = this.travel(k, dest);
      this.flights.push({ id: ++this.uid, from: k, to: dest, items, t: 0, T, back: false, far });
      this.sent = true;
    }
  }
  // Un robot de maintenance part de la station k vers la machine m
  fix(k, m) {
    const d = this.pos(k).distanceTo(this.pos(m));
    this.flights.push({ id: ++this.uid, from: k, to: m, items: [], t: 0, T: Math.max(1.5, d / DRONE_V), back: false, far: false, fix: true });
    this.sent = true;
  }
  fixing(m) { return this.flights.some((f) => f.fix && f.to === m && !f.back); }
  // (chez l'hôte, chaque image) les vols avancent ; à l'arrivée : la livraison, puis le retour
  tick(dt) {
    if (this.remote) { for (const f of this.flights) f.t = Math.min(f.T, f.t + dt); return; }
    for (const f of this.flights) {
      f.t += dt;
      if (f.t < f.T) continue;
      if (f.fix && !f.back) { this.g.repair?.(f.to); f.back = true; f.t = 0; continue; } // (un robot de maintenance)
      if (!f.back) {
        const [q, r, y] = parse(f.to), box = this.g.isPort(f.to) ? this.g.containers.at(q, r, y) : null;
        f.items = f.items.map(([id, n, w]) => [id, box ? this.g.insert(box, makeSlot(id, n, w || undefined)) : n, w]).filter(([, n]) => n > 0);
        f.back = true; f.t = 0;
      } else {
        // (de retour : ce qu'il n'a pas pu livrer retourne dans son coffre ; sinon, tant pis)
        const [q, r, y] = parse(f.from), box = this.g.isPort(f.from) ? this.g.containers.at(q, r, y) : null;
        for (const [id, n, w] of f.items) if (box) this.g.insert(box, makeSlot(id, n, w || undefined));
        f.done = true;
      }
    }
    this.flights = this.flights.filter((f) => !f.done);
  }

  // ---------- Le dessin ----------
  model() {
    const g = new THREE.Group();
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.14, 0.42), new THREE.MeshLambertMaterial({ color: 0xe8eaec }));
    const band = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.04, 0.44), new THREE.MeshLambertMaterial({ color: 0xf0a020 }));
    g.add(body, band);
    const rotorMat = new THREE.MeshLambertMaterial({ color: 0x2a2d33 });
    g.userData.rotors = [];
    for (const [x, z] of [[-0.3, -0.3], [0.3, -0.3], [-0.3, 0.3], [0.3, 0.3]]) {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.04, 0.06), rotorMat);
      arm.position.set(x, 0.06, z);
      const rot = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.01, 0.05), rotorMat);
      rot.position.set(x, 0.1, z);
      g.add(arm, rot);
      g.userData.rotors.push(rot);
    }
    const crate = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.22, 0.26), new THREE.MeshLambertMaterial({ color: 0x9a6e40 }));
    crate.position.y = -0.2;
    g.add(crate);
    g.userData.crate = crate;
    return g;
  }
  render(eye) {
    const seen = new Set();
    for (const f of this.flights) {
      if (f.far) continue;
      const a = this.pos(f.back ? f.to : f.from), b = this.pos(f.back ? f.from : f.to);
      const u = Math.min(1, f.t / f.T), p = a.clone().lerp(b, u);
      p.y += Math.sin(u * Math.PI) * Math.min(12, 2 + a.distanceTo(b) * 0.15); // (en arc : il monte, puis redescend)
      if (eye && p.distanceTo(eye) > 160) continue;
      seen.add(f.id);
      let m = this.meshes.get(f.id);
      if (!m) { m = this.model(); if (f.fix) m.children[1].material.color.setHex(0x3cd05a); this.g.scene.add(m); this.meshes.set(f.id, m); }
      m.position.copy(p);
      m.rotation.y = Math.atan2(b.x - a.x, b.z - a.z);
      m.userData.crate.visible = !f.fix && (!f.back || f.items.length > 0);
      for (const r of m.userData.rotors) r.rotation.y += 0.9;
    }
    for (const [id, m] of this.meshes) if (!seen.has(id)) { this.g.scene.remove(m); this.meshes.delete(id); }
  }

  // ---------- Sauvegarde, en ligne ----------
  serialize() {
    return { ports: [...this.ports].map(([k, P]) => [k, P.name, P.to, P.rule, P.min || 0]), flights: this.flights.map((f) => [f.from, f.to, f.items, Math.round(f.t * 10) / 10, Math.round(f.T * 10) / 10, f.back ? 1 : 0, f.far ? 1 : 0, f.fix ? 1 : 0]) };
  }
  load(d) {
    this.clear();
    for (const e of d?.ports || []) if (Array.isArray(e) && typeof e[0] === 'string' && typeof e[1] === 'string') this.ports.set(e[0], { name: e[1].slice(0, 32), to: String(e[2] || '').slice(0, 32), rule: String(e[3] || '').slice(0, 200), t: 0, min: Math.max(0, Math.min(4096, +e[4] || 0)), holdT: 0, go: false });
    for (const e of d?.flights || []) {
      if (!Array.isArray(e) || typeof e[0] !== 'string' || typeof e[1] !== 'string' || !Array.isArray(e[2])) continue;
      const items = e[2].filter((x) => Array.isArray(x) && (BLOCKS[x[0]] || ITEMS[x[0]]) && x[1] > 0);
      this.flights.push({ id: ++this.uid, from: e[0], to: e[1], items, t: +e[3] || 0, T: Math.max(1, +e[4] || 1), back: !!e[5], far: !!e[6], fix: !!e[7] });
    }
  }
  // (hôte -> invités) les vols visibles
  state() { return this.flights.filter((f) => !f.far).map((f) => [f.id, f.from, f.to, Math.round(f.t * 10) / 10, Math.round(f.T * 10) / 10, f.back ? 1 : 0, f.items.length ? 1 : 0, f.fix ? 1 : 0]); }
  applyState(l) {
    if (!Array.isArray(l)) return;
    this.flights = l.filter((e) => Array.isArray(e) && typeof e[1] === 'string' && typeof e[2] === 'string').slice(0, 500)
      .map((e) => ({ id: e[0], from: e[1], to: e[2], t: +e[3] || 0, T: Math.max(1, +e[4] || 1), back: !!e[5], items: e[6] ? [[1, 1]] : [], far: false, fix: !!e[7] }));
  }
}
