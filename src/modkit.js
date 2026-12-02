// Les aides du créateur de mods (modsui.js), pour qu'un joueur arrive à faire un mod qui marche :
// - des textures toutes faites (pierre, minerai, planches, briques, métal, cristal, lampe, machine)
//   et des icônes (lingot, gemme, outils, épée, nourriture, poudre, casque, pièce), à sa couleur ;
// - des modèles de contenus, seuls ou en pack (un métal complet : minerai, lingot, bloc, outils…) ;
// - des formes de recettes (pioche, épée, bloc 3 × 3…) ;
// - la vérification du mod : ce qui ne marchera pas, ce qu'on ne pourra pas obtenir en survie.
// Rien que des données : un mod ne contient jamais de code.
import { newGrid, GRID, kindOf, hexRgb } from './hexpaint.js?v=1.2.0-mx5oyu98';
import { slugify } from './mods.js?v=1.2.0-mx5oyu98';

// ---------- Les couleurs ----------
const clamp = (x) => Math.max(0, Math.min(255, Math.round(x)));
const toHex = (rgb) => '#' + rgb.map((x) => clamp(x).toString(16).padStart(2, '0')).join('');
// plus clair (k > 0) ou plus sombre (k < 0)
export const shade = (hex, k) => toHex(hexRgb(hex).map((x) => (k >= 0 ? x + (255 - x) * k : x * (1 + k))));
const rnd = (s) => { let h = s | 0; return () => { h = Math.imul(h ^ (h >>> 15), 2246822507) + 0x9e3779b9 | 0; h = Math.imul(h ^ (h >>> 13), 3266489909); return ((h ^= h >>> 16) >>> 0) / 4294967296; }; };

// ---------- Les textures des faces de bloc (16 × 18) ----------
export const PATTERNS = {
  uni: 'Uni',
  pierre: 'Pierre',
  minerai: 'Minerai (taches sur la pierre)',
  planches: 'Planches',
  briques: 'Briques',
  metal: 'Plaque de métal',
  cristal: 'Cristal',
  lampe: 'Lampe',
  machine: 'Machine',
};
export function patternGrid(face, kind, color = '#8a8f99', seed = 1) {
  const g = newGrid(face, color), { cols, rows } = g, R = rnd(seed * 7919 + 13);
  const set = (c, r, v) => { if (c >= 0 && r >= 0 && c < cols && r < rows) g.cells[r * cols + c] = v; };
  const all = (f) => { for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) set(c, r, f(c, r)); };
  const dark = shade(color, -0.25), darker = shade(color, -0.45), light = shade(color, 0.22), lighter = shade(color, 0.45);
  if (kind === 'pierre' || kind === 'minerai') {
    const base = kind === 'minerai' ? '#7d8189' : color;
    const tones = [shade(base, -0.12), base, base, shade(base, 0.1)];
    all(() => tones[Math.floor(R() * tones.length)]);
    for (let i = 0; i < 7; i++) { const c = Math.floor(R() * cols), r = Math.floor(R() * rows); set(c, r, shade(base, -0.3)); set(c + 1, r, shade(base, -0.22)); }
    if (kind === 'minerai') for (let i = 0; i < 6; i++) {
      const c = 1 + Math.floor(R() * (cols - 3)), r = 1 + Math.floor(R() * (rows - 3));
      set(c, r, color); set(c + 1, r, dark); set(c, r + 1, dark); set(c + 1, r + 1, color);
      if (R() < 0.6) set(c, r - 1 + (R() < 0.5 ? 0 : 2), light);
    }
  } else if (kind === 'planches') {
    all((c, r) => {
      const plank = Math.floor(r / 4.5), y = r - Math.round(plank * 4.5);
      if (y === 0 && r > 0) return darker;
      const seam = (c + plank * 7) % 16 === 0;
      return seam ? dark : R() < 0.15 ? shade(color, -0.1) : R() < 0.1 ? light : color;
    });
  } else if (kind === 'briques') {
    all((c, r) => {
      const row = Math.floor(r / 3), y = r % 3, off = row % 2 ? 2 : 0;
      if (y === 2 || (c + off) % 5 === 0) return '#b8b2a8';
      return R() < 0.2 ? dark : R() < 0.1 ? light : color;
    });
  } else if (kind === 'metal') {
    all((c, r) => (r === 0 || c === 0 ? lighter : r === rows - 1 || c === cols - 1 ? darker : r === 1 || c === 1 ? light : r === rows - 2 || c === cols - 2 ? dark : R() < 0.08 ? shade(color, 0.08) : color));
    for (const [c, r] of [[3, 3], [cols - 4, 3], [3, rows - 4], [cols - 4, rows - 4]]) { set(c, r, lighter); set(c + 1, r, darker); }
  } else if (kind === 'cristal') {
    all((c, r) => { const d = (c + r) % 6, e = (c - r + 60) % 7; return d === 0 ? lighter : e === 0 ? darker : d < 3 ? light : color; });
  } else if (kind === 'lampe') {
    all((c, r) => {
      if (r < 2 || r > rows - 3 || c < 2 || c > cols - 3) return (r + c) % 2 ? '#3a3a3e' : '#4a4a50';
      const dx = (c - cols / 2 + 0.5) / (cols / 2), dy = (r - rows / 2 + 0.5) / (rows / 2), d = Math.hypot(dx, dy);
      return d < 0.35 ? '#fffbe8' : d < 0.65 ? lighter : light;
    });
  } else if (kind === 'machine') {
    all((c, r) => (r === 0 || r === rows - 1 || c === 0 || c === cols - 1 ? '#3a3e44' : R() < 0.08 ? '#8a9098' : '#767c84'));
    for (let r = 4; r < rows - 4; r++) for (let c = 3; c < cols - 3; c++) set(c, r, r === 4 || c === 3 ? '#2a2e33' : '#1c1f23');
    for (let c = 5; c < cols - 5; c++) set(c, 8, color), set(c, 9, light);
    set(5, 12, '#40e070'); set(7, 12, color); set(9, 12, '#e04040');
  }
  g.grain = kind !== 'uni';
  return g;
}

// ---------- Les icônes (18 × 20 : le contour sombre se fait tout seul) ----------
// a : la couleur, b : plus sombre, c : plus claire, s : le manche (bois), k : le manche sombre
const ICONS = {
  lingot: ['', '', '', '', '', '', '    cccccc', '   caaaaaab', '  caaaaaaaab', ' caaaaaaaaaab', ' bbbbbbbbbbbb'],
  gemme: ['', '', '', '    cccc', '   caaaab', '  caaaaaab', ' caaaaaaaab', ' aaaaaaaaab', '  baaaaaab', '   baaaab', '    baab', '     bb'],
  poudre: ['', '', '', '', '', '', '      c', '     cab', '    caaab', '   caaaaab', '  caaaaaaab', ' bbbbbbbbbbb'],
  piece: ['', '', '   aa aa', '  aaaaaaa', 'aaaabbbaaaa', ' aab   baa', 'aaab   baaa', ' aab   baa', 'aaaabbbaaaa', '  aaaaaaa', '   aa aa'],
  nourriture: ['', '      s', '     s', '   aaaaaa', '  aaccaaab', ' aacaaaaaab', ' aaaaaaaaab', ' aaaaaaaaab', '  aaaaaaab', '   abbbbb'],
  casque: ['', '', '', '   cccccc', '  caaaaaab', ' caaaaaaaab', ' aaaaaaaaab', ' aa      ab', ' ab      bb'],
  pioche: ['', ' bcaaaaaacb', 'ba   ss   ab', 'b    ss    b', '     ss', '     ss', '     ss', '     ss', '     kk', '     kk'],
  hache: ['', '   caab', '  caaaab', ' caaassb', ' caaass', '  baass', '     ss', '     ss', '     ss', '     kk', '     kk'],
  pelle: ['', '    cab', '   caaab', '   caaab', '   caaab', '    bab', '     s', '     s', '     s', '     s', '    kkk'],
  houe: ['', '  caaaass', '  bb   ss', '       ss', '       ss', '       ss', '       ss', '       ss', '       kk', '       kk'],
  epee: ['', '      c', '     cab', '     cab', '     cab', '     cab', '     cab', '     cab', '   kkkkkkk', '      s', '      s', '      k'],
};
export const ICON_SHAPES = { lingot: 'Lingot', gemme: 'Gemme', poudre: 'Poudre', piece: 'Pièce, engrenage', nourriture: 'Fruit, nourriture', casque: 'Casque', pioche: 'Pioche', hache: 'Hache', pelle: 'Pelle', houe: 'Houe', epee: 'Épée' };
export function iconGrid(shape, color = '#c0c6d0') {
  const g = newGrid('icone'), G = GRID.icon, rows = ICONS[shape] || ICONS.lingot;
  g.cells.fill(null);
  const w = Math.max(...rows.map((l) => l.length)), x0 = Math.floor((G.cols - w) / 2), y0 = Math.floor((G.rows - rows.length) / 2) + 1;
  const C = { a: color, b: shade(color, -0.35), c: shade(color, 0.4), s: '#8a5a32', k: '#5a3a22' };
  rows.forEach((line, y) => [...line].forEach((ch, x) => { if (C[ch]) g.cells[(y0 + y) * G.cols + x0 + x] = C[ch]; }));
  g.grain = true;
  return g;
}
// (la texture d'une face selon son type : pour « Générer »)
export const faceKind = (face) => kindOf(face);

// ---------- Les formes de recette (M : la matière ; B : le bâton) ----------
export const STICK = 103;
export const SHAPES = {
  pioche: { nom: 'Pioche', grille: ['MMM', '.B.', '.B.'] },
  hache: { nom: 'Hache', grille: ['MM', 'MB', '.B'] },
  pelle: { nom: 'Pelle', grille: ['M', 'B', 'B'] },
  houe: { nom: 'Houe', grille: ['MM', '.B', '.B'] },
  epee: { nom: 'Épée', grille: ['M', 'M', 'B'] },
  bloc: { nom: 'Bloc (9 matières)', grille: ['MMM', 'MMM', 'MMM'] },
  petit: { nom: 'Carré de 4', grille: ['MM', 'MM'] },
  anneau: { nom: 'Anneau (8 autour)', grille: ['MMM', 'M.M', 'MMM'] },
  casque: { nom: 'Casque', grille: ['MMM', 'M.M'] },
  un: { nom: 'Une seule matière', grille: ['M'] },
  dalle: { nom: 'Ligne de 3', grille: ['MMM'] },
};
// -> { grille, cles, donne } (la matière : numéro ou clé ; le bâton : le bâton du jeu)
export function shapeRecipe(shape, mat, donne = 1) {
  const S = SHAPES[shape];
  if (!S || mat == null) return undefined;
  const grille = S.grille.map((l) => l.replace(/M/g, 'A').replace(/B/g, 'B'));
  const cles = { A: mat };
  if (grille.join('').includes('B')) cles.B = STICK;
  return { grille, cles, donne };
}

// ---------- Les modèles ----------
// (quelques objets du jeu)
const COBBLE = 28, SAND = 8, GLASS = 40, TORCH = 23, COAL = 104, IRON_INGOT = 122, WHEAT = 426, CABLE = 3805, PLANKS = 18;
const fem = (nom) => /e$/i.test(nom); // (« Azurite » : la pioche en azurite ; c'est pour le nom seulement)
const de = (nom) => (/^[aeiouyéèh]/i.test(nom) ? "d'" : 'de ') + nom;
const low = (s) => s.charAt(0).toLowerCase() + s.slice(1);
// chaque modèle : make(nom, couleur) -> des contenus (avec _g : leurs dessins) ; les clés sont
// rendues uniques ensuite (uniqueKeys)
export const TEMPLATES = [
  { id: 'vide', nom: 'Bloc vide', desc: 'Un bloc gris, à dessiner toi-même.', pack: false,
    make: () => [{ cle: 'bloc', type: 'bloc', nom: 'Nouveau bloc', _g: { cote: newGrid('cote') } }] },
  { id: 'deco', nom: 'Bloc de construction', desc: 'Des briques de ta couleur, faites avec de la pierre taillée.', pack: false,
    make: (n, col) => [{ cle: 'briques', type: 'bloc', nom: 'Briques ' + low(n), durete: 'stone', pioche: true, recette: shapeRecipe('petit', COBBLE, 4), _g: { cote: patternGrid('cote', 'briques', col, 2) } }] },
  { id: 'lampe', nom: 'Lampe', desc: 'Un bloc qui éclaire (lumière 15) : du verre autour d\'une torche.', pack: false,
    make: (n, col) => [{ cle: 'lampe', type: 'bloc', nom: 'Lampe ' + low(n), durete: 'glass', lumiere: 15, recette: { grille: ['AAA', 'ABA', 'AAA'], cles: { A: GLASS, B: TORCH }, donne: 1 }, _g: { cote: patternGrid('cote', 'lampe', col, 3) } }] },
  { id: 'trampo', nom: 'Trampoline', desc: 'On rebondit dessus.', pack: false,
    make: (n, col) => [{ cle: 'trampoline', type: 'bloc', nom: 'Trampoline ' + low(n), durete: 'wool', ressort: true, faces: { haut: true, bas: false }, recette: { grille: ['AAA', 'B.B'], cles: { A: 3, B: STICK }, donne: 1 }, _g: { cote: patternGrid('cote', 'planches', '#8a5a32', 4), haut: patternGrid('haut', 'uni', col, 4) } }] },
  { id: 'explo', nom: 'Explosif', desc: 'Une TNT plus forte (3 fois) : s\'allume à la torche.', pack: false,
    make: (n, col) => [{ cle: 'explosif', type: 'bloc', nom: 'Explosif ' + low(n), durete: 'instant', explosif: { puissance: 3, meche: 4 }, recette: { grille: ['ABA', 'BAB', 'ABA'], cles: { A: 26, B: COAL }, donne: 1 }, _g: { cote: patternGrid('cote', 'briques', col, 5) } }] },
  { id: 'metal', nom: 'Nouveau métal (pack)', desc: 'Le minerai (dans le monde), son lingot (au four), le bloc, la pioche, la hache, la pelle et l\'épée.', pack: true,
    make: (n, col) => {
      const k = slugify(n) || 'metal';
      return [
        { cle: k + '-minerai', type: 'minerai', nom: 'Minerai ' + de(low(n)), durete: 'stone', pioche: true, gen: { de: -20, a: 40, chance: 0.12 }, four: k + '-lingot', _g: { cote: patternGrid('cote', 'minerai', col, 11) } },
        { cle: k + '-lingot', type: 'objet', nom: 'Lingot ' + de(low(n)), _g: { icone: iconGrid('lingot', col) } },
        { cle: k + '-bloc', type: 'bloc', nom: 'Bloc ' + de(low(n)), durete: 'stone', pioche: true, recette: shapeRecipe('bloc', k + '-lingot'), _g: { cote: patternGrid('cote', 'metal', col, 12) } },
        { cle: k + '-pioche', type: 'outil', nom: 'Pioche en ' + low(n), outil: { sorte: 'pickaxe', niveau: 4 }, recette: shapeRecipe('pioche', k + '-lingot'), _g: { icone: iconGrid('pioche', col) } },
        { cle: k + '-hache', type: 'outil', nom: 'Hache en ' + low(n), outil: { sorte: 'axe', niveau: 4 }, recette: shapeRecipe('hache', k + '-lingot'), _g: { icone: iconGrid('hache', col) } },
        { cle: k + '-pelle', type: 'outil', nom: 'Pelle en ' + low(n), outil: { sorte: 'shovel', niveau: 4 }, recette: shapeRecipe('pelle', k + '-lingot'), _g: { icone: iconGrid('pelle', col) } },
        { cle: k + '-epee', type: 'arme', nom: 'Épée en ' + low(n), outil: { sorte: 'sword', niveau: 4 }, degats: 7, recette: shapeRecipe('epee', k + '-lingot'), _g: { icone: iconGrid('epee', col) } },
      ];
    } },
  { id: 'gemme', nom: 'Nouvelle gemme (pack)', desc: 'Le minerai, qui donne la gemme quand on le casse, et le bloc de gemmes.', pack: true,
    make: (n, col) => {
      const k = slugify(n) || 'gemme';
      return [
        { cle: k + '-minerai', type: 'minerai', nom: 'Minerai ' + de(low(n)), durete: 'stone', pioche: true, gen: { de: -50, a: 10, chance: 0.05 }, donne: [k, 1], _g: { cote: patternGrid('cote', 'minerai', col, 21) } },
        { cle: k, type: 'objet', nom: n, _g: { icone: iconGrid('gemme', col) } },
        { cle: k + '-bloc', type: 'bloc', nom: 'Bloc ' + de(low(n)), durete: 'stone', pioche: true, lumiere: 4, recette: shapeRecipe('bloc', k), _g: { cote: patternGrid('cote', 'cristal', col, 22) } },
      ];
    } },
  { id: 'nourriture', nom: 'Plat à cuire (pack)', desc: 'Une pâte faite avec du blé, qui devient un plat au four.', pack: true,
    make: (n, col) => {
      const k = slugify(n) || 'plat';
      return [
        { cle: k + '-cru', type: 'nourriture', nom: n + ' cru' + (fem(n) ? 'e' : ''), nourriture: 2, four: k, recette: { grille: ['A.A', '.A.'], cles: { A: WHEAT }, donne: 1 }, _g: { icone: iconGrid('nourriture', shade(col, 0.3)) } },
        { cle: k, type: 'nourriture', nom: n, nourriture: 8, _g: { icone: iconGrid('nourriture', col) } },
      ];
    } },
  { id: 'outil', nom: 'Un outil', desc: 'Une pioche en fer plus rapide (niveau Platine).', pack: false,
    make: (n, col) => [{ cle: 'pioche', type: 'outil', nom: 'Pioche ' + low(n), outil: { sorte: 'pickaxe', niveau: 4 }, recette: shapeRecipe('pioche', IRON_INGOT), _g: { icone: iconGrid('pioche', col) } }] },
  { id: 'arme', nom: 'Une arme', desc: 'Une épée (8 de dégâts) en lingots de fer.', pack: false,
    make: (n, col) => [{ cle: 'epee', type: 'arme', nom: 'Épée ' + low(n), outil: { sorte: 'sword', niveau: 4 }, degats: 8, recette: shapeRecipe('epee', IRON_INGOT), _g: { icone: iconGrid('epee', col) } }] },
  { id: 'casque', nom: 'Chapeau, casque', desc: 'Un objet qui se porte sur la tête (la case de tête de l\'inventaire).', pack: false,
    make: (n, col) => [{ cle: 'casque', type: 'objet', nom: 'Casque ' + low(n), tete: true, pile: 1, recette: shapeRecipe('casque', IRON_INGOT), _g: { icone: iconGrid('casque', col) } }] },
  { id: 'machine', nom: 'Machine', desc: 'Une machine électrique (30 W) : elle change la pierre taillée en sable. Ajoute-lui tes recettes.', pack: false,
    make: (n, col) => [{ cle: 'machine', type: 'machine', nom: 'Machine ' + low(n), durete: 'stone', pioche: true, machine: { watts: 30, temps: 4, recettes: [[COBBLE, SAND, 1]] }, recette: { grille: ['AAA', 'ABA', 'AAA'], cles: { A: IRON_INGOT, B: CABLE }, donne: 1 }, _g: { cote: patternGrid('cote', 'machine', col, 31) } }] },
  { id: 'gen', nom: 'Générateur', desc: 'Du courant le jour, comme un panneau solaire (40 W).', pack: false,
    make: (n, col) => [{ cle: 'generateur', type: 'generateur', nom: 'Générateur ' + low(n), durete: 'stone', generateur: { watts: 40, mode: 'jour' }, faces: { haut: true, bas: false }, recette: { grille: ['AAA', 'BCB'], cles: { A: GLASS, B: IRON_INGOT, C: CABLE }, donne: 1 }, _g: { cote: patternGrid('cote', 'metal', '#6b6e75', 32), haut: patternGrid('haut', 'cristal', col, 33) } }] },
  { id: 'carburant', nom: 'Nouveau carburant (pack)', desc: 'Un liquide, la machine qui le fabrique avec du charbon, et le générateur qui le brûle.', pack: true,
    make: (n, col) => {
      const k = slugify(n) || 'carburant';
      return [
        { cle: k, type: 'liquide', nom: n, liquide: { couleur: col, fusee: 1, groupe: 6 }, _canister: true },
        { cle: k + '-distillerie', type: 'machine', nom: 'Distillerie ' + de(low(n)), durete: 'stone', pioche: true, machine: { watts: 40, temps: 6, recettes: [[COAL, k, 1]] }, recette: { grille: ['AAA', 'BCB', 'AAA'], cles: { A: IRON_INGOT, B: GLASS, C: CABLE }, donne: 1 }, _g: { cote: patternGrid('cote', 'machine', col, 41) } },
        { cle: k + '-generateur', type: 'generateur', nom: 'Générateur ' + de(low(n)), durete: 'stone', pioche: true, generateur: { watts: 150, mode: 'liquide', liquide: k, debit: 4 }, recette: { grille: ['AAA', 'ACA', 'AAA'], cles: { A: IRON_INGOT, C: COAL }, donne: 1 }, _g: { cote: patternGrid('cote', 'metal', col, 42) } },
      ];
    } },
  { id: 'planches', nom: 'Planches colorées', desc: 'Des planches teintes, faites avec des planches de chêne.', pack: false,
    make: (n, col) => [{ cle: 'planches', type: 'bloc', nom: 'Planches ' + low(n), durete: 'wood', recette: shapeRecipe('petit', PLANKS, 4), _g: { cote: patternGrid('cote', 'planches', col, 51) } }] },
];

// Les références d'un contenu vers d'autres (pour renommer les clés)
function eachRef(c, f) {
  if (c.donne) c.donne[0] = f(c.donne[0]);
  if (c.four != null) c.four = f(c.four);
  if (c.recette?.cles) for (const ch of Object.keys(c.recette.cles)) c.recette.cles[ch] = f(c.recette.cles[ch]);
  if (c.machine?.recettes) for (const r of c.machine.recettes) { r[0] = f(r[0]); r[1] = f(r[1]); }
  if (c.generateur?.liquide) c.generateur.liquide = f(c.generateur.liquide);
}
// Rend les clés d'un pack uniques parmi celles du mod (et suit les références du pack)
export function uniqueKeys(list, used) {
  const map = new Map();
  for (const c of list) {
    let k = slugify(c.cle) || 'contenu', n = 2;
    const base = k;
    while (used.has(k)) k = base.slice(0, 36) + '-' + n++;
    used.add(k);
    map.set(c.cle, k);
    c.cle = k;
  }
  for (const c of list) eachRef(c, (v) => (typeof v === 'string' && map.has(v) ? map.get(v) : v));
  return list;
}
// Quand une clé change, ce qui y renvoyait dans le mod la suit
export function renameKey(contenus, from, to) {
  for (const c of contenus) eachRef(c, (v) => (v === from ? to : v));
}

// ---------- La vérification ----------
// -> [{ lvl: 'err' | 'warn' | 'info', i (le contenu, ou -1 : le mod), txt }]
// names : Map(numéro -> nom) des objets du jeu ; liquids : les clés des liquides du jeu ;
// grids(c) : ses dessins { face: grille }
export function checkMod(M, names, liquids, grids) {
  const out = [], C = M.contenus;
  const keys = new Map(C.map((c, i) => [c.cle, i]));
  const add = (lvl, i, txt) => out.push({ lvl, i, txt });
  if (!M.nom?.trim()) add('err', -1, 'Le mod n\'a pas de nom.');
  if (!C.length) add('err', -1, 'Le mod est vide : ajoute au moins un contenu.');
  const okRef = (v) => v == null || (typeof v === 'number' ? names.has(v) : keys.has(v));
  const nameOf = (v) => (typeof v === 'number' ? names.get(v) || '#' + v : C[keys.get(v)]?.nom || v);
  // (comment on obtient chaque contenu en survie)
  const how = new Map(C.map((c) => [c.cle, []]));
  const give = (k, txt) => { if (how.has(k)) how.get(k).push(txt); };
  const seen = new Map();
  C.forEach((c, i) => {
    if (c.recette?.grille?.length) {
      give(c.cle, 'recette d\'établi');
      const sig = c.recette.grille.join('/') + '|' + JSON.stringify(Object.entries(c.recette.cles || {}).sort());
      if (seen.has(sig)) add('warn', i, `Sa recette est la même que celle de « ${C[seen.get(sig)].nom} » : l'établi ne donnera que l'un des deux.`);
      else seen.set(sig, i);
      for (const v of Object.values(c.recette.cles || {})) if (!okRef(v)) add('err', i, `Sa recette utilise « ${v} », qui n'existe pas (ni dans le jeu, ni dans le mod).`);
    }
    if (c.type === 'minerai') give(c.cle, 'se trouve dans le monde, en creusant');
    if (c.donne?.[0] != null) { if (!okRef(c.donne[0])) add('err', i, `Cassé, il donne « ${c.donne[0]} », qui n'existe pas.`); else give(c.donne[0], 'en cassant « ' + c.nom + ' »'); }
    if (c.four != null) { if (!okRef(c.four)) add('err', i, `Au four, il devient « ${c.four} », qui n'existe pas.`); else give(c.four, 'au four, avec « ' + c.nom + ' »'); }
    if (c.type === 'machine') {
      const R = c.machine?.recettes || [];
      if (!R.filter((r) => r[0] != null && r[1] != null).length) add('warn', i, 'La machine n\'a aucune recette : elle ne fera rien. Ajoute « + Recette de la machine ».');
      for (const r of R) {
        if (r[0] == null || r[1] == null) add('warn', i, 'Une recette de la machine est incomplète (entrée ou sortie vide) : elle sera ignorée.');
        else if (!okRef(r[0]) || !okRef(r[1])) add('err', i, `Une recette de la machine utilise un objet qui n'existe pas (${!okRef(r[0]) ? r[0] : r[1]}).`);
        else give(r[1], 'avec la machine « ' + c.nom + ' » (depuis ' + nameOf(r[0]) + ')');
      }
      if (!(c.machine?.watts > 0)) add('info', i, 'La machine ne prend pas de courant (0 W) : elle marche sans câble.');
    }
    if (c.type === 'generateur' && c.generateur?.mode === 'liquide') {
      const L = c.generateur.liquide;
      if (!L) add('err', i, 'Le générateur brûle un liquide : dis lequel.');
      else if (!liquids.includes(L) && C.find((x) => x.cle === L)?.type !== 'liquide') add('err', i, `Le liquide « ${L} » n'existe pas (ni dans le jeu, ni dans le mod).`);
    }
    if (c.type === 'liquide' && !(c.liquide?.fusee > 0) && !(c.liquide?.groupe > 0) && !C.some((x) => x.generateur?.liquide === c.cle)) add('info', i, 'Ce liquide ne sert à rien pour l\'instant : ni carburant de fusée, ni pour un groupe électrogène ou un générateur du mod.');
    if (c.type === 'minerai' && c.gen && +c.gen.chance > 0.4) add('warn', i, 'Fréquence très haute : il y en aura presque partout sous terre.');
    if (c.type === 'minerai' && c.gen && Math.max(+c.gen.de, +c.gen.a) < -60) add('err', i, 'Il se forme plus bas que le fond du monde (−60) : on ne le trouvera jamais.');
    if ((c.type === 'outil' || c.type === 'arme') && !c.recette?.grille?.length) add('info', i, 'Astuce : une forme de recette toute faite existe pour les outils (en bas : « Forme toute faite »).');
    // (le dessin : une face jamais dessinée, toute d'une couleur)
    const G = grids(c) || {};
    for (const [f, g] of Object.entries(G)) if (g?.cells && new Set(g.cells.filter(Boolean)).size <= 1) { add('info', i, (f === 'icone' ? 'Son icône' : 'Une face') + ' n\'est pas encore dessinée (une seule couleur). Essaie « Générer une texture ».'); break; }
    if (C.some((x, j) => j < i && x.nom.trim().toLowerCase() === c.nom.trim().toLowerCase())) add('warn', i, `Deux contenus s'appellent « ${c.nom} » : les joueurs ne sauront pas lequel est lequel.`);
  });
  C.forEach((c, i) => { if (!how.get(c.cle).length) add('warn', i, 'On ne peut l\'obtenir qu\'en créatif : pas de recette, aucun bloc ne le donne, aucune machine ni four ne le fabrique.'); });
  const order = { err: 0, warn: 1, info: 2 };
  out.sort((a, b) => order[a.lvl] - order[b.lvl]);
  return { list: out, how };
}

// Le guide, pas à pas
export const GUIDE = [
  ['Donne un nom à ton mod', 'En haut : son nom, ton pseudo, une phrase pour dire ce qu\'il ajoute.'],
  ['Ajoute un contenu', '« + Ajouter un contenu » : pars d\'un modèle (une lampe, un métal complet avec ses outils…), choisis un nom et une couleur. Tout est déjà réglé : tu n\'as plus qu\'à changer ce que tu veux.'],
  ['Dessine-le', 'Pinceau, remplir, nuancer… ou « Générer une texture » (pierre, planches, métal…) à ta couleur, ou importe une image PNG.'],
  ['Règle ses propriétés', 'Dureté, lumière, ce qu\'il donne cassé, combien il en tient par case… Chaque champ dit ce que valent les objets du jeu, pour comparer.'],
  ['Donne-lui une recette', 'Sinon on ne peut l\'avoir qu\'en créatif. « Forme toute faite » remplit la grille pour une pioche, une épée, un bloc 3 × 3…'],
  ['Vérifie, enregistre, relance', 'La liste « Vérification » (à gauche, sous les contenus) dit ce qui ne marchera pas. Enregistre, puis relance le jeu : ton mod est dans l\'inventaire créatif. « Exporter » te donne un fichier .hexamod à partager.'],
];
