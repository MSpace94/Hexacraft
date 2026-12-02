// Vrais modèles 3D des armes à main, seulement quand on les tient (voir held.js : Items.attach) :
// crosse, carcasse, canon, viseur, chargeur... (les icônes restent les dessins en hexagones).
// Repère du modèle : la poignée dans la main à l'origine, le canon vers -Z, le haut vers +Y,
// en blocs. sight : hauteur de la ligne de visée au-dessus de la main (pour viser au centre).
import * as THREE from 'three';

const C = {
  steel: 0x7a8194, mid: 0x5f6677, slate: 0x4c5262, dark: 0x1e2130, black: 0x15141f, top: 0x5a5880,
  wood: 0x7a5229, woodD: 0x4a2f22, woodL: 0x93632f, teal: 0x1b8eab, blue: 0x46668c,
  orange: 0xe8761c, orangeD: 0xb04a10, rust: 0x6b3418,
};
const GLOW = { cyan: 0x8ff0ff, white: 0xe4ffff, yellow: 0xffd447, flame: 0xff8a1e };

const mats = new Map();
const mat = (c, glow = false) => {
  const k = c + (glow ? 'g' : '');
  if (!mats.has(k)) mats.set(k, glow ? new THREE.MeshBasicMaterial({ color: c }) : new THREE.MeshLambertMaterial({ color: c }));
  return mats.get(k);
};

class Kit {
  constructor() { this.g = new THREE.Group(); }
  add(geo, c, p, rx = 0, glow = false) {
    const m = new THREE.Mesh(geo, mat(c, glow));
    m.position.set(...p);
    m.rotation.x = rx;
    m.castShadow = true;
    this.g.add(m);
    return m;
  }
  box(c, s, p, rx = 0, glow = false) { return this.add(new THREE.BoxGeometry(...s), c, p, rx, glow); }
  // cylindre couché le long de Z
  tube(c, r, len, p, glow = false, seg = 12) { return this.add(new THREE.CylinderGeometry(r, r, len, seg).rotateX(Math.PI / 2), c, p, 0, glow); }
}

const BUILD = {
  pistol(k) {
    k.box(C.wood, [0.05, 0.13, 0.068], [0, -0.045, 0.02], -0.28);
    k.box(C.woodL, [0.052, 0.06, 0.04], [0, -0.04, 0.02], -0.28);
    k.box(C.dark, [0.054, 0.032, 0.21], [0, 0.015, -0.055]);
    k.box(C.steel, [0.058, 0.058, 0.3], [0, 0.058, -0.085]);
    k.box(C.top, [0.06, 0.014, 0.3], [0, 0.092, -0.085]);
    k.box(C.slate, [0.06, 0.03, 0.06], [0, 0.06, -0.01]); // (les stries de la culasse)
    k.tube(C.black, 0.014, 0.03, [0, 0.055, -0.245]);
    k.box(C.black, [0.012, 0.01, 0.05], [0, -0.026, -0.06]);
    k.box(C.black, [0.012, 0.04, 0.012], [0, -0.01, -0.085]);
    k.box(C.black, [0.01, 0.018, 0.012], [0, 0.104, -0.225]);
    k.box(C.black, [0.012, 0.016, 0.012], [-0.015, 0.104, 0.05]);
    k.box(C.black, [0.012, 0.016, 0.012], [0.015, 0.104, 0.05]);
    return 0.105;
  },
  rifle(k) {
    k.box(C.dark, [0.048, 0.12, 0.062], [0, -0.045, 0.025], -0.3);
    k.box(C.steel, [0.07, 0.09, 0.32], [0, 0.05, -0.07]);
    k.box(C.top, [0.05, 0.02, 0.34], [0, 0.104, -0.07]);
    k.box(C.wood, [0.058, 0.1, 0.25], [0, 0.03, 0.21]);
    k.box(C.woodD, [0.06, 0.05, 0.25], [0, -0.005, 0.21]);
    k.box(C.black, [0.064, 0.125, 0.03], [0, 0.025, 0.345]);
    k.box(C.mid, [0.074, 0.074, 0.22], [0, 0.045, -0.34]);
    k.box(C.dark, [0.076, 0.012, 0.2], [0, 0.03, -0.34]);
    k.tube(C.black, 0.016, 0.24, [0, 0.06, -0.56]);
    k.tube(C.dark, 0.026, 0.06, [0, 0.06, -0.69]);
    k.box(C.black, [0.044, 0.15, 0.07], [0, -0.06, -0.15], 0.22);
    k.box(C.black, [0.012, 0.012, 0.06], [0, -0.007, -0.035]);
    // lunette
    k.box(C.black, [0.02, 0.04, 0.02], [0, 0.125, -0.02]);
    k.box(C.black, [0.02, 0.04, 0.02], [0, 0.125, -0.13]);
    k.tube(C.dark, 0.026, 0.2, [0, 0.16, -0.075]);
    k.tube(C.dark, 0.032, 0.04, [0, 0.16, -0.19]);
    k.tube(GLOW.cyan, 0.022, 0.004, [0, 0.16, -0.212], true);
    return 0.16;
  },
  rail(k) {
    k.box(C.dark, [0.05, 0.12, 0.064], [0, -0.045, 0.025], -0.3);
    k.box(C.wood, [0.06, 0.095, 0.22], [0, 0.035, 0.2]);
    k.box(C.woodD, [0.064, 0.12, 0.03], [0, 0.03, 0.315]);
    k.box(C.top, [0.08, 0.1, 0.48], [0, 0.06, -0.15]);
    k.box(C.slate, [0.082, 0.03, 0.48], [0, 0.02, -0.15]);
    // les bobines (elles brillent) et les ailettes
    for (const z of [-0.06, -0.2, -0.34]) {
      k.box(C.teal, [0.092, 0.07, 0.06], [0, 0.06, z]);
      k.box(GLOW.white, [0.094, 0.022, 0.03], [0, 0.06, z], 0, true);
      k.box(C.blue, [0.016, 0.04, 0.035], [0, 0.128, z]);
    }
    // les deux rails, ouverts au bout
    k.box(C.steel, [0.05, 0.02, 0.36], [0, 0.1, -0.56]);
    k.box(C.steel, [0.05, 0.02, 0.36], [0, 0.025, -0.56]);
    k.box(C.dark, [0.02, 0.06, 0.3], [0, 0.062, -0.53]);
    k.box(GLOW.cyan, [0.012, 0.03, 0.26], [0, 0.062, -0.55], 0, true);
    k.box(C.black, [0.012, 0.022, 0.012], [0, 0.12, -0.66]);
    k.box(C.black, [0.03, 0.02, 0.014], [0, 0.12, 0.06]);
    return 0.125;
  },
  energy(k) {
    k.box(C.slate, [0.058, 0.15, 0.072], [0, -0.06, 0.025], -0.15);
    k.box(C.dark, [0.06, 0.02, 0.074], [0, -0.13, 0.035], -0.15);
    k.box(C.mid, [0.084, 0.09, 0.3], [0, 0.05, -0.085]);
    k.box(C.black, [0.07, 0.026, 0.3], [0, 0.106, -0.085]);
    k.box(GLOW.cyan, [0.088, 0.016, 0.27], [0, 0.064, -0.095], 0, true);
    k.box(C.blue, [0.074, 0.074, 0.07], [0, 0.055, -0.27]);
    k.box(GLOW.white, [0.04, 0.04, 0.01], [0, 0.055, -0.307], 0, true);
    k.box(C.dark, [0.05, 0.035, 0.12], [0, -0.008, -0.15]);
    k.box(GLOW.cyan, [0.052, 0.012, 0.08], [0, -0.012, -0.15], 0, true);
    k.box(C.black, [0.012, 0.018, 0.012], [0, 0.126, -0.21]);
    return 0.125;
  },
  flame(k) {
    k.box(C.dark, [0.05, 0.12, 0.064], [0, -0.045, 0.02], -0.25);
    k.box(C.mid, [0.062, 0.06, 0.26], [0, 0.055, -0.08]);
    k.box(C.top, [0.064, 0.016, 0.26], [0, 0.09, -0.08]);
    k.box(C.dark, [0.05, 0.08, 0.14], [0, 0.04, 0.12]);
    // le réservoir sous le canon
    k.tube(C.orange, 0.065, 0.22, [0, -0.06, -0.2], false, 16);
    k.tube(C.orangeD, 0.068, 0.025, [0, -0.06, -0.09], false, 16);
    k.tube(C.orangeD, 0.068, 0.025, [0, -0.06, -0.31], false, 16);
    k.box(C.rust, [0.03, 0.03, 0.04], [0, 0.005, -0.2]);
    k.tube(C.top, 0.022, 0.32, [0, 0.055, -0.36]);
    k.tube(C.rust, 0.036, 0.06, [0, 0.055, -0.54]);
    // la veilleuse
    k.box(GLOW.flame, [0.028, 0.028, 0.03], [0, 0.015, -0.56], 0, true);
    k.box(GLOW.yellow, [0.014, 0.014, 0.02], [0, 0.015, -0.58], 0, true);
    return 0.1;
  },
};

// Nouveau modèle de l'arme `kind` (voir weapons.js : GUNS), ou null
export function gunModel(kind) {
  const b = BUILD[kind];
  if (!b) return null;
  const k = new Kit();
  k.g.userData.sight = b(k);
  k.g.userData.gun = kind;
  return k.g;
}
