// La recherche scientifique (en survie) : un arbre de technologies. Presque toutes les recettes
// d'établi demandent une ou plusieurs technologies, découvertes au Laboratoire : on y choisit une
// technologie, on y dépose ses échantillons (des objets à analyser, de plus en plus rares), puis le
// laboratoire travaille (trois fois plus vite branché au réseau électrique).
//
// Quelles recettes demandent quoi : calculé tout seul (voir assign) d'après
//  - ce que la recette donne : son onglet de l'inventaire (électricité, mécanique, industrie,
//    train, espace, PC…, voir invcats.js), ou sa technologie à lui (tech: dans blocks.js) ;
//  - ses ingrédients : leurs matériaux (le fer : Métallurgie, l'acier : Industrie lourde…),
//    et la technologie des objets fabriqués qu'elle utilise.
// Le bois, la pierre, la laine, la nourriture… restent libres. En créatif et dans les tutoriels :
// tout est découvert.
import { BLOCKS, ITEMS } from './blocks.js?v=1.2.0-mx5oyu98';
import { invCategory } from './invcats.js?v=1.2.0-mx5oyu98';
import { METAL } from './metals.js?v=1.2.0-mx5oyu98';

// ---------- L'arbre ----------
// cout : les échantillons [objet, nombre] ; temps : secondes sans courant (branché : 3 fois moins)
export const TECHS = [
  { id: 'metal', nom: 'Métallurgie', icone: 122, req: [], cout: [[60, 8], [104, 8]], temps: 45,
    desc: 'Travailler le fer, le cuivre, l\'aluminium et le plomb : outils et armures en métal, seaux, rails, portes en fer…' },
  { id: 'mecanique', nom: 'Mécanique', icone: 279, req: ['metal'], cout: [[122, 16], [110, 16]], temps: 90,
    desc: 'Pistons, engrenages, objets physiques et collés, cordes, hélices.' },
  { id: 'voltite', nom: 'Voltite et circuits', icone: 311, req: ['metal'], cout: [[132, 12], [122, 8]], temps: 90,
    desc: 'Fils de voltite, logique, leviers, lampes, répéteurs, circuits intégrés (quartz et silicium).' },
  { id: 'electricite', nom: 'Électricité', icone: 3807, req: ['voltite', 'industrie'], cout: [[4164, 16], [123, 8], [4169, 4]], temps: 150,
    desc: 'Le réseau électrique (chaudières, dynamos, éoliennes, câbles, batteries) et les machines : concasseur, haut fourneau, laminoir, foreuses, presses, scie, assembleur.' },
  { id: 'trains', nom: 'Chemin de fer', icone: 17, req: ['mecanique'], cout: [[122, 24], [5, 16], [104, 16]], temps: 150,
    desc: 'Rails, wagons, locomotives et toutes leurs pièces.' },
  { id: 'industrie', nom: 'Industrie lourde', icone: 245, req: ['metal', 'mecanique'], cout: [[122, 48], [104, 32], [4165, 12]], temps: 240,
    desc: 'L\'acier, les tapis roulants, les bras de transfert, les quais, les entonnoirs, les arbres de transmission, les briques réfractaires.' },
  { id: 'optique', nom: 'Optique et science', icone: 3942, req: ['voltite'], cout: [[40, 16], [123, 8], [4166, 4]], temps: 180,
    desc: 'Appareil photo, scanner, microscope, télescopes, verre renforcé.' },
  { id: 'armement', nom: 'Armement', icone: 26, req: ['industrie'], cout: [[245, 16], [26, 4], [70, 8]], temps: 240,
    desc: 'Armes à feu, munitions, canons, tourelles, explosifs puissants, blindages.' },
  { id: 'liquides', nom: 'Chimie et liquides', icone: 3955, req: ['industrie'], cout: [[245, 12], [70, 12], [40, 16]], temps: 240,
    desc: 'Tuyaux, réservoirs, pompes, raffinerie, pétrole, carburants et machines à liquides.' },
  { id: 'rares', nom: 'Métaux rares', icone: 130, req: ['industrie'], cout: [[83, 8], [85, 8], [640, 8]], temps: 300,
    desc: 'Platine, tungstène, fluorite, cramoisite, titane, iridium, gallium, uranium, gravitite, diamant.' },
  { id: 'informatique', nom: 'Informatique', icone: 4167, req: ['electricite', 'rares'], cout: [[311, 16], [4167, 8], [4166, 8]], temps: 300,
    desc: 'Ordinateurs, pièces de PC, écrans et commandes programmables.' },
  { id: 'energie', nom: 'Énergie avancée', icone: 4760, req: ['electricite', 'rares'], cout: [[4171, 8], [4170, 8], [3807, 2]], temps: 360,
    desc: 'Grandes batteries, panneaux solaires MK.2 et MK.3, centrales avancées.' },
  { id: 'automatisation', nom: 'Automatisation', icone: 4548, req: ['informatique', 'industrie'], cout: [[311, 24], [245, 24], [3855, 16]], temps: 420,
    desc: 'Robots, trieurs et filtres programmables, drones de logistique.' },
  { id: 'fusees', nom: 'Astronautique', icone: 3964, req: ['liquides', 'rares'], cout: [[131, 16], [130, 12], [4171, 8]], temps: 480,
    desc: 'Fusées : tuyères, réacteurs, réservoirs, poste de pilotage, combinaisons spatiales.' },
  { id: 'station', nom: 'Stations orbitales', icone: 3986, req: ['fusees', 'energie'], cout: [[4174, 8], [4172, 6], [3807, 4]], temps: 600,
    desc: 'Noyau de station, oxygène, gravité, ports d\'amarrage, cargos, drones de minage, modules, satellites.' },
  { id: 'nedro', nom: 'Nédrolytium', icone: 3962, req: ['rares'], cout: [[3851, 6], [3852, 5], [3853, 4], [3854, 3]], temps: 600,
    desc: 'Le métal du Traveler-98 : creuset, lingots et réacteurs au nédrolytium.' },
  { id: 'dim7', nom: '7ème dimension', icone: 4612, req: ['nedro', 'station'], cout: [[4612, 4], [3962, 8]], temps: 900,
    desc: 'La forge dimensionnelle et le moteur de 7ème dimension.' },
];
export const TECH = Object.fromEntries(TECHS.map((t) => [t.id, t]));
// (tous les ancêtres d'une technologie)
const ANC = new Map();
const ancestors = (id) => {
  if (ANC.has(id)) return ANC.get(id);
  const s = new Set();
  for (const r of TECH[id]?.req || []) { s.add(r); for (const a of ancestors(r)) s.add(a); }
  ANC.set(id, s);
  return s;
};
// la profondeur dans l'arbre (la colonne de l'écran)
export const depthOf = (id) => (TECH[id]?.req.length ? 1 + Math.max(...TECH[id].req.map(depthOf)) : 0);

// ---------- Ce qu'il faut pour chaque recette ----------
// les matériaux : un objet -> sa technologie
const M = (k) => METAL[k]?.product;
const MATERIAL = new Map([
  ...[122, 62, 615, 264, 325, 3850, 4197, 625, M('cuivre'), M('aluminium'), M('plomb'), M('magnetite')].map((i) => [i, 'metal']),
  ...[123, 132, 63, M('quartz'), M('silicium')].map((i) => [i, 'voltite']),
  ...[245, 246, 462, 3811].map((i) => [i, 'industrie']),
  ...[130, 131, 644, 645, 133, 4087, 3851, 3852, 3853, 3854, M('gallium'), M('titane'), M('iridium'), M('uranite'), M('gravitite'), M('diamant')].map((i) => [i, 'rares']),
  ...[3962, 3953, 3958].map((i) => [i, 'nedro']),
  [4612, 'dim7'],
].filter(([i]) => i));
// quelques objets à part (le reste : d'après leur onglet de l'inventaire)
const BYID = new Map([
  ...[267, 268, 269, 270, 271, 272, 273, 274, 275, 276, 277, 278, 4593, 4594, 4599].map((i) => [i, 'informatique']),
  ...[3942, 4188, 4620].map((i) => [i, 'optique']),
  ...[4548, 4549].map((i) => [i, 'automatisation']),
  ...[4760, 4761, 4762, 4763].map((i) => [i, 'energie']),
  [26, null], // (la TNT simple reste libre)
]);
// ce que donne une recette -> sa technologie
function outputTech(id) {
  const d = BLOCKS[id] || ITEMS[id];
  if (!d) return null;
  if (d.tech !== undefined) return d.tech || null; // (choisie : blocks.js ; null : libre)
  if (BYID.has(id)) return BYID.get(id);
  if (MATERIAL.has(id)) return MATERIAL.get(id);
  const [cat, sub] = invCategory(id) || [];
  if (cat === 'elec') return 'voltite';
  if (cat === 'mech') return 'mecanique';
  if (cat === 'ind') return sub === 2 || sub === 3 ? 'electricite' : sub === 4 || sub === 6 ? 'industrie' : sub === 5 ? 'liquides' : null;
  if (cat === 'train') return 'trains';
  if (cat === 'space') return sub === 4 ? 'station' : sub === 0 ? null : 'fusees';
  if (cat === 'pc') return 'informatique';
  if (cat === 'tools' && sub >= 30 && sub < 40) return 'armement';
  return null;
}
// garde les plus avancées d'un ensemble (leurs ancêtres sont sous-entendus)
function reduce(set) {
  const out = [...set].filter((t) => TECH[t]);
  return out.filter((t) => !out.some((u) => u !== t && ancestors(u).has(t)));
}
let assigned = false;
let techOfItem = new Map();
// les technologies qu'il faut pour fabriquer un objet (la recette la moins exigeante)
export const techsOfItem = (id) => techOfItem.get(id) || (MATERIAL.has(id) ? [MATERIAL.get(id)] : []);
// Calcule rec.techs pour toutes les recettes (au premier besoin : les onglets de l'inventaire
// connaissent alors tous les objets)
export function assign(RECIPES) {
  if (assigned) return;
  assigned = true;
  const itemT = new Map(); // objet fabriqué -> ses technologies (la recette qui en demande le moins)
  for (let pass = 0; pass < 6; pass++) {
    let changed = false;
    for (const rec of RECIPES) {
      const s = new Set();
      const o = outputTech(rec.out[0]);
      if (o) s.add(o);
      for (const v of Object.values(rec.k)) {
        if (MATERIAL.has(v)) s.add(MATERIAL.get(v));
        for (const t of itemT.get(v) || []) s.add(t);
      }
      const T = reduce(s);
      rec.techs = T;
      const id = rec.out[0];
      if (MATERIAL.has(id)) continue;
      const cur = itemT.get(id);
      if (!cur || T.length < cur.length || (T.length === cur.length && T.join() !== cur.join() && depth(T) < depth(cur))) { itemT.set(id, T); changed = true; }
    }
    if (!changed) break;
  }
  // ce que débloque chaque technologie
  for (const t of TECHS) t.unlocks = [];
  for (const [id, T] of itemT) for (const t of T) TECH[t].unlocks.push(id);
  for (const id of MATERIAL.keys()) if (RECIPES.some((r) => r.out[0] === id)) TECH[MATERIAL.get(id)].unlocks.push(id);
  techOfItem = itemT;
}
const depth = (T) => T.reduce((m, t) => Math.max(m, depthOf(t)), 0);

// ---------- L'état : ce qui est découvert, ce que font les laboratoires ----------
export class Research {
  constructor() {
    this.done = new Set();
    this.labs = new Map(); // clé du laboratoire 'q,r,y' -> { tech, paid: { objet: n }, t }
    this.all = true;       // (créatif, tutoriel : tout est découvert)
    this.onChange = null;  // (main.js : l'envoyer aux invités, rafraîchir l'écran)
    this.onDone = null;    // (main.js : annoncer une découverte)
  }
  reset(all) { this.done.clear(); this.labs.clear(); this.all = !!all; }
  has(id) { return this.all || this.done.has(id); }
  ok(techs) { return this.all || !techs?.length || techs.every((t) => this.done.has(t)); }
  // les prérequis sont tous découverts ?
  available(id) { return !this.done.has(id) && (TECH[id]?.req || []).every((r) => this.done.has(r)); }
  serialize() { return { done: [...this.done], labs: [...this.labs].map(([k, L]) => [k, L.tech, L.paid, Math.round(L.t * 10) / 10]) }; }
  load(d) {
    this.done = new Set(Array.isArray(d?.done) ? d.done.filter((t) => TECH[t]) : []);
    this.labs = new Map();
    for (const e of Array.isArray(d?.labs) ? d.labs : []) {
      if (!Array.isArray(e) || typeof e[0] !== 'string' || !TECH[e[1]]) continue;
      const paid = {};
      for (const [k, v] of Object.entries(e[2] || {})) if (Number.isFinite(+v) && +v > 0) paid[k] = Math.floor(+v);
      this.labs.set(e[0], { tech: e[1], paid, t: Number.isFinite(e[3]) ? e[3] : 0 });
    }
  }
  // un monde d'avant la recherche : ce qu'on sait déjà fabriquer (ce qu'on a) compte comme découvert
  grantFor(ids, RECIPES) {
    assign(RECIPES);
    const want = new Set(ids);
    for (const rec of RECIPES) if (want.has(rec.out[0])) for (const t of rec.techs) { this.done.add(t); for (const a of ancestors(t)) this.done.add(a); }
  }
  lab(k) { return this.labs.get(k) || null; }
  // choisir la technologie d'un laboratoire (les échantillons déjà déposés pour une autre sont rendus : -> liste)
  pick(k, tech) {
    if (!TECH[tech] || !this.available(tech)) return [];
    const L = this.labs.get(k);
    if (L?.tech === tech) return [];
    const back = L ? Object.entries(L.paid).map(([id, n]) => [+id, n]) : [];
    this.labs.set(k, { tech, paid: {}, t: 0 });
    this.onChange?.();
    return back;
  }
  // ce qui manque encore : [[objet, n]]
  missing(k) {
    const L = this.labs.get(k);
    if (!L) return [];
    return TECH[L.tech].cout.map(([id, n]) => [id, n - (L.paid[id] || 0)]).filter(([, n]) => n > 0);
  }
  // déposer des échantillons ([[objet, n]]) ; -> ce qui a servi
  give(k, items) {
    const L = this.labs.get(k);
    if (!L) return [];
    const used = [];
    for (const [id, n] of items) {
      const need = (TECH[L.tech].cout.find((c) => c[0] === id)?.[1] || 0) - (L.paid[id] || 0);
      const t = Math.min(need, n);
      if (t > 0) { L.paid[id] = (L.paid[id] || 0) + t; used.push([id, t]); }
    }
    if (used.length) this.onChange?.();
    return used;
  }
  // le laboratoire retiré : ses échantillons (pour les rendre)
  remove(k) {
    const L = this.labs.get(k);
    if (!L) return [];
    this.labs.delete(k);
    this.onChange?.();
    return Object.entries(L.paid).map(([id, n]) => [+id, n]);
  }
  // un pas du laboratoire k (ratio : la part de courant qu'il reçoit, 0 sans réseau) ; -> travaille-t-il ?
  tick(k, dt, ratio) {
    const L = this.labs.get(k);
    if (!L || this.missing(k).length) return false;
    const T = TECH[L.tech];
    if (this.done.has(L.tech)) { this.labs.delete(k); this.onChange?.(); return false; }
    L.t += dt * (1 + 2 * Math.max(0, Math.min(1, ratio || 0)));
    if (L.t >= T.temps) {
      this.done.add(L.tech);
      this.labs.delete(k);
      // (les autres laboratoires sur la même technologie : leurs échantillons restent, ils en choisiront une autre)
      this.onChange?.();
      this.onDone?.(T);
    }
    return true;
  }
  // l'avancement d'un laboratoire (0..1)
  progress(k) { const L = this.labs.get(k); return L ? Math.min(1, L.t / TECH[L.tech].temps) : 0; }
}
