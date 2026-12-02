// Les règles des filtres et trieurs programmables (voir industry.js, progui.js) : quels objets
// passent. Une règle est une liste de termes séparés par des virgules :
//   fer             tout ce dont le nom contient « fer » (lingot de fer, minerai de fer, pioche en fer…)
//   =Lingot de fer  exactement cet objet
//   #122            l'objet numéro 122
//   minerais, lingots, poussières, bois, nourriture, combustibles, outils, blocs, objets : une famille
//   * ou tout       n'importe quoi
//   !charbon        sauf le charbon (les termes en ! retirent)
// Exemples : « minerais » ; « lingots, !fer » ; « bois, charbon » ; « =Acier ».
import { BLOCKS, ITEMS } from './blocks.js?v=1.2.0-mx5oyu98';
import { ORES, FUEL } from './containers.js?v=1.2.0-mx5oyu98';

export const RULE_MAX = 200;
const plain = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim();
const nameOf = (id) => (BLOCKS[id] || ITEMS[id])?.name || '';
const FAMILIES = {
  minerais: (id, n) => ORES.has(id) || n.startsWith('minerai'),
  lingots: (id, n) => n.startsWith('lingot') || n.includes(' lingot'),
  poussieres: (id, n) => n.startsWith('poussiere'),
  bois: (id, n) => /^(buche|planches?|baton|dalle de (chene|bouleau|chataignier|tilleul))/.test(n),
  nourriture: (id) => !!ITEMS[id]?.food || !!BLOCKS[id]?.food,
  combustibles: (id) => !!FUEL[id],
  outils: (id) => !!ITEMS[id]?.tool || !!ITEMS[id]?.damage,
  blocs: (id) => !!BLOCKS[id],
  objets: (id) => !BLOCKS[id] && !!ITEMS[id],
};
FAMILIES.minerai = FAMILIES.minerais; FAMILIES.lingot = FAMILIES.lingots; FAMILIES.poussiere = FAMILIES.poussieres;
FAMILIES.combustible = FAMILIES.combustibles; FAMILIES.outil = FAMILIES.outils; FAMILIES.bloc = FAMILIES.blocs; FAMILIES.objet = FAMILIES.objets;
export const FAMILY_NAMES = ['minerais', 'lingots', 'poussières', 'bois', 'nourriture', 'combustibles', 'outils', 'blocs', 'objets'];

// (les règles déjà lues)
const CACHE = new Map();
function parse(rule) {
  let p = CACHE.get(rule);
  if (p) return p;
  const pos = [], neg = [];
  for (let t of String(rule).split(/[,;]/)) {
    t = t.trim();
    if (!t) continue;
    const no = t.startsWith('!');
    if (no) t = t.slice(1).trim();
    if (!t) continue;
    let m;
    if (t === '*' || plain(t) === 'tout') m = () => true;
    else if (/^#\d+$/.test(t)) { const want = +t.slice(1); m = (id) => id === want; }
    else if (t.startsWith('=')) { const want = plain(t.slice(1)); m = (id, n) => n === want; }
    else if (FAMILIES[plain(t)]) m = FAMILIES[plain(t)];
    else { const want = plain(t); m = (id, n) => n.includes(want); }
    (no ? neg : pos).push(m);
  }
  p = { pos, neg };
  if (CACHE.size > 500) CACHE.clear();
  CACHE.set(rule, p);
  return p;
}

// L'objet id passe-t-il la règle ? (une règle vide : rien ne passe)
export function matchRule(rule, id) {
  const p = parse(rule);
  if (!p.pos.length && !p.neg.length) return false;
  const n = plain(nameOf(id));
  if (p.neg.some((m) => m(id, n))) return false;
  return !p.pos.length || p.pos.some((m) => m(id, n));
}

export const cleanRule = (s) => String(s || '').replace(/[\r\n]+/g, ' ').slice(0, RULE_MAX).trim();
