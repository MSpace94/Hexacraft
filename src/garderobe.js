// La garde-robe (écran titre, menu du jeu) : le personnage en grand (il tourne, on le fait tourner
// en le glissant), et à côté les skins, les capes et les couches de la skin, en cartes :
// - Skins : toutes, avec un aperçu de face ; les réservées pas encore obtenues sont grisées. Une
//   case « Mon skin » : on importe UN skin à soi (PNG 64x64), qui remplace le précédent.
// - Capes : par familles (spéciales, fêtes, champions, offertes, carnet, niveaux) ; une cape pas
//   encore débloquée s'essaie (aperçu sur le personnage) mais ne se porte pas : la carte dit
//   comment l'obtenir.
// - Couches : montrer ou cacher le chapeau, la veste, les manches, le pantalon (voir LAYERS).
// Rien n'est enregistré ici : main.js garde le choix (options), voir g ci-dessous.
import { SkinView } from './skinview.js?v=1.2.0-mx5oyu98';
import { skins, skinUrl, customSkin, setCustomSkin, importSkinFile, CUSTOM, LAYERS, ALL_LAYERS } from './skins.js?v=1.2.0-mx5oyu98';
import { CAPES, capeImage, capeInfo, feastOn } from './capes.js?v=1.2.0-mx5oyu98';
import { skinCanvas, drawSkinFront } from './character.js?v=1.2.0-mx5oyu98';

const $ = (id) => document.getElementById(id);
const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt !== undefined) e.textContent = txt; return e; };

// Familles de capes : [clé, titre, filtre]
const FAMILIES = [
  ['spec', 'Spéciales', (c) => c.admin || c.top],
  ['fete', 'Fêtes', (c) => !!c.feast],
  ['don', 'Offertes', (c) => !!c.gift],
  ['carnet', "Carnet d'exploration", (c) => !!c.journal],
  ['niv', 'Niveaux du compte', (c) => c.level > 0],
];

export class Wardrobe {
  // g = { skin(), setSkin(file), mySkins(), cape(), setCape(id), myCapes(), layers(), setLayers(m),
  //       style(), loggedIn(), level(), isAdmin(), owned(), toast(msg), back() }
  constructor(g) {
    this.g = g;
    this.tab = 'skins';
    this.try = null; // la cape essayée (pas débloquée)
    this.view = null;
    $('wr-back').addEventListener('click', () => g.back());
    for (const b of document.querySelectorAll('#scr-wardrobe .wr-tab')) b.addEventListener('click', () => { this.tab = b.dataset.tab; this.render(); });
    const file = $('wr-file');
    file.addEventListener('change', async () => {
      const f = file.files[0];
      file.value = '';
      if (!f) return;
      try {
        const data = await importSkinFile(f);
        if (!setCustomSkin(data)) throw new Error('Pas assez de place pour garder ce skin');
        g.setSkin(CUSTOM, true);
        g.toast('Ton skin est importé et enfilé');
      } catch (e) { g.toast(e.message || 'Skin illisible'); }
      this.render();
    });
  }
  open() {
    if (!this.view) this.view = new SkinView($('wr-view'));
    this.try = null;
    this.refreshView();
    this.view.start();
    this.render();
  }
  close() { this.view?.stop(); this.try = null; }

  refreshView() {
    const g = this.g;
    this.view.setSkin(skinUrl(g.skin()), g.style(), g.layers());
    this.view.setCape(this.try ?? g.cape() ?? '');
    const s = this.skinOf(g.skin()), c = capeInfo(this.try ?? g.cape());
    $('wr-now').textContent = (s?.name || 'Défaut') + ' · ' + (c ? c.name : 'sans cape');
    $('wr-try').textContent = this.try ? 'Essai : ' + capeInfo(this.try).name + ' (pas encore débloquée)' : '';
  }
  skinOf(file) { return file === CUSTOM ? { name: 'Mon skin' } : skins().find((s) => s.file === file); }

  render() {
    for (const b of document.querySelectorAll('#scr-wardrobe .wr-tab')) b.classList.toggle('on', b.dataset.tab === this.tab);
    const body = $('wr-body');
    body.replaceChildren();
    if (this.tab === 'skins') this.renderSkins(body);
    else if (this.tab === 'capes') this.renderCapes(body);
    else this.renderLayers(body);
    this.refreshView();
  }

  // une carte : sa vignette (une toile), son nom, une ligne en dessous ; on = portée, locked = grisée
  card(thumb, name, sub, { on = false, locked = false, onClick, title = '' } = {}) {
    const c = el('button', 'wr-card' + (on ? ' on' : '') + (locked ? ' locked' : ''));
    c.type = 'button';
    c.title = title || name;
    const pic = el('div', 'wr-pic');
    if (thumb) pic.appendChild(thumb);
    c.append(pic, el('b', '', name));
    if (sub) c.appendChild(el('span', '', sub));
    if (onClick) c.addEventListener('click', onClick);
    return c;
  }
  skinThumb(url) {
    const cv = el('canvas');
    cv.width = 64; cv.height = 128;
    skinCanvas(url).then((src) => drawSkinFront(src, cv, this.g.layers(), 4));
    return cv;
  }

  renderSkins(body) {
    const g = this.g, mine = new Set(g.mySkins().map((s) => s.file)), cur = g.skin();
    const grid = el('div', 'wr-grid');
    // la case du skin perso
    const own = customSkin();
    if (own) {
      const c = this.card(this.skinThumb(own), 'Mon skin', 'importé', { on: cur === CUSTOM, onClick: () => { g.setSkin(CUSTOM); this.render(); } });
      grid.appendChild(c);
    }
    const add = this.card(null, own ? 'Remplacer mon skin' : 'Importer mon skin', 'PNG 64 × 64', { onClick: () => $('wr-file').click(), title: 'Un seul skin à toi : en importer un autre remplace le précédent' });
    add.classList.add('wr-add');
    add.querySelector('.wr-pic').textContent = '+';
    grid.appendChild(add);
    for (const s of skins()) {
      if (s.admin && !g.isAdmin()) continue; // (les skins des administrateurs : cachées aux autres)
      const ok = mine.has(s.file);
      grid.appendChild(this.card(this.skinThumb(skinUrl(s.file)), s.name, s.admin ? 'administrateurs' : s.exclusive ? (ok ? 'réservée' : '🔒 code cadeau') : '', {
        on: cur === s.file, locked: !ok,
        title: ok ? s.name : s.name + ' : skin réservée, elle se débloque avec un code cadeau',
        onClick: () => { if (!ok) { g.toast('« ' + s.name + ' » se débloque avec un code cadeau'); return; } g.setSkin(s.file); this.render(); },
      }));
    }
    body.appendChild(grid);
    if (own) {
      const rm = el('button', 'wr-small', 'Retirer mon skin importé');
      rm.addEventListener('click', () => { setCustomSkin(null); if (g.skin() === CUSTOM) g.setSkin(skins()[0].file); g.toast('Skin importé retiré'); this.render(); });
      body.appendChild(rm);
    }
    body.appendChild(el('p', 'wr-note', 'Un skin se dessine sur une image PNG de 64 × 64 pixels, au format des skins Minecraft (les vieux skins de 64 × 32 marchent aussi). Ton skin importé reste sur cet appareil ; en multijoueur, les autres joueurs le voient.'));
  }

  capeThumb(id) {
    const cv = el('canvas');
    cv.width = 40; cv.height = 64;
    const img = id ? capeImage(id) : null;
    if (img) { const x = cv.getContext('2d'); x.imageSmoothingEnabled = false; x.drawImage(img, 0, 0, cv.width, cv.height); }
    return cv;
  }
  lockText(c) {
    if (!this.g.loggedIn()) return 'compte';
    if (c.level) return 'niveau ' + c.level;
    if (c.feast) return feastOn(c) ? 'pendant la fête' : 'à sa fête';
    if (c.gift) return 'offerte';
    if (c.journal) return 'carnet';
    if (c.top) return 'N°1 du classement';
    return '';
  }
  renderCapes(body) {
    const g = this.g, mine = new Set(g.myCapes().map((c) => c.id)), cur = this.try ?? g.cape() ?? '';
    if (!g.loggedIn()) body.appendChild(el('p', 'wr-note warn', 'Connecte-toi à ton compte (écran Compte) pour porter une cape : tu peux quand même les essayer ici.'));
    const head = el('div', 'wr-grid');
    head.appendChild(this.card(this.capeThumb(''), 'Sans cape', '', { on: !cur, onClick: () => { this.try = null; g.setCape(''); this.render(); } }));
    body.appendChild(head);
    for (const [, title, keep] of FAMILIES) {
      const list = CAPES.filter((c) => keep(c) && (!c.admin || g.isAdmin()));
      if (!list.length) continue;
      const have = list.filter((c) => mine.has(c.id)).length;
      body.appendChild(el('h3', 'wr-fam', title + ' · ' + have + ' / ' + list.length));
      const grid = el('div', 'wr-grid capes');
      for (const c of list) {
        const ok = mine.has(c.id);
        grid.appendChild(this.card(this.capeThumb(c.id), c.name, ok ? '' : '🔒 ' + this.lockText(c), {
          on: cur === c.id, locked: !ok, title: c.desc + (ok ? '' : ' (pas encore débloquée : clic pour l\'essayer)'),
          onClick: () => {
            if (ok) { this.try = null; g.setCape(c.id); } else this.try = this.try === c.id ? null : c.id;
            this.render();
          },
        }));
      }
      body.appendChild(grid);
    }
  }

  renderLayers(body) {
    const g = this.g, m = g.layers();
    body.appendChild(el('p', 'wr-note', 'Une skin a deux couches : le corps, et une couche extérieure un peu plus grande par-dessus (cheveux, chapeau, veste, manches, pantalon). Choisis ce qui se montre : c\'est aussi ce que voient les autres joueurs.'));
    const box = el('div', 'wr-layers');
    for (const [bit, name] of LAYERS) {
      const lab = el('label', 'wr-layer');
      const cb = el('input');
      cb.type = 'checkbox';
      cb.checked = !!(m & bit);
      cb.addEventListener('change', () => { g.setLayers(cb.checked ? g.layers() | bit : g.layers() & ~bit); this.refreshView(); });
      lab.append(cb, el('span', '', name));
      box.appendChild(lab);
    }
    body.appendChild(box);
    const all = el('button', 'wr-small', 'Tout montrer');
    all.addEventListener('click', () => { g.setLayers(ALL_LAYERS); this.render(); });
    body.appendChild(all);
  }
}
