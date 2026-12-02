// La soudure de joint : un outil de zone (voir doors.js pour ce qu'elle fait : un bloc soudé arrête
// l'air, même s'il ne ferme pas : câble, tuyau, levier, dalle...).
//  - clic droit sur un bloc : le premier coin de la zone ;
//  - clic droit sur un 2e bloc (du monde, ou du même objet collé) : tous les blocs de la zone entre
//    les deux sont soudés ; s'ils l'étaient déjà tous, la soudure est retirée. Deux fois le même
//    bloc : lui seul ;
//  - Maj + clic droit : annule le premier coin.
// La soudure ne se voit pas : seulement l'outil en main, qui entoure de bleu les blocs soudés
// proches, et d'un bleu plus vif la zone en cours de choix (comme la super colle).
import * as THREE from 'three';
import { CORNERS, hexToWorld } from './hex.js?v=1.2.0-mx5oyu98';
import { BLOCKS, AIR, isWater } from './blocks.js?v=1.2.0-mx5oyu98';

export const WELD_MAX = 32; // côté de la zone au plus (en cases ou en blocs de haut)
const NEAR = 40;            // soudures du monde montrées autour du joueur (en cases)
const key = (q, r, y) => q + ',' + r + ',' + y;

export class Welder {
  constructor(scene, world, structs, orbital) {
    this.scene = scene; this.world = world; this.structs = structs; this.orbital = orbital;
    this.first = null; // premier coin : { s, q, r, y } (s : l'objet collé, ou null pour le monde)
    this.meshes = [];
    this.sig = '';
    const mat = (color, opacity) => new THREE.MeshBasicMaterial({
      color, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide,
      polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    });
    this.mat = mat(0x2f8cff, 0.22);    // blocs soudés
    this.selMat = mat(0x5fd0ff, 0.45); // zone en cours de choix
  }

  get(s, q, r, y) { return s ? s.blocks.get(key(q, r, y)) || AIR : this.world.getBlock(q, r, y); }

  // Les blocs de la zone entre les coins a et b (null : trop grande)
  zone(s, a, b) {
    const lo = [0, 1, 2].map((i) => Math.min(a[i], b[i])), hi = [0, 1, 2].map((i) => Math.max(a[i], b[i]));
    if (hi.some((v, i) => v - lo[i] >= WELD_MAX)) return null;
    const out = [];
    for (let q = lo[0]; q <= hi[0]; q++) for (let r = lo[1]; r <= hi[1]; r++) for (let y = lo[2]; y <= hi[2]; y++) {
      const id = this.get(s, q, r, y);
      if (id !== AIR && BLOCKS[id] && !isWater(id)) out.push([q, r, y]);
    }
    return out;
  }

  // Clic droit sur le bloc (q, r, y) du monde ou de l'objet s : le message à montrer
  click(s, q, r, y, shift) {
    if (shift) {
      if (!this.first) return 'Soudure de joint : clic droit sur un bloc, puis sur un 2e : toute la zone entre les deux est soudée';
      this.first = null; this.sig = '';
      return 'Zone annulée';
    }
    if (!this.first) {
      this.first = { s, q, r, y }; this.sig = '';
      return 'Premier coin : clic droit sur le 2e coin de la zone (Maj + clic droit : annuler)';
    }
    const f = this.first;
    if (f.s !== s) return f.s ? 'Le 2e coin doit être sur le même objet collé que le premier' : 'Le 2e coin doit être dans le monde, comme le premier (Maj + clic droit : annuler)';
    const cells = this.zone(s, [f.q, f.r, f.y], [q, r, y]);
    if (!cells) return `Zone trop grande : ${WELD_MAX} blocs de côté au plus`;
    this.first = null; this.sig = '';
    if (!cells.length) return 'Rien à souder dans cette zone';
    const all = cells.every(([a, b, c]) => this.orbital.welded(key(a, b, c), s));
    for (const [a, b, c] of cells) this.orbital.setWeld(key(a, b, c), s, !all);
    // (en ligne, chez un invité : l'hôte soude pour de vrai ; c'est lui qui calcule l'air)
    if (this.orbital.remote) this.orbital.act({ op: 'weld', s: s ? s.id : null, k: cells.map(([a, b, c]) => key(a, b, c)), on: !all });
    const n = cells.length, bl = n > 1 ? n + ' blocs' : '1 bloc';
    return all ? `Soudure retirée (${bl})` : `${bl} soudé${n > 1 ? 's' : ''} : ${n > 1 ? 'ils arrêtent' : "il arrête"} l'air`;
  }

  // Chaque image : l'outil en main (active) ; aim : le bloc visé { s, q, r, y } ou null ; at : le joueur
  update(active, aim, at) {
    if (!active) { if (this.meshes.length) this.clear(); this.first = null; this.sig = ''; return; }
    if (this.first?.s && !this.structs.list.includes(this.first.s)) this.first = null; // (l'objet n'est plus là)
    const pq = Math.floor(at.q / 4), pr = Math.floor(at.r / 4);
    const f = this.first, a = aim && f && aim.s === f.s ? aim : null;
    const sig = [this.orbital.weldVer || 0, pq, pr, f ? [f.s?.id, f.q, f.r, f.y].join() : '', a ? [a.q, a.r, a.y].join() : '', this.structs.list.length].join('|');
    // (un objet dont le maillage a été refait a perdu son contour : on le refait aussi)
    if (sig === this.sig && this.meshes.every((m) => m.parent)) return;
    this.sig = sig;
    this.clear();
    // les blocs soudés du monde, autour du joueur
    const W = this.orbital.welds, near = [];
    for (const k of W) {
      const [q, r, y] = k.split(',').map(Number);
      if (Math.abs(q - at.q) <= NEAR && Math.abs(r - at.r) <= NEAR && Math.abs(y - at.y) <= NEAR && this.world.getBlock(q, r, y) !== AIR) near.push([q, r, y]);
    }
    this.add(near, null, this.mat);
    // ... et ceux des objets collés proches
    for (const s of this.structs.list) {
      const set = this.orbital.shipWelds.get(s.id);
      if (!set?.size || s.unloaded || s.pos.distanceTo(at.pos) > NEAR + s.radius) continue;
      this.add([...set].map((k) => k.split(',').map(Number)).filter(([q, r, y]) => s.blocks.has(key(q, r, y))), s, this.mat);
    }
    // la zone en cours de choix (jusqu'au bloc visé)
    if (f) {
      const b = a || f, cells = this.zone(f.s, [f.q, f.r, f.y], [b.q, b.r, b.y]);
      this.add(cells || [[f.q, f.r, f.y]], f.s, this.selMat, 1.06);
    }
  }

  // Un contour de prismes autour des cases (dans le monde, ou dans le repère de l'objet s)
  add(cells, s, mat, sc = 1.03) {
    if (!cells.length) return;
    const pos = [];
    const O = s ? { x: 0, y: 0, z: 0 } : (() => { const w = hexToWorld(cells[0][0], cells[0][1]); return { x: w.x, y: cells[0][2], z: w.z }; })();
    for (const [q, r, y] of cells) {
      const w = hexToWorld(q, r), cx = w.x - O.x, cz = w.z - O.z, yy = y - O.y;
      const y0 = yy - 0.02, y1 = yy + 1.02;
      for (let i = 0; i < 6; i++) {
        const [ax, az] = CORNERS[i], [bx, bz] = CORNERS[(i + 1) % 6];
        const A = [cx + ax * sc, cz + az * sc], B = [cx + bx * sc, cz + bz * sc];
        pos.push(A[0], y0, A[1], B[0], y0, B[1], B[0], y1, B[1], A[0], y0, A[1], B[0], y1, B[1], A[0], y1, A[1]);
        pos.push(cx, y1, cz, A[0], y1, A[1], B[0], y1, B[1]);
        pos.push(cx, y0, cz, B[0], y0, B[1], A[0], y0, A[1]);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    const m = new THREE.Mesh(g, mat);
    m.renderOrder = 2;
    if (s) s.group.add(m);
    else { m.position.set(O.x, O.y, O.z); this.scene.add(m); }
    this.meshes.push(m);
  }

  clear() {
    for (const m of this.meshes) { m.parent?.remove(m); m.geometry.dispose(); }
    this.meshes = [];
  }
}
