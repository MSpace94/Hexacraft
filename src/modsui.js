// L'écran Mods (depuis l'écran titre) : les mods installés (activer, exporter en .hexamod, supprimer),
// importer un .hexamod, et l'éditeur pour en créer un : ses blocs et objets, dessinés en pixels
// hexagonaux comme les textures du jeu, leurs propriétés, leurs recettes. Voir mods.js (le format,
// les numéros) et contenus-reg.js (ce que devient chaque contenu dans le jeu).
// Les mods s'appliquent au lancement : après un changement, « Relancer le jeu ».
import { MOD_TYPES, BLOCK_TYPES, MOD_EXT, cleanMod, parseFile, exportText, loadMods, saveMods, modsStamp, BOOT_STAMP, slugify, facesNeeded, MOD_CONTENTS } from './mods.js?v=1.2.0-mx5oyu98';
import { TYPES, CATEGORIES, GEN_MODES } from './contenus-reg.js?v=1.2.0-mx5oyu98';
import { newGrid, packGrid, unpackGrid, renderGrid, gridFromImage, canisterGrid, PixelEditor, drawPreview } from './hexpaint.js?v=1.2.0-mx5oyu98';
import { LIQUIDS } from './liquids.js?v=1.2.0-mx5oyu98';
import { PATTERNS, patternGrid, ICON_SHAPES, iconGrid, SHAPES, shapeRecipe, TEMPLATES, uniqueKeys, renameKey, checkMod, GUIDE } from './modkit.js?v=1.2.0-mx5oyu98';

const $ = (id) => document.getElementById(id);
const E = (tag, props = {}, ...kids) => {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k === 'on') for (const [ev, fn] of Object.entries(v)) e.addEventListener(ev, fn);
    else if (k === 'style' && typeof v === 'object') Object.assign(e.style, v);
    else if (k in e && k !== 'list') e[k] = v; else e.setAttribute(k, v);
  }
  for (const c of kids) if (c != null && c !== false) e.append(c);
  return e;
};
const isBlock = (c) => BLOCK_TYPES.includes(c.type);
const DURETES = [['dirt', 'Terre (à la pelle)'], ['stone', 'Pierre (à la pioche)'], ['wood', 'Bois (à la hache)'], ['leaves', 'Feuilles'], ['glass', 'Verre'], ['wool', 'Laine'], ['obsidian', 'Obsidienne (très dure)'], ['hard', 'Très dur'], ['instant', "Se casse d'un coup"]];
const SORTES = [['pickaxe', 'Pioche'], ['axe', 'Hache'], ['shovel', 'Pelle'], ['sword', 'Épée'], ['hoe', 'Houe']];
const NIVEAUX = ['', 'Bois', 'Pierre', 'Fer', 'Platine', 'Tungstène', 'Diamant', 'Cramoisite+', 'Cramoisite'];
const FACE_NAMES = { cote: 'Côtés', haut: 'Dessus', bas: 'Dessous', icone: 'Icône' };
const TYPE_HELP = {
  bloc: 'Un bloc à poser, comme la pierre ou le verre.',
  minerai: 'Un minerai : il se forme tout seul dans les morceaux du monde pas encore générés.',
  machine: 'Une machine électrique : une entrée, une sortie, des recettes (comme le concasseur). Elle se branche aux câbles.',
  reservoir: 'Un réservoir de liquides : il se relie aux tuyaux.',
  cable: 'Un câble électrique : il relie les sources, les batteries et les machines.',
  generateur: 'Une source de courant pour le réseau électrique.',
  batterie: "Une batterie : elle garde le surplus du réseau électrique et le rend quand il en manque.",
  tuyau: 'Un tuyau : il relie les réservoirs, les pompes et les machines à liquides.',
  liquide: "Un nouveau liquide : l'objet, c'est son bidon plein (1000 mB). Il se verse dans un réservoir et circule dans les tuyaux.",
  objet: 'Un objet simple (un ingrédient, une pièce…).',
  nourriture: 'Quelque chose à manger.',
  outil: 'Un outil : pioche, hache, pelle, houe…',
  arme: 'Une arme de corps à corps.',
};
const PALETTE = ['#000000', '#3a3a3e', '#6b6e75', '#9aa0a8', '#c8ccd2', '#ffffff', '#5a3a22', '#8a5a32', '#c88a4a', '#e8c890', '#2f6a2a', '#4fa83a', '#9ad85a', '#1a3a7a', '#3a7ad8', '#7ac8ff', '#5ff0ff', '#7a1a1a', '#d83a3a', '#ff8a6a', '#d8a020', '#ffd040', '#7a3aa8', '#d870ff'];

let G = null;            // ce que main.js donne : { BLOCKS, ITEMS, ask, toast, show }
let mods = [];           // les mods rangés
let selId = null;        // le mod choisi dans la liste
// l'éditeur : le mod ouvert, le contenu ouvert, la face dessinée
let ed = null;           // { mod, isNew, idx, face, dirty, grids: Map(contenu -> { face: grille }), imported: Map(contenu -> { face: dataURL }) }
const pixEd = new PixelEditor(() => { touch(); preview(); });

// ---------- L'écran Mods ----------
export function initMods(game) {
  G = game;
  const file = $('mod-file');
  $('btn-mod-new').addEventListener('click', () => openEditor(null));
  $('btn-mod-import').addEventListener('click', () => file.click());
  file.addEventListener('change', async () => {
    const f = file.files[0];
    file.value = '';
    if (f) await importFile(f);
  });
  $('btn-mod-edit').addEventListener('click', () => { const m = selected(); if (m) openEditor(m); });
  $('btn-mod-export').addEventListener('click', () => { const m = selected(); if (m) exportMod(m); });
  $('btn-mod-toggle').addEventListener('click', () => {
    const m = selected();
    if (!m) return;
    m.actif = !m.actif;
    if (!store()) m.actif = !m.actif;
    renderList();
  });
  $('btn-mod-delete').addEventListener('click', async () => {
    const m = selected();
    if (!m || !(await G.ask(`Supprimer le mod « ${m.nom} » ?\nExporte-le d'abord si tu veux le garder. Dans les mondes, ses blocs deviendront des blocs « mod absent » (ils reviennent si tu le réinstalles).`, 'Supprimer'))) return;
    mods = mods.filter((x) => x !== m);
    selId = null;
    store();
    renderList();
  });
  $('btn-mods-restart').addEventListener('click', () => location.reload());
}
const selected = () => mods.find((m) => m.id === selId) || null;
function store() {
  if (saveMods(mods)) return true;
  G.toast('Plus de place pour ranger les mods (images trop grosses ?)');
  return false;
}
// (appelé par show('mods'))
export function openMods() {
  mods = loadMods();
  renderList();
}
function renderList() {
  const L = $('mod-list');
  L.replaceChildren();
  if (!mods.length) L.append(E('div', { className: 'empty', textContent: 'Aucun mod. Crée le tien, ou importe un fichier .hexamod.' }));
  for (const m of mods) {
    const n = m.contenus.length;
    L.append(E('div', { className: 'world mod-row' + (m.id === selId ? ' selected' : '') + (m.actif ? '' : ' off'), on: { click: () => { selId = m.id; renderList(); }, dblclick: () => openEditor(m) } },
      modIcon(m),
      E('div', {}, E('b', { textContent: m.nom + (m.actif ? '' : ' (désactivé)') }),
        E('small', { textContent: (m.auteur ? 'par ' + m.auteur + ' · ' : '') + 'version ' + m.versionMod + ' · ' + n + ' contenu' + (n > 1 ? 's' : '') }),
        m.description ? E('small', { textContent: m.description }) : null)));
  }
  const m = selected();
  for (const id of ['btn-mod-edit', 'btn-mod-export', 'btn-mod-toggle', 'btn-mod-delete']) $(id).disabled = !m;
  $('btn-mod-toggle').textContent = m && !m.actif ? 'Activer' : 'Désactiver';
  // (un changement depuis le lancement : il faut relancer)
  $('mods-restart').hidden = modsStamp(mods) === BOOT_STAMP;
  const absent = MOD_CONTENTS.filter((c) => c.absent).length;
  $('mods-note').textContent = 'Les mods s\'appliquent au lancement du jeu.' + (absent ? ` ${absent} bloc(s) ou objet(s) de mods absents restent dans tes mondes (damier violet) : ils reviennent si tu remets leur mod.` : '');
}
// l'image du premier contenu d'un mod
function modIcon(m) {
  const c = m.contenus[0], src = c && (c.images?.icone || c.images?.cote);
  const box = E('div', { className: 'mod-ico' });
  if (src) box.append(E('img', { src, alt: '' }));
  return box;
}
async function importFile(f) {
  if (!f.name.toLowerCase().endsWith(MOD_EXT) && !(await G.ask(`« ${f.name} » n'a pas l'extension ${MOD_EXT}. L'importer quand même ?`, 'Importer'))) return;
  let m;
  try { m = parseFile(await f.text()); } catch (e) { G.toast(e.message || 'Fichier illisible'); return; }
  fillImages(m);
  const old = mods.find((x) => x.id === m.id);
  if (old && !(await G.ask(`Le mod « ${old.nom} » est déjà installé (version ${old.versionMod}).\nLe remplacer par la version ${m.versionMod} ?`, 'Remplacer'))) return;
  m.actif = old ? old.actif : true;
  mods = old ? mods.map((x) => (x === old ? m : x)) : [...mods, m];
  selId = m.id;
  if (!store()) { mods = loadMods(); return; }
  renderList();
  G.toast(`Mod « ${m.nom} » importé ✓ (relance le jeu pour l'utiliser)`);
}
// (les images qui manquent : dessinées depuis les pixels, sinon une couleur unie)
function fillImages(m) {
  for (const c of m.contenus) {
    c.images ||= {};
    for (const f of facesNeeded(c)) {
      if (c.images[f]) continue;
      const g = unpackGrid(f, c.pixels?.[f]) || newGrid(f, f === 'icone' ? '#c0c6d0' : '#8a8f99');
      c.images[f] = renderGrid(g).toDataURL('image/png');
    }
  }
}
function exportMod(m) {
  const blob = new Blob([exportText(m)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = m.id + MOD_EXT;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  G.toast(`Mod exporté : ${m.id}${MOD_EXT}`);
}

// ---------- L'éditeur de mod ----------
function openEditor(m) {
  const mod = m ? cleanMod(m) : { id: '', nom: '', auteur: '', versionMod: '1.0', description: '', actif: true, contenus: [] };
  ed = { mod, isNew: !m, idx: mod.contenus.length ? 0 : -1, face: 'cote', dirty: false, grids: new Map(), imported: new Map() };
  // (les dessins : les pixels gardés ; sinon l'image telle quelle)
  for (const c of mod.contenus) prepare(c);
  G.show('modedit');
  render();
}
function prepare(c) {
  const grids = {}, imported = {};
  for (const f of facesNeeded(c)) {
    const g = unpackGrid(f, c.pixels?.[f]);
    if (g) grids[f] = g; else if (c.images?.[f]) imported[f] = c.images[f];
  }
  ed.grids.set(c, grids);
  ed.imported.set(c, imported);
}
const cur = () => (ed && ed.idx >= 0 ? ed.mod.contenus[ed.idx] : null);
function touch() { if (!ed) return; ed.dirty = true; const s = $('me-status'); if (s) s.textContent = 'modifié (pas encore enregistré)'; }

// les objets du jeu, pour les recettes (« Nom (#123) »), et les contenus du mod (leur clé)
const NAME_OF = new Map();
function fillObjects() {
  if (!NAME_OF.size) for (const T of [G.BLOCKS, G.ITEMS]) for (const [k, v] of Object.entries(T)) {
    const n = +k;
    if (v?.name && !v.hidden && !NAME_OF.has(n) && !v.absent) NAME_OF.set(n, v.name);
  }
  if (!$('me-objets')) return; // (pas encore affichées : les noms seulement)
  const opts = [...[...NAME_OF].map(([n, name]) => name + ' (#' + n + ')'), ...ed.mod.contenus.map((c) => c.cle)];
  opts.sort((a, b) => a.localeCompare(b, 'fr'));
  $('me-objets').replaceChildren(...opts.map((o) => E('option', { value: o })));
  $('me-liquides').replaceChildren(...[...LIQUIDS.map((l) => l[0]), ...ed.mod.contenus.filter((c) => c.type === 'liquide').map((c) => c.cle)].map((k) => E('option', { value: k })));
}
// texte du champ -> numéro, ou clé d'un contenu du mod ; '' -> null ; illisible -> undefined
function parseRef(s) {
  s = String(s ?? '').trim();
  if (!s) return null;
  const m = s.match(/#(\d+)\)?\s*$/);
  if (m) return +m[1];
  if (/^\d+$/.test(s)) return +s;
  if (ed.mod.contenus.some((c) => c.cle === s)) return s;
  const low = s.toLowerCase();
  for (const [n, name] of NAME_OF) if (name.toLowerCase() === low) return n;
  const c = ed.mod.contenus.find((x) => x.nom.toLowerCase() === low);
  return c ? c.cle : undefined;
}
const showRef = (v) => (v == null ? '' : typeof v === 'number' ? (NAME_OF.get(v) || '?') + ' (#' + v + ')' : String(v));

const field = (label, input, hint) => E('label', { className: 'f' }, E('span', { textContent: label }), input, hint ? E('small', { textContent: hint }) : null);
// un champ lié à c[path] (texte, nombre, case, liste, référence)
function inp(c, path, opts = {}) {
  path = Array.isArray(path) ? path : [path];
  const get = () => path.reduce((o, k) => o?.[k], c);
  const set = (v) => { let o = c; for (const k of path.slice(0, -1)) o = o[k] ||= (typeof path[path.indexOf(k) + 1] === 'number' ? [] : {}); o[path.at(-1)] = v; };
  let e;
  if (opts.options) {
    e = E('select', {}, ...opts.options.map(([v, t]) => E('option', { value: v, textContent: t })));
    e.value = get() ?? opts.def ?? opts.options[0][0];
    e.addEventListener('change', () => { set(opts.num ? +e.value : e.value || undefined); touch(); if (opts.redraw) render(); });
  } else if (opts.type === 'checkbox') {
    e = E('input', { type: 'checkbox', checked: !!get() });
    e.addEventListener('change', () => { set(e.checked || undefined); touch(); opts.after?.(); if (opts.redraw) render(); else preview(); });
    return E('label', { className: 'c' }, e, opts.label);
  } else if (opts.ref) {
    e = E('input', { list: 'me-objets', value: showRef(get()), placeholder: opts.ph || '' });
    e.addEventListener('change', () => { const v = parseRef(e.value); e.classList.toggle('bad', v === undefined); if (v !== undefined) { set(v); touch(); } });
  } else {
    e = E('input', { type: opts.type || 'text', value: get() ?? '', placeholder: opts.ph || '' });
    if (opts.min !== undefined) e.min = opts.min;
    if (opts.max !== undefined) e.max = opts.max;
    if (opts.step) e.step = opts.step;
    if (opts.maxLength) e.maxLength = opts.maxLength;
    e.addEventListener('input', () => { set(opts.type === 'number' ? (e.value === '' ? undefined : +e.value) : e.value); touch(); opts.after?.(); preview(); });
  }
  return e;
}

function render() {
  const root = $('modedit');
  if (!ed) { root.replaceChildren(); return; }
  fillObjects();
  const M = ed.mod;
  ed.check = checkMod(M, NAME_OF, LIQUIDS.map((l) => l[0]), (c) => ed.grids.get(c));
  // ---- le mod ----
  const head = E('div', { className: 'me-head' },
    E('h2', { textContent: ed.isNew ? 'Nouveau mod' : 'Mod : ' + (M.nom || M.id) }),
    E('div', { className: 'me-grid' },
      field('Nom du mod', inp(M, 'nom', { ph: 'ex. : Cristaux magiques', maxLength: 60, after: () => { if (ed.isNew) M.id = slugify(M.nom, 30); idInfo.textContent = 'Fichier : ' + (M.id || '…') + '.hexamod'; } })),
      field('Auteur', inp(M, 'auteur', { ph: 'ton pseudo', maxLength: 40 })),
      field('Version', inp(M, 'versionMod', { ph: '1.0', maxLength: 16 })),
      field('Description', inp(M, 'description', { ph: 'Ce que ton mod ajoute', maxLength: 600 }))));
  const idInfo = E('small', { className: 'me-id', textContent: 'Fichier : ' + (M.id || '…') + '.hexamod' + (ed.isNew ? '' : ' (le nom du fichier ne change plus : les mondes s\'en souviennent)') });
  head.append(idInfo);
  if (ed.guide === undefined) ed.guide = false; // (fermé : la place va aux contenus)
  const guide = E('details', { className: 'me-guide', open: ed.guide, on: { toggle: () => { ed.guide = guide.open; } } },
    E('summary', { textContent: 'Comment faire un mod, pas à pas' }),
    E('ol', {}, ...GUIDE.map(([t, d]) => E('li', {}, E('b', { textContent: t }), E('span', { textContent: ' — ' + d })))));
  head.append(guide);
  // ---- la liste des contenus ----
  const list = E('div', { className: 'me-list' }, E('h3', { textContent: 'Contenus (' + M.contenus.length + ')' }));
  const worst = new Map();
  for (const x of ed.check.list) if (x.i >= 0 && x.lvl !== 'info' && worst.get(x.i) !== 'err') worst.set(x.i, x.lvl);
  M.contenus.forEach((c, i) => {
    const im = ed.imported.get(c) || {}, gr = ed.grids.get(c) || {}, f = isBlock(c) ? 'cote' : 'icone';
    const pic = E('canvas', { width: 40, height: 40 });
    const src = im[f] || (gr[f] ? renderGrid(gr[f]) : null);
    if (src instanceof HTMLCanvasElement) drawPreview(pic, isBlock(c) ? { side: src } : { icon: src });
    else if (src) { const img = new Image(); img.onload = () => drawPreview(pic, isBlock(c) ? { side: img } : { icon: img }); img.src = src; }
    const w = worst.get(i);
    list.append(E('div', { className: 'me-item' + (i === ed.idx && !ed.picking ? ' sel' : ''), on: { click: () => { ed.idx = i; ed.picking = false; ed.face = isBlock(c) ? 'cote' : 'icone'; render(); } } },
      pic, E('div', {}, E('b', { textContent: c.nom || c.cle }), E('small', { textContent: TYPES[c.type]?.nom || c.type })),
      w ? E('span', { className: 'me-dot ' + w, title: w === 'err' ? 'Un problème : voir la vérification' : 'Un avertissement : voir la vérification' }) : null));
  });
  list.append(E('button', { className: 'me-add', textContent: '+ Ajouter un contenu', on: { click: addContent } }));
  // ---- la vérification (toujours à jour) ----
  const chk = ed.check.list;
  list.append(E('h3', { className: 'me-chk-h', textContent: 'Vérification' }));
  if (!chk.length) list.append(E('small', { className: 'me-chk ok', textContent: 'Tout est bon ✓' }));
  for (const x of chk.slice(0, 40)) list.append(E('div', { className: 'me-chk ' + x.lvl, title: x.i >= 0 ? 'Aller à ce contenu' : '', on: { click: () => { if (x.i < 0) return; ed.idx = x.i; ed.picking = false; ed.face = isBlock(M.contenus[x.i]) ? 'cote' : 'icone'; render(); } } },
    E('b', { textContent: (x.lvl === 'err' ? '✕ ' : x.lvl === 'warn' ? '! ' : 'i ') + (x.i >= 0 ? M.contenus[x.i].nom || M.contenus[x.i].cle : 'Le mod') }),
    E('small', { textContent: x.txt })));
  // ---- le contenu ouvert ----
  const main = E('div', { className: 'me-main' });
  renderContent(main);
  // ---- en bas ----
  const foot = E('div', { className: 'me-foot' },
    E('span', { id: 'me-status', textContent: ed.dirty ? 'modifié (pas encore enregistré)' : '' }),
    E('button', { className: 'primary', textContent: 'Enregistrer le mod', on: { click: () => save() } }),
    E('button', { textContent: 'Enregistrer et exporter (.hexamod)', on: { click: () => { const m = save(); if (m) exportMod(m); } } }),
    E('button', { textContent: 'Retour', on: { click: leave } }));
  root.replaceChildren(head, E('div', { className: 'me-body' }, list, main), foot,
    E('datalist', { id: 'me-objets' }), E('datalist', { id: 'me-liquides' }));
  fillObjects();
  preview();
}

// « + Ajouter un contenu » : le choix du modèle
function addContent() { ed.picking = true; render(); }
// les contenus d'un modèle, à la matière choisie (nom, couleur)
function addFrom(T) {
  const used = new Set(ed.mod.contenus.map((c) => c.cle));
  const list = uniqueKeys(T.make(ed.tplName || 'Azurite', ed.tplColor || '#3a9ad8'), used);
  for (const c of list) {
    const g = c._g || {};
    if (c._canister) g.icone = canisterGrid(c.liquide?.couleur || '#5aa0ff');
    delete c._g; delete c._canister;
    c.images = {};
    c.fresh = true; // (sa clé suit son nom tant qu'on ne l'a pas enregistré)
    ed.mod.contenus.push(c);
    ed.grids.set(c, g);
    ed.imported.set(c, {});
  }
  ed.idx = ed.mod.contenus.length - list.length;
  ed.face = isBlock(cur()) ? 'cote' : 'icone';
  ed.picking = false;
  touch();
  render();
  G.toast(list.length > 1 ? `${list.length} contenus ajoutés : tout est relié (recettes, four, minerai)` : `« ${list[0].nom} » ajouté`);
}
// (une petite image de la grille, pour les cartes des modèles : des carrés, c'est assez)
function miniGrid(cv, g) {
  const x = cv.getContext('2d'), s = Math.min(cv.width / (g.cols + 0.5), cv.height / g.rows);
  x.clearRect(0, 0, cv.width, cv.height);
  for (let r = 0; r < g.rows; r++) for (let c = 0; c < g.cols; c++) {
    const v = g.cells[r * g.cols + c];
    if (!v) continue;
    x.fillStyle = v;
    x.fillRect((c + (r & 1 ? 0.5 : 0)) * s + (cv.width - (g.cols + 0.5) * s) / 2, r * s + (cv.height - g.rows * s) / 2, Math.ceil(s), Math.ceil(s));
  }
}
function renderPicker(M) {
  M.append(E('h3', { textContent: 'Ajouter un contenu : pars d\'un modèle' }),
    E('p', { className: 'hint', textContent: 'Choisis un nom et une couleur, puis un modèle : ses propriétés, sa recette et son dessin sont déjà faits. Tu changes ensuite ce que tu veux. Les packs ajoutent plusieurs contenus déjà reliés entre eux.' }));
  const nm = E('input', { value: ed.tplName || 'Azurite', maxLength: 40 }), col = E('input', { type: 'color', value: ed.tplColor || '#3a9ad8' });
  const cards = E('div', { className: 'me-tpls' });
  const draw = () => {
    ed.tplName = nm.value.trim() || 'Azurite';
    ed.tplColor = col.value;
    cards.replaceChildren(...TEMPLATES.map((T) => {
      const list = T.make(ed.tplName, ed.tplColor), pics = E('div', { className: 'me-tpl-pics' });
      for (const c of list.slice(0, 7)) {
        const g = c._canister ? canisterGrid(c.liquide.couleur) : c._g?.cote || c._g?.icone;
        if (!g) continue;
        const cv = E('canvas', { width: 34, height: 34, title: c.nom });
        miniGrid(cv, g);
        pics.append(cv);
      }
      return E('div', { className: 'me-tpl' + (T.pack ? ' pack' : ''), tabIndex: 0, on: { click: () => addFrom(T), keydown: (e) => { if (e.key === 'Enter') addFrom(T); } } },
        pics, E('b', { textContent: T.nom }), E('small', { textContent: T.desc + (T.pack ? ' (' + list.length + ' contenus)' : '') }));
    }));
  };
  nm.addEventListener('change', draw);
  col.addEventListener('change', draw);
  M.append(E('div', { className: 'me-grid' }, field('Nom de la matière', nm, 'ex. : Azurite, Rubis, Citrouille… (sert aux noms)'), field('Couleur', col)), cards);
  draw();
  if (ed.mod.contenus.length) M.append(E('div', { className: 'me-row' }, E('button', { className: 'small', textContent: 'Annuler', on: { click: () => { ed.picking = false; render(); } } })));
}
// copier le contenu ouvert (avec ses dessins)
function duplicate(c) {
  const used = new Set(ed.mod.contenus.map((x) => x.cle));
  const d = structuredClone({ ...c, images: {} });
  let n = 2;
  while (used.has(c.cle.slice(0, 34) + '-' + n)) n++;
  d.cle = c.cle.slice(0, 34) + '-' + n;
  d.nom = (c.nom || c.cle) + ' (copie)';
  d.fresh = true;
  const grids = {};
  for (const [f, g] of Object.entries(ed.grids.get(c) || {})) grids[f] = { ...g, cells: g.cells.slice() };
  ed.mod.contenus.splice(ed.idx + 1, 0, d);
  ed.grids.set(d, grids);
  ed.imported.set(d, { ...(ed.imported.get(c) || {}) });
  ed.idx++;
  touch();
  render();
}
function move(k) {
  const L = ed.mod.contenus, j = ed.idx + k;
  if (j < 0 || j >= L.length) return;
  [L[ed.idx], L[j]] = [L[j], L[ed.idx]];
  ed.idx = j;
  touch();
  render();
}
// (la clé d'un contenu change : ce qui y renvoyait dans le mod la suit)
function setKey(c, v) {
  if (!v || v === c.cle || ed.mod.contenus.some((x) => x !== c && x.cle === v)) return false;
  renameKey(ed.mod.contenus, c.cle, v);
  c.cle = v;
  return true;
}

function renderContent(M) {
  const c = cur();
  if (!c || ed.picking) { renderPicker(M); return; }
  const B = isBlock(c);
  // ---- général ----
  M.append(E('div', { className: 'me-row me-top' }, E('h3', { textContent: 'Général' }),
    E('button', { className: 'small', textContent: '↑', title: 'Monter dans la liste', disabled: ed.idx === 0, on: { click: () => move(-1) } }),
    E('button', { className: 'small', textContent: '↓', title: 'Descendre dans la liste', disabled: ed.idx === ed.mod.contenus.length - 1, on: { click: () => move(1) } }),
    E('button', { className: 'small', textContent: 'Dupliquer', title: 'Une copie de ce contenu (pour en faire une variante)', on: { click: () => duplicate(c) } })));
  const cleIn = E('input', { value: c.cle, disabled: !c.fresh, maxLength: 40 });
  cleIn.addEventListener('change', () => { if (setKey(c, slugify(cleIn.value))) touch(); cleIn.value = c.cle; });
  M.append(E('div', { className: 'me-grid' },
    field('Nom (dans le jeu)', inp(c, 'nom', { maxLength: 80, after: () => { if (c.fresh && !cleIn.dataset.touched && setKey(c, slugify(c.nom))) cleIn.value = c.cle; } })),
    field('Type', inp(c, 'type', { options: MOD_TYPES.map((k) => [k, TYPES[k]?.nom || k]), redraw: true })),
    field('Onglet de l\'inventaire créatif', inp(c, 'categorie', { options: [['', 'Par défaut : ' + CATEGORIES[TYPES[c.type]?.cat || 'build']], ...Object.entries(CATEGORIES)] })),
    field('Clé (pour les recettes)', cleIn)));
  cleIn.addEventListener('input', () => { cleIn.dataset.touched = 1; });
  M.append(E('p', { className: 'hint', textContent: TYPE_HELP[c.type] || '' }));
  // (comment on l'obtient en survie, et ce que la vérification en dit)
  const how = ed.check.how.get(c.cle) || [];
  M.append(E('p', { className: 'me-how' + (how.length ? '' : ' none'), textContent: how.length ? 'En survie, on l\'obtient : ' + how.join(' ; ') + '.' : 'En survie, on ne peut pas encore l\'obtenir (seulement en créatif) : donne-lui une recette, ou fais-le donner par un bloc cassé, un four ou une machine.' }));
  for (const x of ed.check.list.filter((x) => x.i === ed.idx && x.lvl === 'err')) M.append(E('p', { className: 'me-how none', textContent: '✕ ' + x.txt }));
  // ---- apparence ----
  M.append(E('h3', { textContent: 'Apparence' }));
  const faces = facesNeeded(c);
  if (!faces.includes(ed.face)) ed.face = faces[0];
  if (B) M.append(E('div', { className: 'me-row' },
    inp(c, ['faces', 'haut'], { type: 'checkbox', label: 'Une image à part pour le dessus', redraw: true }),
    inp(c, ['faces', 'bas'], { type: 'checkbox', label: 'Une image à part pour le dessous', redraw: true })));
  M.append(E('div', { className: 'me-faces' }, ...faces.map((f) => E('button', { className: f === ed.face ? 'on' : '', textContent: FACE_NAMES[f], on: { click: () => { ed.face = f; render(); } } }))));
  const grids = ed.grids.get(c), imported = ed.imported.get(c);
  if (!grids[ed.face] && !imported[ed.face]) grids[ed.face] = newGrid(ed.face, ed.face === 'icone' ? '#c0c6d0' : '#8a8f99');
  M.append(E('div', { className: 'me-art' }, pixelPanel(c), E('div', { className: 'me-prev' }, E('canvas', { id: 'me-prev', width: 220, height: 220 }), E('small', { textContent: 'Aperçu' }))));
  // ---- propriétés ----
  M.append(E('h3', { textContent: 'Propriétés' }));
  const P = E('div', { className: 'me-grid' });
  M.append(P);
  if (B) {
    P.append(
      field('Dureté', inp(c, 'durete', { options: DURETES, def: 'stone' })),
      field('Lumière (0 à 15)', inp(c, 'lumiere', { type: 'number', min: 0, max: 15 })),
      field('Ce qu\'il donne cassé (vide : lui-même)', inp(c, ['donne', 0], { ref: true })),
      field('… combien', inp(c, ['donne', 1], { type: 'number', min: 1, max: 64, ph: '1' })));
    const solid = E('input', { type: 'checkbox', checked: c.solide === false, on: { change: () => { c.solide = solid.checked ? false : undefined; touch(); } } });
    P.append(E('label', { className: 'c' }, solid, 'On le traverse (pas solide)'),
      inp(c, 'transparent', { type: 'checkbox', label: 'Transparent (comme du verre)' }),
      inp(c, 'pioche', { type: 'checkbox', label: 'Il faut une pioche' }),
      inp(c, 'ressort', { type: 'checkbox', label: 'Ressort (on rebondit dessus)' }),
      inp(c, 'incassable', { type: 'checkbox', label: 'Incassable en survie' }));
    const ex = E('input', { type: 'checkbox', checked: !!c.explosif, on: { change: () => { c.explosif = ex.checked ? { puissance: 1, meche: 4 } : undefined; touch(); render(); } } });
    P.append(E('label', { className: 'c' }, ex, 'Explosif (s\'allume à la torche, comme une TNT)'));
    if (c.explosif) P.append(field('Puissance (1 = une TNT)', inp(c, ['explosif', 'puissance'], { type: 'number', min: 0.2, max: 1000, step: 0.1 })), field('Mèche (secondes)', inp(c, ['explosif', 'meche'], { type: 'number', min: 0.2, max: 60, step: 0.1 })));
  }
  if (c.type === 'minerai') {
    c.gen ||= { de: 5, a: 40, chance: 0.1 };
    P.append(field('Se forme de Y…', inp(c, ['gen', 'de'], { type: 'number', min: -60, max: 150 }), 'sous 0 : les profondeurs'), field('… à Y', inp(c, ['gen', 'a'], { type: 'number', min: -60, max: 150 })),
      field('Fréquence (0,01 rare – 0,5 partout)', inp(c, ['gen', 'chance'], { type: 'number', min: 0.001, max: 0.9, step: 0.01 }), 'Le fer : 0,2. Seulement là où le monde n\'est pas encore généré.'));
  }
  if (c.type === 'reservoir') P.append(field('Capacité (mB)', inp(c, 'reservoir', { type: 'number', min: 1000, max: 1000000, ph: '8000' })));
  if (c.type === 'cable') P.append(inp(c, ['cable', 'sansPerte'], { type: 'checkbox', label: 'Sans perte (ne compte pas dans les 64 câbles au-delà desquels le courant se perd)' }));
  if (c.type === 'tuyau') P.append(field('Contenance de chaque tuyau (mB)', inp(c, ['tuyau', 'capacite'], { type: 'number', min: 10, max: 1000000, ph: '100' }), 'Le tuyau du jeu : 100.'));
  if (c.type === 'batterie') P.append(field('Énergie gardée (joules)', inp(c, ['batterie', 'capacite'], { type: 'number', min: 1000, max: 1e9, ph: '60000' }), 'La batterie de stockage : 60 000 J.'));
  if (c.type === 'generateur') {
    c.generateur ||= { watts: 40, mode: 'constant' };
    P.append(field('Courant produit (watts)', inp(c, ['generateur', 'watts'], { type: 'number', min: 1, max: 1e6, ph: '40' }), 'Le panneau solaire : 30 W ; le groupe électrogène : 120 W.'),
      field('D\'où vient le courant', inp(c, ['generateur', 'mode'], { options: Object.entries(GEN_MODES), redraw: true })));
    if (c.generateur.mode === 'liquide') {
      const L = E('input', { list: 'me-liquides', value: c.generateur.liquide || '', placeholder: 'petrol, diesel… ou un liquide du mod', on: { change: () => { c.generateur.liquide = L.value.trim() || undefined; touch(); } } });
      P.append(field('Le liquide qu\'il brûle', L), field('… mB par seconde', inp(c, ['generateur', 'debit'], { type: 'number', min: 0.01, max: 1000, step: 0.01, ph: '5' })));
    }
  }
  if (c.type === 'liquide') {
    c.liquide ||= { couleur: '#5aa0ff' };
    const col = E('input', { type: 'color', value: c.liquide.couleur || '#5aa0ff', on: { input: () => { c.liquide.couleur = col.value; touch(); } } });
    P.append(field('Couleur du liquide', col),
      field('Dans une fusée : ce que vaut 1 mB (0 : non)', inp(c, ['liquide', 'fusee'], { type: 'number', min: 0, max: 20, step: 0.1, ph: '0' }), 'Le carburant primaire : 1.'),
      field('Groupe électrogène : mB brûlés par seconde (0 : non)', inp(c, ['liquide', 'groupe'], { type: 'number', min: 0, max: 1000, step: 0.1, ph: '0' }), 'L\'essence : 8.'),
      E('button', { className: 'small', textContent: 'Dessiner le bidon de cette couleur', on: { click: () => { ed.grids.get(c).icone = canisterGrid(c.liquide.couleur || '#5aa0ff'); delete ed.imported.get(c).icone; ed.face = 'icone'; touch(); render(); } } }));
  }
  if (!B) P.append(field('Nombre par case', inp(c, 'pile', { type: 'number', min: 1, max: 64, ph: c.type === 'outil' || c.type === 'arme' ? '1' : c.type === 'liquide' ? '16' : '64' })));
  if (c.type === 'nourriture') P.append(field('Faim rendue (une cuisse : 3, un steak : 8)', inp(c, 'nourriture', { type: 'number', min: 1, max: 24, ph: '4' })));
  if (c.type === 'objet') P.append(inp(c, 'tete', { type: 'checkbox', label: 'Se porte sur la tête (casque, chapeau… : la case de tête de l\'inventaire)' }));
  if (c.type === 'outil' || c.type === 'arme') {
    c.outil ||= { sorte: c.type === 'arme' ? 'sword' : 'pickaxe', niveau: 3 };
    if (c.type === 'outil') P.append(field('Sorte d\'outil', inp(c, ['outil', 'sorte'], { options: SORTES })));
    P.append(field('Niveau (vitesse, solidité)', inp(c, ['outil', 'niveau'], { options: NIVEAUX.map((n, i) => [i, i + ' — ' + n]).slice(1), num: true })));
  }
  if (c.type === 'arme') P.append(field('Dégâts d\'un coup (épée en fer : 6)', inp(c, 'degats', { type: 'number', min: 1, max: 200, ph: '6' })));
  P.append(field('Combustible (secondes de feu ; 0 : non)', inp(c, 'combustible', { type: 'number', min: 0, max: 3600, ph: '0' }), 'Le charbon : 40 s'),
    field('Cuit au four, il devient…', inp(c, 'four', { ref: true, ph: '(rien)' })));
  // ---- machine ----
  if (c.type === 'machine') {
    c.machine ||= { watts: 20, temps: 4, recettes: [] };
    M.append(E('h3', { textContent: 'Machine' }));
    M.append(E('div', { className: 'me-grid' }, field('Courant (watts)', inp(c, ['machine', 'watts'], { type: 'number', min: 0, max: 100000 })), field('Secondes par objet', inp(c, ['machine', 'temps'], { type: 'number', min: 0.2, max: 600, step: 0.1 }))));
    const T = E('div', { className: 'me-recs' });
    c.machine.recettes.forEach((R, i) => {
      const ref = (k) => { const e = E('input', { list: 'me-objets', value: showRef(R[k]), placeholder: k ? 'sortie' : 'entrée' }); e.addEventListener('change', () => { const v = parseRef(e.value); e.classList.toggle('bad', v === undefined); if (v !== undefined) { R[k] = v; touch(); } }); return e; };
      const n = E('input', { type: 'number', min: 1, max: 64, value: R[2] ?? 1, on: { input: () => { R[2] = +n.value || 1; touch(); } } });
      T.append(E('div', { className: 'me-rec' }, ref(0), E('span', { textContent: '→' }), ref(1), n, E('button', { className: 'small', textContent: '✕', on: { click: () => { c.machine.recettes.splice(i, 1); touch(); render(); } } })));
    });
    M.append(T, E('button', { className: 'small', textContent: '+ Recette de la machine', on: { click: () => { c.machine.recettes.push([null, null, 1]); touch(); render(); } } }));
  }
  // ---- recette d'établi ----
  M.append(E('h3', { textContent: 'Recette d\'établi' }));
  M.append(E('p', { className: 'hint', textContent: 'Écris le nom d\'un objet du jeu (la liste s\'ouvre) ou la clé d\'un contenu de ton mod. Vide : case vide.' }));
  const cells = recipeCells(c), grid = E('div', { className: 'me-craft' });
  cells.forEach((v, i) => {
    const e = E('input', { list: 'me-objets', value: showRef(v), placeholder: '—' });
    e.addEventListener('change', () => { const x = parseRef(e.value); e.classList.toggle('bad', x === undefined); if (x !== undefined) { cells[i] = x; setRecipe(c, cells); touch(); } });
    grid.append(e);
  });
  M.append(E('div', { className: 'me-row' }, grid, field('Donne (nombre)', inp(c, ['recette', 'donne'], { type: 'number', min: 1, max: 64, ph: '1' }))));
  // (une forme toute faite : la grille remplie avec la matière, et le bâton du jeu pour les manches)
  const def = { outil: { pickaxe: 'pioche', axe: 'hache', shovel: 'pelle', hoe: 'houe' }[c.outil?.sorte] || 'pioche', arme: 'epee' }[c.type] || (c.tete ? 'casque' : isBlock(c) ? 'bloc' : 'un');
  const shape = E('select', {}, ...Object.entries(SHAPES).map(([k, s]) => E('option', { value: k, textContent: s.nom })));
  shape.value = def;
  const mat = E('input', { list: 'me-objets', placeholder: 'la matière : ex. Lingot de fer', value: ed.lastMat || '' });
  M.append(E('div', { className: 'me-row me-shape' }, E('span', { textContent: 'Forme toute faite :' }), shape, mat,
    E('button', { className: 'small', textContent: 'Remplir la grille', on: { click: () => {
      const v = parseRef(mat.value);
      if (v == null || v === undefined) { mat.classList.add('bad'); G.toast('Écris d\'abord la matière (un objet du jeu, ou un contenu du mod)'); return; }
      ed.lastMat = mat.value;
      c.recette = shapeRecipe(shape.value, v, c.recette?.donne || 1);
      touch(); render();
    } } }),
    c.recette ? E('button', { className: 'small', textContent: 'Vider', on: { click: () => { c.recette = undefined; touch(); render(); } } }) : null));
  // ---- retirer ----
  M.append(E('div', { className: 'me-row' }, E('button', { className: 'small danger', textContent: 'Retirer ce contenu du mod', on: { click: async () => {
    if (!(await G.ask(`Retirer « ${c.nom} » du mod ?`, 'Retirer'))) return;
    ed.mod.contenus.splice(ed.idx, 1);
    ed.idx = Math.min(ed.idx, ed.mod.contenus.length - 1);
    touch(); render();
  } } })));
}
// la grille 3 × 3 de la recette (numéro, clé ou null)
function recipeCells(c) {
  const out = new Array(9).fill(null), R = c.recette;
  if (!R?.grille) return out;
  R.grille.forEach((line, y) => [...line].forEach((ch, x) => { if (ch !== '.' && y < 3 && x < 3) out[y * 3 + x] = R.cles?.[ch] ?? null; }));
  return out;
}
function setRecipe(c, cells) {
  const rows = [0, 1, 2].filter((y) => [0, 1, 2].some((x) => cells[y * 3 + x] != null)), cols = [0, 1, 2].filter((x) => [0, 1, 2].some((y) => cells[y * 3 + x] != null));
  if (!rows.length) { c.recette = undefined; return; }
  const letters = new Map(), cles = {}, grille = [];
  for (let y = rows[0]; y <= rows.at(-1); y++) {
    let line = '';
    for (let x = cols[0]; x <= cols.at(-1); x++) {
      const v = cells[y * 3 + x];
      if (v == null) { line += '.'; continue; }
      const k = typeof v + ':' + v;
      if (!letters.has(k)) { const ch = 'ABCDEFGHI'[letters.size]; letters.set(k, ch); cles[ch] = v; }
      line += letters.get(k);
    }
    grille.push(line);
  }
  c.recette = { grille, cles, donne: c.recette?.donne || 1 };
}

// ---------- Le dessin ----------
function pixelPanel(c) {
  const grids = ed.grids.get(c), imported = ed.imported.get(c), face = ed.face;
  const box = E('div', { className: 'me-px' });
  if (imported[face]) {
    box.append(E('img', { className: 'me-imported', src: imported[face], alt: '' }),
      E('div', { className: 'me-tools' }, E('small', { textContent: 'Image importée telle quelle.' }),
        E('button', { className: 'small', textContent: 'La convertir en pixels hexagonaux (pour la retoucher)', on: { click: () => { const im = new Image(); im.onload = () => { grids[face] = gridFromImage(face, im); delete imported[face]; touch(); render(); }; im.src = imported[face]; } } })));
    return box;
  }
  const g = grids[face];
  pixEd.set(g);
  const colorIn = E('input', { type: 'color', value: pixEd.color, on: { input: () => { pixEd.color = colorIn.value; drawPal(); } } });
  pixEd.onPick = (v) => { colorIn.value = v; drawPal(); };
  const pal = E('div', { className: 'me-pal' });
  const drawPal = () => pal.replaceChildren(...[...new Set([...PALETTE, ...g.cells.filter(Boolean)])].slice(0, 48).map((col) => E('div', { className: col === pixEd.color ? 'sel' : '', style: { background: col }, title: col, on: { click: () => { pixEd.color = col; colorIn.value = col; drawPal(); } } })));
  drawPal();
  const tools = [['brush', 'Pinceau'], ['fill', 'Remplir'], ['pick', 'Pipette'], ['erase', 'Gomme'], ['noise', 'Nuancer']];
  const tb = E('div', { className: 'me-row' }, ...tools.map(([k, t]) => E('button', { className: 'small' + (pixEd.tool === k ? ' on' : ''), textContent: t, on: { click: (ev) => { pixEd.tool = k; tb.querySelectorAll('button').forEach((b) => b.classList.remove('on')); ev.currentTarget.classList.add('on'); } } })));
  const file = E('input', { type: 'file', accept: 'image/png,image/*', hidden: true, on: { change: () => importImage(c, file.files[0], asIs.checked) } });
  const asIs = E('input', { type: 'checkbox' });
  const others = Object.keys(grids).filter((f) => f !== face && f !== 'icone' && face !== 'icone');
  const grain = E('input', { type: 'checkbox', checked: g.grain, on: { change: (ev) => { g.grain = ev.target.checked; pixEd.draw(); touch(); preview(); } } });
  // (générer une texture, ou une icône, à la couleur du pinceau)
  const isIcon = face === 'icone';
  const gen = E('select', {}, ...Object.entries(isIcon ? ICON_SHAPES : PATTERNS).filter(([k]) => k !== 'uni').map(([k, t]) => E('option', { value: k, textContent: t })));
  gen.value = ed.lastGen?.[isIcon ? 1 : 0] || gen.value;
  const generate = () => {
    pixEd.pushUndo();
    const ng = isIcon ? iconGrid(gen.value, pixEd.color) : patternGrid(face, gen.value, pixEd.color, (Math.random() * 1e6) | 0);
    g.cells = ng.cells; g.grain = ng.grain; grain.checked = g.grain;
    ed.lastGen = isIcon ? [ed.lastGen?.[0], gen.value] : [gen.value, ed.lastGen?.[1]];
    pixEd.draw(); touch(); preview();
  };
  box.append(pixEd.cv, E('div', { className: 'me-tools' },
    tb, E('div', { className: 'me-row' }, colorIn, E('small', { textContent: 'clic droit : gommer' })), pal,
    E('div', { className: 'me-gen' }, E('small', { textContent: isIcon ? 'Une icône toute faite, à la couleur choisie :' : 'Une texture toute faite, à la couleur choisie (re-clique : une autre) :' }),
      E('div', { className: 'me-row' }, gen, E('button', { className: 'small', textContent: 'Générer', on: { click: generate } }))),
    E('label', { className: 'c' }, grain, 'Grain (légères nuances, comme les textures du jeu)'),
    E('div', { className: 'me-row' },
      E('button', { className: 'small', textContent: 'Annuler', on: { click: () => pixEd.back() } }),
      E('button', { className: 'small', textContent: 'Tout remplir', on: { click: () => { pixEd.pushUndo(); g.cells = g.cells.map(() => pixEd.color); pixEd.draw(); touch(); preview(); } } })),
    ...others.map((f) => E('button', { className: 'small', textContent: 'Copier depuis ' + ({ cote: 'les côtés', haut: 'le dessus', bas: 'le dessous' })[f], on: { click: () => { pixEd.pushUndo(); g.cells = grids[f].cells.slice(); g.grain = grids[f].grain; pixEd.draw(); touch(); preview(); } } })),
    E('button', { className: 'small', textContent: 'Importer une image…', on: { click: () => file.click() } }),
    E('label', { className: 'c' }, asIs, 'L\'importer telle quelle (sans la convertir)'), file,
    E('small', { textContent: face === 'icone' ? 'Icône : 18 × 20 pixels ; le contour sombre se fait tout seul.' : 'Face de bloc : 16 × 18 pixels hexagonaux, comme les blocs du jeu.' })));
  return box;
}
function importImage(c, f, asIs) {
  if (!f) return;
  const face = ed.face, rd = new FileReader();
  rd.onload = () => {
    const im = new Image();
    im.onload = () => {
      if (asIs) {
        // (gardée en PNG, pas plus grande que 512 de côté)
        const k = Math.min(1, 512 / Math.max(im.width, im.height)), cv = E('canvas', { width: Math.round(im.width * k), height: Math.round(im.height * k) });
        cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height);
        ed.imported.get(c)[face] = cv.toDataURL('image/png');
        delete ed.grids.get(c)[face];
      } else ed.grids.get(c)[face] = gridFromImage(face, im);
      touch(); render();
    };
    im.src = rd.result;
  };
  rd.readAsDataURL(f);
}
// l'image d'une face (canvas ou <img>)
function faceImage(c, f) {
  const im = ed.imported.get(c)?.[f];
  if (im) { const i = new Image(); i.src = im; return i; }
  const g = ed.grids.get(c)?.[f];
  return g ? renderGrid(g) : null;
}
let prevT = 0;
function preview() {
  clearTimeout(prevT);
  prevT = setTimeout(() => {
    const cv = $('me-prev'), c = cur();
    if (!cv || !c) return;
    const go = (o) => drawPreview(cv, o);
    if (!isBlock(c)) { const icon = faceImage(c, 'icone'); if (icon instanceof HTMLImageElement && !icon.complete) icon.onload = () => go({ icon }); else go({ icon }); return; }
    const side = faceImage(c, 'cote'), top = c.faces?.haut ? faceImage(c, 'haut') : side;
    const wait = [side, top].filter((im) => im instanceof HTMLImageElement && !im.complete);
    const draw = () => go({ side, top, light: +c.lumiere || 0 });
    if (wait.length) wait.forEach((im) => (im.onload = draw)); else draw();
  }, 60);
}

// ---------- Enregistrer, quitter ----------
// -> le mod enregistré, ou null
function save() {
  const M = ed.mod;
  if (!M.nom?.trim()) { G.toast('Donne un nom à ton mod'); return null; }
  if (ed.isNew) M.id = slugify(M.nom, 30);
  if (!M.id) { G.toast('Le nom du mod doit contenir des lettres ou des chiffres'); return null; }
  if (ed.isNew && mods.some((m) => m.id === M.id)) { G.toast(`Un mod « ${M.id} » existe déjà : choisis un autre nom`); return null; }
  // les images : rendues depuis les dessins (ou importées telles quelles)
  for (const c of M.contenus) {
    const grids = ed.grids.get(c) || {}, imported = ed.imported.get(c) || {}, px = {}, images = {};
    for (const f of facesNeeded(c)) {
      if (imported[f]) images[f] = imported[f];
      else { grids[f] ||= newGrid(f, f === 'icone' ? '#c0c6d0' : '#8a8f99'); images[f] = renderGrid(grids[f]).toDataURL('image/png'); }
    }
    for (const [f, g] of Object.entries(grids)) if (g && !imported[f] && images[f]) px[f] = packGrid(g); // (les faces utilisées)
    c.images = images;
    c.pixels = px;
  }
  let clean;
  try { clean = cleanMod(M); } catch (e) { G.toast(e.message); return null; }
  const old = mods.find((m) => m.id === M.id);
  clean.actif = old ? old.actif : true;
  const before = mods;
  mods = old ? mods.map((m) => (m === old ? clean : m)) : [...mods, clean];
  if (!saveMods(mods)) { mods = before; G.toast('Plus de place pour ranger le mod (images importées trop grosses ?)'); return null; }
  for (const c of M.contenus) delete c.fresh;
  ed.isNew = false;
  ed.dirty = false;
  selId = clean.id;
  const nErr = ed.check?.list.filter((x) => x.lvl === 'err').length || 0;
  G.toast(`Mod « ${clean.nom} » enregistré ✓ (relance le jeu pour l'essayer)` + (nErr ? ` — attention : ${nErr} problème(s), voir « Vérification »` : ''));
  render();
  return clean;
}
async function leave() {
  if (ed?.dirty && !(await G.ask('Quitter sans enregistrer les changements du mod ?', 'Quitter'))) return;
  ed = null;
  $('modedit').replaceChildren();
  G.show('mods');
}
