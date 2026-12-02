// Les blocs de commande, comme dans Minecraft (voir blocks.js, CMD_BLOCK) : chacun garde une commande
// (/setblock, /fill, /say, /scoreboard, /tp, /time...), lancée depuis sa position (~, @p : le joueur
// le plus proche du bloc). 20 fois par seconde (un « tick ») :
//  - impulsion (jaune) : une fois, quand il reçoit du courant (ou dès qu'on le règle sur
//    « Toujours actif ») ;
//  - répétition (violet) : à chaque tick, tant qu'il reçoit du courant (ou toujours actif) ;
//  - chaîne (rouge) : quand le bloc de commande qui pointe vers lui vient de s'exécuter (s'il
//    est toujours actif, ou alimenté). La chaîne continue de bloc en bloc, dans le sens de leurs
//    flèches ; un bloc de chaîne qui n'est pas actif l'arrête.
//  - conditionnel (flèche creuse) : il ne lance sa commande que si le bloc derrière lui (d'où
//    vient sa flèche) a réussi la sienne.
// Ils marchent pareil sur un objet collé (le courant de l'objet, voir structs.poweredAt ; la
// position de la commande suit l'objet). Seul l'hôte les fait tourner.
// Les réglages : { c: commande, a: toujours actif (0/1), o: le dernier résultat, s: réussie (0/1),
// w: actif au tick d'avant (impulsion) }, rangés par case ("q,r,y") : this.data pour le monde,
// s.cmd pour un objet (sauvegardé avec lui).
import * as THREE from 'three';
import { hexToWorld } from './hex.js?v=1.2.0-mx5oyu98';
import { BLOCKS, CMD_CHAIN, CMD_REPEAT, CMD_IMPULSE, cmdStep } from './blocks.js?v=1.2.0-mx5oyu98';

export const TICK = 0.05;          // 20 ticks par seconde
const CHAIN_MAX = 65536;           // (comme la règle maxCommandChainLength de Minecraft)
const PER_TICK = 4096;             // commandes au plus par tick (une boucle de chaînes ne fige pas le jeu)
const key = (q, r, y) => q + ',' + r + ',' + y;
const parse = (k) => k.split(',').map(Number);
const _v = new THREE.Vector3();

export class CommandBlocks {
  // g : { world, structs, circuits, run(text, src) -> { ok, out }, live() : vrai chez l'hôte }
  constructor(g) {
    this.g = g;
    this.data = new Map();
    this.acc = 0;
  }

  get(s, k) { return s ? s.blocks.get(k) || 0 : this.g.world.getBlock(...parse(k)); }
  // Les réglages du bloc (créés au besoin : une chaîne est toujours active au départ)
  dataAt(s, k, make = true) {
    const m = s ? (s.cmd ||= new Map()) : this.data;
    let d = m.get(k);
    if (!d && make) {
      const B = BLOCKS[this.get(s, k)]?.cmd;
      d = { c: '', a: B?.kind === CMD_CHAIN ? 1 : 0, o: '', s: 0, w: 0 };
      m.set(k, d);
    }
    return d;
  }
  powered(s, k) {
    const [q, r, y] = parse(k);
    return s ? this.g.structs.poweredAt(s, q, r, y) : this.g.circuits.powered(q, r, y);
  }
  // D'où part la commande : le centre du bloc, dans le monde
  source(s, k) {
    const [q, r, y] = parse(k), c = hexToWorld(q, r);
    const pos = s ? this.g.structs.toWorld(s, _v.set(c.x, y + 0.5, c.z), new THREE.Vector3()) : new THREE.Vector3(c.x, y + 0.5, c.z);
    return { name: '@', pos, yaw: 0, pitch: 0, mode: null, block: true };
  }

  update(dt) {
    if (!this.g.live()) { this.acc = 0; return; }
    this.acc = Math.min(this.acc + dt, TICK * 4);
    while (this.acc >= TICK) { this.acc -= TICK; this.tick(); }
  }

  tick() {
    this.budget = PER_TICK;
    const { world, structs } = this.g;
    for (const [k, d] of [...this.data]) {
      const [q, r] = parse(k);
      if (world.isLoaded?.(q, r) === false) continue; // (un morceau du monde pas chargé : il attend)
      const id = this.get(null, k);
      if (!BLOCKS[id]?.cmd) { this.data.delete(k); continue; }
      this.step(null, k, BLOCKS[id].cmd, d);
    }
    for (const s of structs.list) {
      if (!s.cmd?.size || s.unloaded) continue;
      for (const [k, d] of [...s.cmd]) {
        const id = s.blocks.get(k);
        if (!BLOCKS[id]?.cmd) { s.cmd.delete(k); continue; }
        this.step(s, k, BLOCKS[id].cmd, d);
      }
    }
  }

  step(s, k, B, d) {
    if (B.kind === CMD_CHAIN) return;
    const on = !!d.a || this.powered(s, k);
    if (B.kind === CMD_REPEAT) { if (on) this.fire(s, k); }
    else if (B.kind === CMD_IMPULSE) { if (on && !d.w) this.fire(s, k); }
    d.w = on ? 1 : 0;
  }

  // Le bloc k s'exécute, puis la chaîne qu'il commence
  fire(s, k) {
    const seen = new Set();
    let cur = k;
    for (let n = 0; n < CHAIN_MAX && this.budget > 0; n++) {
      const B = BLOCKS[this.get(s, cur)]?.cmd;
      if (!B || seen.has(cur)) break;
      const d = this.dataAt(s, cur);
      if (n > 0 && (B.kind !== CMD_CHAIN || !(d.a || this.powered(s, cur)))) break;
      seen.add(cur);
      this.exec(s, cur, B, d);
      const [q, r, y] = parse(cur), [dq, dr, dy] = cmdStep(B.dir);
      cur = key(q + dq, r + dr, y + dy);
    }
  }

  exec(s, k, B, d) {
    this.budget--;
    if (B.cond) {
      // (le bloc derrière : celui d'où vient sa flèche)
      const [q, r, y] = parse(k), [dq, dr, dy] = cmdStep(B.dir), bk = key(q - dq, r - dr, y - dy);
      const back = BLOCKS[this.get(s, bk)]?.cmd ? this.dataAt(s, bk, false) : null;
      if (!back?.s) { d.s = 0; return; }
    }
    const text = (d.c || '').trim();
    if (!text) { d.s = 0; d.o = ''; return; }
    const res = this.g.run(text, this.source(s, k));
    d.s = res.ok ? 1 : 0;
    d.o = String(res.out || '').slice(0, 300);
  }

  // Réglage (fenêtre du bloc, voir main.js) : la commande, toujours actif ; un bloc d'impulsion réglé
  // sur « toujours actif » s'exécute au tick suivant (w : il n'était pas actif)
  set(s, k, c, a) {
    const d = this.dataAt(s, k);
    d.c = String(c || '').slice(0, 32500);
    if (!!a !== !!d.a) d.w = 0;
    d.a = a ? 1 : 0;
    return d;
  }

  // ---------- Sauvegarde ----------
  static pack(m) { return [...m].map(([k, d]) => [k, d.c, d.a ? 1 : 0, d.o || '', d.s ? 1 : 0]); }
  static unpack(list) {
    const m = new Map();
    for (const e of Array.isArray(list) ? list : []) {
      if (!Array.isArray(e) || typeof e[0] !== 'string' || typeof e[1] !== 'string') continue;
      m.set(e[0], { c: e[1].slice(0, 32500), a: e[2] ? 1 : 0, o: typeof e[3] === 'string' ? e[3] : '', s: e[4] ? 1 : 0, w: e[2] ? 1 : 0 });
    }
    return m;
  }
  serialize() { return CommandBlocks.pack(this.data); }
  load(list) { this.data = CommandBlocks.unpack(list); this.acc = 0; }
}
