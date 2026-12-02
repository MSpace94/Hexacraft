// L'automate programmable (un ordinateur simple pour les usines, voir progui.js pour son écran).
// Son programme : une règle par ligne, relue chaque seconde chez l'hôte :
//   si <condition> alors <action>        (ou : toujours <action>)
// Conditions (on peut en mettre plusieurs avec « et », et « non » devant) :
//   charge < 20           la charge des batteries de son réseau électrique, en %
//   production > 500      les watts produits par son réseau ; consommation, bilan (production - consommation)
//   coffre fer > 64       les objets d'un coffre qui le touche (une règle de filtre : minerais, =Acier…)
//   coffre vide, coffre plein
//   entrée                un signal de voltite arrive sur lui (levier, fil, capteur…)
//   nuit, jour
// Actions :
//   signal                il donne du courant de voltite tant que la condition est vraie (comme un levier)
//   arrêt                 il coupe son signal (passe avant « signal »)
//   commande /…           une commande, comme un bloc de commande (au moment où la condition devient vraie)
//   message …             un message aux joueurs proches (au moment où la condition devient vraie)
//   train part            le train arrêté à la gare voisine (à 12 blocs) repart tout de suite
//   train attend          il reste en gare tant que la condition est vraie
//   drones part           le port de drones qui le touche envoie tout de suite (même sous son minimum)
//   drones attend         ce port n'envoie rien tant que la condition est vraie
// Conditions des trains et des drones : « train en gare », « drones en vol ».
// Les lignes vides et celles qui commencent par # sont ignorées.
import { matchRule } from './rules.js?v=1.2.0-mx5oyu98';

export const PROG_MAX = 4000, PROG_LINES = 40;
const plain = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim();
const OPS = { '<': (a, b) => a < b, '>': (a, b) => a > b, '<=': (a, b) => a <= b, '>=': (a, b) => a >= b, '=': (a, b) => a === b };

// une condition simple -> fonction (c) => bool, ou un message d'erreur (texte)
function atom(src) {
  let s = src.trim(), not = false;
  if (/^non\s+/i.test(s)) { not = true; s = s.replace(/^non\s+/i, ''); }
  const p = plain(s);
  let f = null, m;
  if (p === 'toujours' || p === 'vrai') f = () => true;
  else if (p === 'entree' || p === 'signal') f = (c) => c.input();
  else if (p === 'nuit') f = (c) => c.night();
  else if (p === 'jour') f = (c) => !c.night();
  else if (p === 'coffre vide') f = (c) => c.chest().total === 0 && c.chest().any;
  else if (p === 'coffre plein') f = (c) => c.chest().full;
  else if (p === 'train en gare' || p === 'train a quai') f = (c) => !!c.trainHere?.();
  else if (p === 'drones en vol' || p === 'drone en vol') f = (c) => !!c.dronesOut?.();
  else if ((m = p.match(/^(charge|production|consommation|bilan)\s*(<=|>=|<|>|=)\s*(-?\d+)\s*(%|w)?$/))) {
    const [, what, op, n] = m;
    f = (c) => { const v = c.power(what); return v !== null && OPS[op](v, +n); };
  } else if ((m = s.match(/^coffre\s+(.+?)\s*(<=|>=|<|>|=)\s*(\d+)$/i))) {
    const [, rule, op, n] = m;
    f = (c) => OPS[op](c.chest().count(rule), +n);
  }
  if (!f) return 'condition inconnue : « ' + src.trim() + ' »';
  return not ? (c) => !f(c) : f;
}

// Lit un programme : { lines: [{ test, act, arg, n }], errors: ['ligne 3 : …'] }
export function compile(text) {
  const lines = [], errors = [];
  String(text || '').slice(0, PROG_MAX).split('\n').slice(0, PROG_LINES).forEach((raw, i) => {
    const t = raw.trim();
    if (!t || t.startsWith('#')) return;
    let cond, action;
    const m = t.match(/^si\s+(.+?)\s+alors\s+(.+)$/i);
    if (m) { cond = m[1]; action = m[2]; }
    else if (/^toujours\s+/i.test(t)) { cond = 'toujours'; action = t.replace(/^toujours\s+/i, ''); }
    else { errors.push('ligne ' + (i + 1) + ' : il faut « si … alors … » ou « toujours … »'); return; }
    const parts = cond.split(/\s+et\s+/i).map(atom);
    const bad = parts.find((p) => typeof p === 'string');
    if (bad) { errors.push('ligne ' + (i + 1) + ' : ' + bad); return; }
    const a = action.trim(), pa = plain(a);
    let act, arg = '';
    if (pa === 'signal') act = 'signal';
    else if (pa === 'arret' || pa === 'stop') act = 'stop';
    else if (/^commande\s+\//i.test(a)) { act = 'cmd'; arg = a.replace(/^commande\s+/i, '').slice(0, 500); }
    else if (/^message\s+/i.test(a)) { act = 'say'; arg = a.replace(/^message\s+/i, '').slice(0, 200); }
    else if (/^train\s+(part|pars|depart|demarre)$/.test(pa)) act = 'trainGo';
    else if (/^train\s+(attend|reste|stop)$/.test(pa)) act = 'trainHold';
    else if (/^drones?\s+(part|pars|envoie|envoi|depart)$/.test(pa)) act = 'droneGo';
    else if (/^drones?\s+(attend|reste|stop)$/.test(pa)) act = 'droneHold';
    else { errors.push('ligne ' + (i + 1) + ' : action inconnue : « ' + a + ' » (signal, arrêt, commande /…, message …, train part, train attend, drones part, drones attend)'); return; }
    lines.push({ test: (c) => parts.every((f) => f(c)), act, arg, n: i + 1 });
  });
  return { lines, errors };
}

export class Automates {
  constructor() { this.progs = new Map(); } // clé 'q,r,y' -> { text, comp, was: [], out, log }

  get(k) { return this.progs.get(k) || null; }
  set(k, text) {
    text = String(text || '').slice(0, PROG_MAX);
    if (!text.trim()) { this.progs.delete(k); return { lines: [], errors: [] }; }
    const comp = compile(text);
    this.progs.set(k, { text, comp, was: [], out: false, log: '' });
    return comp;
  }
  remove(k) { this.progs.delete(k); }

  // Un pas (chaque seconde) de l'automate k ; c : ses capteurs et ses actions (voir main.js) ;
  // -> son signal (vrai : il donne du courant)
  step(k, c) {
    const P = this.progs.get(k);
    if (!P) return false;
    let sig = false, stop = false;
    P.comp.lines.forEach((L, i) => {
      let ok = false;
      try { ok = !!L.test(c); } catch { ok = false; }
      const rising = ok && !P.was[i];
      P.was[i] = ok;
      if (!ok) return;
      if (L.act === 'signal') sig = true;
      else if (L.act === 'stop') stop = true;
      else if (rising && L.act === 'cmd') P.log = 'ligne ' + L.n + ' : ' + (c.run(L.arg) || 'commande lancée');
      else if (rising && L.act === 'say') { c.say(L.arg); P.log = 'ligne ' + L.n + ' : message envoyé'; }
      else if (rising && L.act === 'trainGo') P.log = 'ligne ' + L.n + ' : ' + (c.train?.('go') || 'pas de train en gare');
      else if (L.act === 'trainHold') { const m = c.train?.('hold'); if (rising) P.log = 'ligne ' + L.n + ' : ' + (m || 'pas de gare à 12 blocs'); }
      else if (rising && L.act === 'droneGo') P.log = 'ligne ' + L.n + ' : ' + (c.drones?.('go') || 'pas de port de drones collé');
      else if (L.act === 'droneHold') { const m = c.drones?.('hold'); if (rising) P.log = 'ligne ' + L.n + ' : ' + (m || 'pas de port de drones collé'); }
    });
    P.out = sig && !stop;
    return P.out;
  }

  serialize() { return [...this.progs].map(([k, P]) => [k, P.text]); }
  load(d) {
    this.progs.clear();
    for (const e of Array.isArray(d) ? d : []) if (Array.isArray(e) && typeof e[0] === 'string' && typeof e[1] === 'string') this.set(e[0], e[1]);
  }
}
