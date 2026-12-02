// Les mods des joueurs : des fichiers .hexamod (du JSON) qui ajoutent des blocs, objets, minerais,
// machines, nourritures, outils, armes, câbles, batteries, générateurs, tuyaux et liquides, comme les
// contenus de l'atelier (voir contenus-reg.js, src/contenus/_modele.js). Ils se créent dans le jeu
// (écran Mods, voir modsui.js), s'exportent et s'importent. Rangés dans le navigateur (localStorage).
//
// Un mod n'a que des données (pas de code : un mod venu d'Internet ne peut rien faire d'autre
// qu'ajouter du contenu). Ils s'appliquent au lancement du jeu : un mod importé, activé ou retiré
// demande de relancer.
//
// Les numéros : chaque contenu d'un mod reçoit un numéro (14000 à 16383) gardé une fois pour toutes
// (hexacraft.mods.nums), car les mondes gardent les numéros. Un mod retiré ou désactivé laisse à sa
// place un bloc ou un objet « mod absent » : les mondes qui l'utilisaient restent lisibles, et ses
// blocs reviennent si on le remet.
//
// Le format (.hexamod) :
//   { format: 'hexamod', version: 1, id: 'mon-mod', nom, auteur, versionMod, description,
//     contenus: [ { cle, type, nom, ... (comme un contenu de l'atelier, sans num ni code),
//                   images: { cote, haut, bas, icone : 'data:image/png;base64,...' },
//                   pixels: { ... les dessins, pour les retoucher } } ] }

export const MOD_FORMAT = 'hexamod', MOD_VERSION = 1, MOD_EXT = '.hexamod';
export const MOD_BASE = 14000, MOD_MAX = 16383;
const KEY = 'hexacraft.mods', NUMS_KEY = 'hexacraft.mods.nums';
// (les types de contenu : voir TYPES dans contenus-reg.js ; recopiés ici, contenus-reg.js importe ce module)
export const MOD_TYPES = ['bloc', 'minerai', 'machine', 'reservoir', 'cable', 'generateur', 'batterie', 'tuyau', 'liquide', 'objet', 'nourriture', 'outil', 'arme'];
export const BLOCK_TYPES = ['bloc', 'minerai', 'machine', 'reservoir', 'cable', 'generateur', 'batterie', 'tuyau'];
const LIMITS = { contenus: 300, image: 800000, fichier: 20e6 };

const store = (() => { try { return typeof localStorage !== 'undefined' ? localStorage : null; } catch { return null; } })();
const readJSON = (k, d) => { try { const v = JSON.parse(store?.getItem(k) || 'null'); return v ?? d; } catch { return d; } };

// ---------- Nettoyage (tout ce qui vient d'un fichier passe par là) ----------
export const slugify = (s, n = 40) => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, n);
// (un texte affiché : sans balises, sans caractères de contrôle)
export const cleanText = (s, n = 80) => String(s ?? '').replace(/[<>\u0000-\u001f\u007f]/g, '').trim().slice(0, n);
const isPng = (s) => typeof s === 'string' && s.length < LIMITS.image && /^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(s);
const finite = (v) => (v === null || v === undefined || v === '' ? undefined : Number.isFinite(+v) ? +v : undefined);
const bool = (v) => (v === true ? true : undefined);
// une référence à un objet : un numéro du jeu, ou la clé d'un contenu du mod
const refOf = (v) => (Number.isInteger(v) && v > 0 && v < 65536 ? v : typeof v === 'string' && /^\d{1,5}$/.test(v) ? +v : typeof v === 'string' && /^[a-z0-9-]{1,40}$/.test(v) ? v : null);
const color = (v, d) => (typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v) ? v : d);
function cleanPixels(o) {
  const out = {};
  for (const f of ['cote', 'haut', 'bas', 'icone']) {
    const g = o?.[f];
    if (!g || typeof g.d !== 'string' || g.d.length > 1000 || !Array.isArray(g.p) || g.p.length > 62) continue;
    out[f] = { p: g.p.map((c) => color(c, '#000000')), d: g.d.replace(/[^0-9a-zA-Z.]/g, '.'), grain: g.grain ? 1 : 0 };
  }
  return out;
}
// Un contenu : seulement ce que le jeu sait lire (jamais de code)
export function cleanContent(c) {
  if (!c || typeof c !== 'object') return null;
  const cle = slugify(c.cle);
  if (!cle || !MOD_TYPES.includes(c.type)) return null;
  const o = { cle, type: c.type, nom: cleanText(c.nom) || cle };
  if (typeof c.categorie === 'string' && /^[a-z]{2,8}$/.test(c.categorie)) o.categorie = c.categorie;
  if (c.actif === false) o.actif = false;
  if (BLOCK_TYPES.includes(c.type)) {
    if (c.faces?.haut || c.faces?.bas) o.faces = { haut: !!c.faces.haut, bas: !!c.faces.bas };
    if (c.solide === false) o.solide = false;
    Object.assign(o, { transparent: bool(c.transparent), ressort: bool(c.ressort), incassable: bool(c.incassable), pioche: bool(c.pioche), lumiere: finite(c.lumiere) });
    if (typeof c.durete === 'string' && /^[a-z]{2,10}$/.test(c.durete)) o.durete = c.durete;
    if (Array.isArray(c.donne) && refOf(c.donne[0]) != null) o.donne = [refOf(c.donne[0]), finite(c.donne[1]) || 1];
    if (c.explosif) o.explosif = { puissance: finite(c.explosif.puissance) || 1, meche: finite(c.explosif.meche) || 4 };
    if (c.type === 'minerai' && c.gen) o.gen = { de: finite(c.gen.de) ?? 5, a: finite(c.gen.a) ?? 40, chance: finite(c.gen.chance) ?? 0.1 };
    if (c.type === 'machine') o.machine = { watts: finite(c.machine?.watts) ?? 20, temps: finite(c.machine?.temps) ?? 4, recettes: (Array.isArray(c.machine?.recettes) ? c.machine.recettes : []).slice(0, 64).map((r) => [refOf(r?.[0]), refOf(r?.[1]), finite(r?.[2]) || 1]).filter((r) => r[0] != null && r[1] != null) };
    if (c.type === 'reservoir') o.reservoir = finite(c.reservoir) || 8000;
    if (c.type === 'cable') o.cable = { sansPerte: !!c.cable?.sansPerte };
    if (c.type === 'tuyau' && finite(c.tuyau?.capacite)) o.tuyau = { capacite: finite(c.tuyau.capacite) };
    if (c.type === 'batterie') o.batterie = { capacite: finite(c.batterie?.capacite) || 60000 };
    if (c.type === 'generateur') {
      const G = c.generateur || {};
      o.generateur = { watts: finite(G.watts) || 40, mode: typeof G.mode === 'string' ? G.mode.slice(0, 12) : 'constant' };
      if (o.generateur.mode === 'liquide') Object.assign(o.generateur, { liquide: typeof G.liquide === 'string' ? G.liquide.replace(/[^a-z0-9_-]/g, '').slice(0, 50) : 'petrol', debit: finite(G.debit) || 5 });
    }
  } else {
    if (c.type === 'liquide') o.liquide = { couleur: color(c.liquide?.couleur, '#5aa0ff'), fusee: finite(c.liquide?.fusee) || 0, groupe: finite(c.liquide?.groupe) || 0 };
    o.pile = finite(c.pile);
    if (c.type === 'nourriture') o.nourriture = finite(c.nourriture) || 4;
    if (c.type === 'objet' && c.tete) o.tete = true; // (se porte sur la tête)
    if (c.type === 'outil' || c.type === 'arme') o.outil = { sorte: ['pickaxe', 'axe', 'shovel', 'sword', 'hoe'].includes(c.outil?.sorte) ? c.outil.sorte : c.type === 'arme' ? 'sword' : 'pickaxe', niveau: finite(c.outil?.niveau) || 3 };
    if (c.type === 'arme') o.degats = finite(c.degats) || 6;
  }
  o.combustible = finite(c.combustible) || undefined;
  if (refOf(c.four) != null) o.four = refOf(c.four);
  if (c.recette && Array.isArray(c.recette.grille) && c.recette.grille.length) {
    const grille = c.recette.grille.slice(0, 3).map((l) => String(l).slice(0, 3).replace(/[^A-I.]/g, '.'));
    const cles = {};
    for (const ch of new Set(grille.join('').replace(/\./g, ''))) { const r = refOf(c.recette.cles?.[ch]); if (r != null) cles[ch] = r; }
    o.recette = { grille, cles, donne: finite(c.recette.donne) || 1 };
  }
  const images = {};
  for (const f of ['cote', 'haut', 'bas', 'icone']) if (isPng(c.images?.[f])) images[f] = c.images[f];
  o.images = images;
  const px = cleanPixels(c.pixels);
  if (Object.keys(px).length) o.pixels = px;
  for (const k of Object.keys(o)) if (o[k] === undefined) delete o[k];
  return o;
}
// Les faces dont un contenu a besoin (images)
export const facesNeeded = (c) => (BLOCK_TYPES.includes(c.type) ? ['cote', ...(c.faces?.haut ? ['haut'] : []), ...(c.faces?.bas ? ['bas'] : [])] : ['icone']);
// Un mod (lu d'un fichier, ou de l'éditeur) : propre, ou une erreur (Error : son message s'affiche)
export function cleanMod(raw) {
  if (!raw || typeof raw !== 'object') throw new Error("Ce n'est pas un mod HexaCraft");
  if (raw.format !== undefined && raw.format !== MOD_FORMAT) throw new Error("Ce n'est pas un mod HexaCraft (.hexamod)");
  if (raw.version > MOD_VERSION) throw new Error('Ce mod est fait pour une version plus récente du jeu');
  const nom = cleanText(raw.nom, 60);
  const id = slugify(raw.id || nom, 30);
  if (!id) throw new Error('Le mod n\'a pas de nom');
  const list = Array.isArray(raw.contenus) ? raw.contenus.slice(0, LIMITS.contenus) : [];
  const seen = new Set(), contenus = [];
  for (const c of list) { const o = cleanContent(c); if (o && !seen.has(o.cle)) { seen.add(o.cle); contenus.push(o); } }
  return {
    id, nom: nom || id, auteur: cleanText(raw.auteur, 40), versionMod: cleanText(raw.versionMod, 16) || '1.0',
    description: cleanText(raw.description, 600), actif: raw.actif !== false, contenus,
  };
}

// ---------- Fichiers ----------
// Le texte d'un fichier .hexamod
export function exportText(mod) {
  const m = cleanMod(mod);
  delete m.actif;
  return JSON.stringify({ format: MOD_FORMAT, version: MOD_VERSION, ...m });
}
// Le texte d'un fichier -> un mod propre (Error si ce n'en est pas un)
export function parseFile(text) {
  if (typeof text !== 'string' || text.length > LIMITS.fichier) throw new Error('Fichier trop gros pour un mod');
  let raw;
  try { raw = JSON.parse(text); } catch { throw new Error("Ce fichier n'est pas un mod HexaCraft (illisible)"); }
  if (raw?.format !== MOD_FORMAT) throw new Error("Ce n'est pas un mod HexaCraft (.hexamod)");
  return cleanMod(raw);
}

// ---------- Les mods rangés ----------
export function loadMods() {
  const list = readJSON(KEY, []);
  if (!Array.isArray(list)) return [];
  const out = [];
  for (const m of list) { try { out.push(cleanMod(m)); } catch { /* (illisible : ignoré) */ } }
  return out;
}
// -> true, ou false (plus de place)
export function saveMods(list) {
  if (!store) return false;
  try { store.setItem(KEY, JSON.stringify(list)); return true; } catch { return false; }
}
// (une empreinte : un changement à appliquer en relançant le jeu ?)
export const modsStamp = (list) => JSON.stringify(list.filter((m) => m.actif).map((m) => [m.id, m.contenus.filter((c) => c.actif !== false).map((c) => JSON.stringify(c))]));

// ---------- Au lancement : les contenus des mods actifs, avec leurs numéros ----------
// (clé d'un contenu dans le jeu : m-<mod>-<clé>, pour que deux mods aient des clés à eux)
export const gameKey = (modId, cle) => 'm-' + modId + '-' + cle;
function hashStr(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; }
function resolve() {
  // (dans un thread de travail : la liste toute faite, envoyée par le jeu, voir worker.js)
  if (typeof self !== 'undefined' && Array.isArray(self.__HEXA_MODS)) return self.__HEXA_MODS;
  if (!store) return [];
  const mods = loadMods().filter((m) => m.actif);
  const nums = readJSON(NUMS_KEY, {});
  const taken = new Set(Object.values(nums).map((v) => v?.[0]));
  let changed = false;
  const out = [];
  for (const m of mods) {
    const own = new Set(m.contenus.map((c) => c.cle));
    const map = (v) => (typeof v === 'string' && own.has(v) ? gameKey(m.id, v) : v);
    for (const c0 of m.contenus) {
      if (c0.actif === false) continue;
      const k = m.id + '/' + c0.cle, isB = BLOCK_TYPES.includes(c0.type) ? 1 : 0;
      let n = nums[k]?.[0];
      if (!Number.isInteger(n)) {
        const span = MOD_MAX - MOD_BASE + 1;
        let i = hashStr(k) % span, tries = 0;
        while (taken.has(MOD_BASE + i) && tries++ < span) i = (i + 1) % span;
        if (tries >= span) { console.warn('mods : plus de numéros libres'); continue; }
        n = MOD_BASE + i;
        taken.add(n);
      }
      if (!nums[k] || nums[k][1] !== isB || nums[k][2] !== c0.nom) { nums[k] = [n, isB, c0.nom]; changed = true; }
      const c = { ...c0, cle: gameKey(m.id, c0.cle), num: n, mod: m.id };
      if (Array.isArray(c.donne)) c.donne = [map(c.donne[0]), c.donne[1]];
      if (c.four != null) c.four = map(c.four);
      if (c.recette) c.recette = { ...c.recette, cles: Object.fromEntries(Object.entries(c.recette.cles || {}).map(([a, b]) => [a, map(b)])) };
      if (c.machine) c.machine = { ...c.machine, recettes: c.machine.recettes.map((r) => [map(r[0]), map(r[1]), r[2]]) };
      // (un générateur qui brûle un liquide du mod : sa clé dans les réseaux, voir liquidKey)
      if (c.generateur?.liquide && own.has(c.generateur.liquide)) c.generateur = { ...c.generateur, liquide: gameKey(m.id, c.generateur.liquide) };
      out.push(c);
    }
  }
  // les numéros des mods absents (retirés, désactivés) : des blocs et objets « mod absent »
  const used = new Set(out.map((c) => c.num));
  for (const [k, v] of Object.entries(nums)) {
    if (!Array.isArray(v) || !Number.isInteger(v[0]) || used.has(v[0])) continue;
    out.push({ cle: 'mod-absent-' + v[0], num: v[0], type: v[1] ? 'bloc' : 'objet', nom: cleanText(v[2] || k) + ' (mod absent)', absent: k.split('/')[0], durete: 'stone' });
  }
  if (changed) { try { store.setItem(NUMS_KEY, JSON.stringify(nums)); } catch { /* (plein) */ } }
  return out;
}
// Les contenus des mods (pour contenus-reg.js) ; sans les images, pour les threads de travail
export const MOD_CONTENTS = resolve();
export const modContentsForWorkers = () => MOD_CONTENTS.map(({ images, pixels, ...c }) => c);
// L'état au lancement (l'écran Mods compare : faut-il relancer ?)
export const BOOT_STAMP = store && !(typeof self !== 'undefined' && Array.isArray(self.__HEXA_MODS)) ? modsStamp(loadMods()) : '';
