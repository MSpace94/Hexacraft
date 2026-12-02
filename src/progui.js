// Les écrans de programmation des usines : le trieur programmable (une règle par côté), le filtre
// programmable (entonnoir, extracteur, bras) et l'automate programmable (voir rules.js, automate.js)
import { FAMILY_NAMES } from './rules.js?v=1.2.0-mx5oyu98';

const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt !== undefined) e.textContent = txt; return e; };
const head = (root, title, sub, onClose) => {
  const h = el('div', 'pg-head');
  h.append(el('h2', '', title));
  if (sub) h.appendChild(el('span', 'pg-sub', sub));
  const x = el('button', 'pg-close', 'Fermer');
  x.addEventListener('click', onClose);
  h.appendChild(x);
  root.appendChild(h);
};
const RULE_HELP = 'Une règle : des mots séparés par des virgules. « fer » : tout ce dont le nom contient fer ; « =Acier » : exactement cet objet ; une famille (' + FAMILY_NAMES.join(', ') + ') ; « * » : tout ; « !charbon » : sauf le charbon.';
// (les touches tapées dans les champs ne vont pas au jeu)
const quiet = (e) => { e.addEventListener('keydown', (ev) => { if (ev.key !== 'Escape') ev.stopPropagation(); }); e.addEventListener('keyup', (ev) => ev.stopPropagation()); return e; };
// un aperçu : quelques objets qui passent la règle
function preview(o, rule, box) {
  box.replaceChildren();
  if (!rule.trim()) { box.appendChild(el('span', 'pg-none', 'Rien ne passe (règle vide)')); return; }
  if (/^\s*reste\s*$/i.test(rule)) { box.appendChild(el('span', 'pg-none', 'Ce que les autres côtés ne prennent pas')); return; }
  const { ids, total } = o.preview(rule);
  if (!total) { box.appendChild(el('span', 'pg-none', 'Aucun objet ne passe')); return; }
  for (const id of ids) { const c = el('span', 'pg-pv'); c.appendChild(o.icon(id, 22)); c.title = o.name(id); box.appendChild(c); }
  if (total > ids.length) box.appendChild(el('span', 'pg-none', '+ ' + (total - ids.length)));
}

// Trieur : o = { sides: [{ label, what }] (6), rules: [6], onSave(rules), onClose(), preview(rule), icon, name }
export function sorterScreen(root, o) {
  root.replaceChildren();
  root.dataset.prog = '';
  head(root, 'Trieur programmable', 'Chaque côté reçoit les objets que sa règle veut', o.onClose);
  root.appendChild(el('p', 'pg-help', RULE_HELP + ' « reste » : ce qu\'aucun autre côté ne prend. Côté vide : fermé. Tout vide : il répartit comme un répartiteur.'));
  const inputs = [];
  const grid = el('div', 'pg-sides');
  o.sides.forEach((s, j) => {
    const row = el('div', 'pg-side');
    const lab = el('div', 'pg-sl');
    lab.append(el('b', '', s.label), el('span', '', s.what));
    const inp = quiet(el('input'));
    inp.type = 'text'; inp.maxLength = 200; inp.spellcheck = false;
    inp.placeholder = s.from ? '(il vient de là)' : 'fermé';
    inp.value = o.rules[j] || '';
    const pv = el('div', 'pg-prev');
    inp.addEventListener('input', () => preview(o, inp.value, pv));
    preview(o, inp.value, pv);
    row.append(lab, inp, pv);
    grid.appendChild(row);
    inputs.push(inp);
  });
  root.appendChild(grid);
  const foot = el('div', 'pg-foot');
  const ex = el('button', '', 'Exemple : minerais / lingots / reste');
  ex.addEventListener('click', () => { const free = o.sides.map((s, j) => j).filter((j) => o.sides[j].out); ['minerais', 'lingots', 'reste'].forEach((r, i) => { const j = free[i]; if (j !== undefined) { inputs[j].value = r; inputs[j].dispatchEvent(new Event('input')); } }); });
  const clear = el('button', '', 'Tout effacer');
  clear.addEventListener('click', () => inputs.forEach((i) => { i.value = ''; i.dispatchEvent(new Event('input')); }));
  const save = el('button', 'pg-save', 'Enregistrer');
  save.addEventListener('click', () => { o.onSave(inputs.map((i) => i.value)); o.onClose(); });
  foot.append(ex, clear, save);
  root.appendChild(foot);
}

// Filtre : o = { name, rule, onSave(rule), onClose(), preview, icon, name }
export function filterScreen(root, o) {
  root.replaceChildren();
  root.dataset.prog = '';
  head(root, 'Filtre programmable', o.block, o.onClose);
  root.appendChild(el('p', 'pg-help', RULE_HELP + ' (Avec un objet en main, un clic droit le règle sur ce seul objet.)'));
  const inp = quiet(el('input', 'pg-rule'));
  inp.type = 'text'; inp.maxLength = 200; inp.spellcheck = false; inp.placeholder = 'ex. : minerais, !charbon';
  inp.value = o.rule || '';
  const pv = el('div', 'pg-prev big');
  inp.addEventListener('input', () => preview(o, inp.value, pv));
  preview(o, inp.value, pv);
  root.append(inp, pv);
  const foot = el('div', 'pg-foot');
  const all = el('button', '', 'Sans filtre (tout passe)');
  all.addEventListener('click', () => { o.onSave(''); o.onClose(); });
  const save = el('button', 'pg-save', 'Enregistrer');
  save.addEventListener('click', () => { o.onSave(inp.value); o.onClose(); });
  foot.append(all, save);
  root.appendChild(foot);
  setTimeout(() => inp.focus(), 50);
}

// Port de drones : o = { name, to, rule, ports: [noms], fleet, busy, powered, onSave({ name, to, rule }), openChest() }
export function droneScreen(root, o) {
  root.replaceChildren();
  root.dataset.prog = '';
  head(root, 'Port de drones', o.name, o.onClose);
  root.appendChild(el('p', 'pg-help', 'Range des Drones de livraison dans son coffre : chacun emporte une pile (64 objets) vers le port de destination, puis revient. Sur la même planète, ils volent à vue ; vers une station (ou d\'une station à l\'autre), le voyage passe par l\'espace. Il lui faut du courant (60 W par drone en vol).'));
  const form = el('div', 'pg-form');
  const field = (label, input) => { const l = el('label', 'pg-f'); l.append(el('span', '', label), input); form.appendChild(l); return input; };
  const name = field('Nom de ce port', quiet(el('input')));
  name.type = 'text'; name.maxLength = 32; name.value = o.name || '';
  const to = field('Destination', el('select'));
  to.appendChild(Object.assign(el('option', '', '— aucune (il n\'envoie rien) —'), { value: '' }));
  for (const n of o.ports || []) to.appendChild(Object.assign(el('option', '', n), { value: n }));
  if (o.to && !(o.ports || []).includes(o.to)) to.appendChild(Object.assign(el('option', '', o.to + ' (introuvable)'), { value: o.to }));
  to.value = o.to || '';
  const rule = field('Ce qu\'il envoie (une règle ; vide : tout sauf les drones)', quiet(el('input')));
  rule.type = 'text'; rule.maxLength = 200; rule.value = o.rule || ''; rule.placeholder = 'ex. : minerais, lingots';
  const min = field('Partir seulement à partir de (objets à envoyer ; 0 : dès qu\'il y en a)', quiet(el('input')));
  min.type = 'number'; min.min = 0; min.max = 4096; min.step = 1; min.value = String(o.min || 0);
  root.appendChild(form);
  const pv = el('div', 'pg-prev big');
  rule.addEventListener('input', () => (rule.value.trim() ? preview(o, rule.value, pv) : pv.replaceChildren(el('span', 'pg-none', 'Tout (sauf les drones)'))));
  rule.dispatchEvent(new Event('input'));
  root.appendChild(pv);
  root.appendChild(el('p', 'pg-status' + (o.powered ? ' on' : ''), (o.powered ? '⚡ Alimenté' : '✖ Sans courant') + ' · flotte : ' + o.fleet + ' drone' + (o.fleet > 1 ? 's' : '') + ' · en vol : ' + o.busy + (o.fleet ? '' : ' — range des Drones de livraison dans son coffre')));
  const foot = el('div', 'pg-foot');
  const chest = el('button', '', 'Ouvrir le coffre');
  chest.addEventListener('click', () => o.openChest());
  const save = el('button', 'pg-save', 'Enregistrer');
  save.addEventListener('click', () => { const r = o.onSave({ name: name.value, to: to.value, rule: rule.value, min: +min.value || 0 }); if (r?.errors?.length) { root.querySelector('.pg-errs')?.remove(); root.insertBefore(el('div', 'pg-errs', '⚠ ' + r.errors[0]), foot); } else o.onClose(); });
  foot.append(chest, save);
  root.appendChild(foot);
}

const AUTO_HELP = [
  ['si charge < 20 alors signal', 'donne du courant de voltite quand les batteries de son réseau sont sous 20 %'],
  ['si coffre minerais > 100 alors commande /say Le coffre déborde !', 'une commande, comme un bloc de commande (une fois, quand ça devient vrai)'],
  ['si production < 500 et nuit alors signal', 'plusieurs conditions avec « et »'],
  ['si non entrée alors arrêt', '« entrée » : un signal de voltite arrive sur lui'],
  ['si coffre plein alors message Coffre plein', 'un message aux joueurs proches'],
  ['toujours signal', 'toujours allumé'],
  ['si coffre plein alors train part', 'le train en gare (à 12 blocs) repart dès que le coffre collé est plein'],
  ['si non coffre plein alors train attend', 'il reste en gare tant que le coffre n\'est pas plein'],
  ['si coffre minerais > 500 alors drones part', 'le port de drones collé envoie tout de suite'],
  ['si nuit alors drones attend', 'les drones restent au port la nuit'],
];
// Automate : o = { text, onSave(text) -> { errors }, status() -> { on, powered, log }, onClose() }
export function automateScreen(root, o) {
  root.replaceChildren();
  head(root, 'Automate programmable', 'Un petit ordinateur pour les usines', o.onClose);
  const wrap = el('div', 'pg-auto');
  const left = el('div', 'pg-code');
  const ta = quiet(el('textarea'));
  ta.spellcheck = false; ta.maxLength = 4000; ta.value = o.text || '';
  ta.placeholder = '# une règle par ligne\nsi charge < 20 alors signal';
  const st = el('div', 'pg-status');
  const errs = el('div', 'pg-errs');
  left.append(ta, st, errs);
  const help = el('div', 'pg-ahelp');
  help.appendChild(el('h3', '', 'Le langage'));
  help.appendChild(el('p', '', 'Une règle par ligne : « si <condition> alors <action> ». Relu chaque seconde (il lui faut du courant).'));
  help.appendChild(el('p', '', 'Conditions : charge, production, consommation, bilan (avec < > = et un nombre), coffre <règle> > N (un coffre qui le touche), coffre vide, coffre plein, entrée (un signal de voltite par-dessous, ou un levier collé), nuit, jour, toujours ; « et », « non ».'));
  help.appendChild(el('p', '', 'Actions : signal, arrêt, commande /…, message …, train part, train attend (la gare la plus proche, à 12 blocs), drones part, drones attend (un port de drones qui le touche). Conditions en plus : train en gare, drones en vol.'));
  for (const [code, what] of AUTO_HELP) {
    const ex = el('div', 'pg-ex');
    const c = el('code', '', code);
    c.title = 'Ajouter cette ligne';
    c.addEventListener('click', () => { ta.value = (ta.value.trim() ? ta.value.replace(/\s*$/, '') + '\n' : '') + code; ta.focus(); });
    ex.append(c, el('span', '', what));
    help.appendChild(ex);
  }
  wrap.append(left, help);
  root.appendChild(wrap);
  const showStatus = () => {
    const s = o.status();
    st.textContent = (s.powered ? '⚡ Alimenté' : '✖ Sans courant (branche-le au réseau électrique)') + ' · signal ' + (s.on ? 'ALLUMÉ' : 'éteint') + (s.log ? ' · ' + s.log : '');
    st.classList.toggle('on', !!s.on);
  };
  const showErrors = (list) => { errs.replaceChildren(...(list || []).map((e) => el('div', '', '⚠ ' + e))); };
  showStatus();
  if (o.errors) showErrors(o.errors);
  const timer = setInterval(() => { if (!root.isConnected || root.dataset.prog !== 'auto') clearInterval(timer); else showStatus(); }, 500);
  root.dataset.prog = 'auto';
  const foot = el('div', 'pg-foot');
  const save = el('button', 'pg-save', 'Enregistrer');
  save.addEventListener('click', () => { const r = o.onSave(ta.value); showErrors(r?.errors); if (!r?.errors?.length) save.textContent = 'Enregistré ✓'; setTimeout(() => { save.textContent = 'Enregistrer'; }, 1500); });
  foot.append(save);
  root.appendChild(foot);
  setTimeout(() => ta.focus(), 50);
}
