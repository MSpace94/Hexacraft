// Skins du joueur : fichiers PNG 64x64 (format des skins Minecraft) du dossier
// texture/entites/joueur/skins/, listés dans liste.json : [{ "fichier": "x.png", "nom": "Nom" }].
// Pour ajouter une skin : mettre le PNG dans ce dossier et l'ajouter à la liste.
// "exclusif": true : skin réservée aux comptes qui l'ont obtenue (code cadeau, voir account.js
// et supabase/schema.sql) ; les autres ne peuvent pas la choisir (mais la voient en multijoueur).
// "admin": true : skin réservée aux administrateurs (cachée aux autres dans la garde-robe).
//
// Le skin perso : chaque joueur peut importer UN skin à lui (PNG 64x64, ou 64x32 à l'ancienne),
// gardé sur cet appareil (localStorage) ; son choix s'appelle 'perso'. En multijoueur, il est
// envoyé tel quel (une image data:, quelques ko) : les autres le voient.
//
// Les couches : la couche extérieure de la skin (chapeau, veste, manches, pantalon) se montre ou
// se cache, comme dans Minecraft (masque de 4 bits, voir LAYERS).
//
// En multijoueur, chacun envoie sa « spec » : le nom de son fichier (ou l'image de son skin perso),
// suivie de #masque si des couches sont cachées. Les autres la voient s'ils ont le fichier (même
// version du jeu), sinon ils voient la skin par défaut.
export const SKIN_DIR = 'texture/entites/joueur/skins/';
export const DEFAULT_SKIN = 'defaut.png';
export const CUSTOM = 'perso';
const FILE_RE = /^[\w-]{1,40}\.png$/;
const DATA_RE = /^data:image\/png;base64,[A-Za-z0-9+/=]+$/;
export const DATA_MAX = 30000; // (taille maximale d'un skin perso, en caractères)
const CUSTOM_KEY = 'hexacraft.skin.perso';

// Les couches extérieures : [bit, nom]
export const LAYERS = [[1, 'Chapeau'], [2, 'Veste'], [4, 'Manches'], [8, 'Pantalon']];
export const ALL_LAYERS = 15;

let list = [{ file: DEFAULT_SKIN, name: 'Défaut' }];

export async function loadSkins() {
  try {
    const data = await (await fetch(SKIN_DIR + 'liste.json')).json();
    const ok = (Array.isArray(data) ? data : [])
      .filter((s) => s && FILE_RE.test(s.fichier))
      .map((s) => ({ file: s.fichier, name: String(s.nom || s.fichier.replace(/\.png$/, '')).slice(0, 24), exclusive: s.exclusif === true, admin: s.admin === true }));
    if (ok.length) list = ok;
  } catch { /* liste illisible : skin par défaut seulement */ }
  return list;
}

export const skins = () => list;
// Skins qu'on peut choisir : toutes, sauf les skins réservées qu'on n'a pas (owned : Set de fichiers)
// et celles des administrateurs (admin : vrai pour eux)
export const skinsFor = (owned, admin = false) => list.filter((s) => (!s.exclusive || owned?.has(s.file)) && (!s.admin || admin));

// ---------- Le skin perso (un seul, sur cet appareil) ----------
const store = (() => { try { return localStorage; } catch { return null; } })();
export function customSkin() {
  try { const s = store?.getItem(CUSTOM_KEY); return s && DATA_RE.test(s) && s.length <= DATA_MAX ? s : null; } catch { return null; }
}
// -> true, ou false (pas pu le garder)
export function setCustomSkin(data) {
  try {
    if (!data) { store?.removeItem(CUSTOM_KEY); return true; }
    if (!DATA_RE.test(data) || data.length > DATA_MAX) return false;
    store?.setItem(CUSTOM_KEY, data);
    return true;
  } catch { return false; }
}
// Un fichier PNG choisi par le joueur -> l'image de son skin (64x64, couches nettoyées), ou une
// erreur (Error : son message s'affiche)
export async function importSkinFile(file) {
  if (!file || file.size > 200000) throw new Error('Image trop lourde (200 ko au plus)');
  const url = await new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = () => rej(new Error('Fichier illisible')); r.readAsDataURL(file); });
  const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error("Ce n'est pas une image PNG")); i.src = url; });
  if (img.width !== 64 || (img.height !== 64 && img.height !== 32)) throw new Error(`Un skin fait 64 × 64 pixels (ou 64 × 32) : celle-ci fait ${img.width} × ${img.height}`);
  const { normalizeSkin } = await import('./character.js?v=1.2.0-mx5oyu98');
  const data = normalizeSkin(img).toDataURL('image/png');
  if (data.length > DATA_MAX) throw new Error('Image trop détaillée pour un skin');
  return data;
}

// ---------- Fichier, adresse, spec ----------
const isData = (s) => typeof s === 'string' && s.length <= DATA_MAX && DATA_RE.test(s);
// Fichier de skin connu (sinon celui par défaut) ; 'perso' s'il y a un skin perso
export const skinFile = (file) => (file === CUSTOM && customSkin() ? CUSTOM : list.some((s) => s.file === file) ? file : list[0].file);
// L'adresse de l'image : un fichier de la liste, le skin perso, ou une image reçue
export function skinUrl(file) {
  if (file === CUSTOM) return customSkin() || SKIN_DIR + list[0].file;
  if (isData(file)) return file;
  return SKIN_DIR + skinFile(file);
}
// Ce qu'on envoie aux autres joueurs : le fichier (ou l'image du skin perso) et les couches cachées
export function skinSpec(file, layers = ALL_LAYERS) {
  const src = file === CUSTOM ? customSkin() || list[0].file : skinFile(file);
  return src + ((layers & ALL_LAYERS) !== ALL_LAYERS ? '#' + (layers & ALL_LAYERS) : '');
}
// Une spec reçue -> { url, layers } (toujours sûre : sinon la skin par défaut)
export function parseSpec(s) {
  s = typeof s === 'string' ? s : '';
  let layers = ALL_LAYERS;
  const m = /#(\d{1,2})$/.exec(s);
  if (m) { layers = +m[1] & ALL_LAYERS; s = s.slice(0, m.index); }
  return { url: isData(s) ? s : SKIN_DIR + skinFile(s), layers };
}
// (une spec reçue est-elle lisible ? sa taille seulement : parseSpec fait le reste)
export const specOk = (s) => typeof s === 'string' && s.length <= DATA_MAX + 4;
