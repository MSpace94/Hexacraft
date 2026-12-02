// Fiches du lore : les documents lus sur les planchettes futuristes. Une planchette = une fiche :
// l'objet LORE_ITEM + numéro (voir blocks.js) ; les anciennes (ITEMS[319]) gardent leur numéro dans
// l'usure w. On les trouve dans les coffres de l'épave du Traveler-98 (voir wreck dans gen.js), et
// celles ajoutées avec l'atelier, là où elles le disent (trouver : voir src/planchettes/_modele.js).
// Les fiches elles-mêmes : src/planchettes/ (un fichier par planchette, fait avec l'atelier :
// lancer-atelier.bat, onglet Planchettes).
// Texte en Markdown simple (titres #, gras **, italique *, listes -, tableaux |, traits ---).
import { PLANCHETTES } from './planchettes/index.js?v=1.2.0-mx5oyu98';

// Les numéros : 1 à 63 (voir LORE_ITEM dans blocks.js)
export const LORE_MAX = 63;
const okNum = (n) => Number.isInteger(n) && n >= 1 && n <= LORE_MAX;
export const PLANCHETTES_ACTIVES = (Array.isArray(PLANCHETTES) ? PLANCHETTES : [])
  .filter((p) => p && p.actif !== false && okNum(p.num) && typeof p.texte === 'string');
// numéro -> { title, text, trouver }
export const LORE = {};
for (const p of PLANCHETTES_ACTIVES) {
  if (LORE[p.num]) { console.warn('planchette ' + p.num + ' : numéro déjà pris'); continue; }
  LORE[p.num] = { title: String(p.titre || 'Sans titre'), text: p.texte, trouver: p.trouver || {} };
}
// Les coffres de l'épave (le numéro de la planchette de chacun, -1 : le coffre à la planchette corrompue ; voir gen.js)
export const WRECK_CHESTS = [
  [1, 'Poste de commandes (au centre)'], [4, 'Poste de commandes (à droite)'], [9, 'Poste de commandes (à gauche)'],
  [2, 'Laboratoire (au fond)'], [6, 'Laboratoire (devant)'], [8, 'Infirmerie (cryostase)'], [3, 'Infirmerie (en face)'],
  [7, 'Atelier'], [-1, 'Atelier, près du réacteur (planchette corrompue)'], [5, 'Le sas'],
];
// Les planchettes ajoutées à un coffre de l'épave (en plus de la sienne) : numéro du coffre -> [numéros]
export function wreckExtras(chest) {
  return PLANCHETTES_ACTIVES.filter((p) => p.trouver?.epave === chest && p.num !== chest).map((p) => p.num);
}
// Celles des coffres des mines abandonnées : [[numéro, chance]]
export const MINE_LORE = PLANCHETTES_ACTIVES.filter((p) => +p.trouver?.mines > 0).map((p) => [p.num, Math.min(1, +p.trouver.mines)]);

// Planchette corrompue : ce qu'il en reste
export const CORRUPTED = `# ▓▓▓ DONNÉES CORROMPUES ▓▓▓

*Secteur de mémoire endommagé — lecture impossible.*

---

▒▒░ ERR 0x7F3A ░▒▒ … TRAVELER-98 … ▒▒▓▓░░ … journal de bord … ░▒▓

*Une réparation des archives sera peut-être possible un jour.*`;

// Markdown simple -> HTML (le texte est échappé : rien n'y est interprété comme du code)
export function loreHtml(md) {
  const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const inline = (s) => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\*(.+?)\*/g, '<i>$1</i>');
  const out = [];
  let list = null, table = null, para = [];
  const flush = () => {
    if (para.length) { out.push('<p>' + para.map(inline).join('<br>') + '</p>'); para = []; }
    if (list) { out.push(`<${list.tag}>` + list.items.map((i) => '<li>' + inline(i) + '</li>').join('') + `</${list.tag}>`); list = null; }
    if (table) {
      const [head, ...rows] = table.filter((r) => !/^[\s|:-]+$/.test(r.join('')));
      out.push('<table><tr>' + head.map((c) => '<th>' + inline(c) + '</th>').join('') + '</tr>' + rows.map((r) => '<tr>' + r.map((c) => '<td>' + inline(c) + '</td>').join('') + '</tr>').join('') + '</table>');
      table = null;
    }
  };
  for (const raw of md.split('\n')) {
    const line = raw.trim();
    if (!line) { flush(); continue; }
    const h = /^(#{1,3})\s+(.*)$/.exec(line);
    if (h) { flush(); out.push(`<h${h[1].length}>${inline(h[2])}</h${h[1].length}>`); continue; }
    if (/^---+$/.test(line)) { flush(); out.push('<hr>'); continue; }
    if (line.startsWith('|')) { if (!table) { flush(); table = []; } table.push(line.replace(/^\||\|$/g, '').split('|').map((c) => c.trim())); continue; }
    const li = /^(-|\d+\.)\s+(.*)$/.exec(line);
    if (li) {
      const tag = li[1] === '-' ? 'ul' : 'ol';
      if (!list || list.tag !== tag) { flush(); list = { tag, items: [] }; }
      list.items.push(li[2]);
      continue;
    }
    if (list || table) flush();
    para.push(line);
  }
  flush();
  return out.join('');
}
