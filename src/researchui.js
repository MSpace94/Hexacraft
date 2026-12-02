// L'écran du laboratoire (clic droit sur un laboratoire) : l'arbre des technologies, ce que fait
// ce laboratoire, et ses échantillons (voir research.js). main.js fournit o :
//   research, k (la clé du laboratoire), icon(id, taille), name(id), count(id) (dans l'inventaire),
//   give() (déposer ce qu'on a), pick(tech), ratio() (la part de courant reçue), all (tout est
//   découvert : créatif, tutoriel), onClose()
import { TECHS, TECH, depthOf } from './research.js?v=1.2.0-mx5oyu98';

const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt !== undefined) e.textContent = txt; return e; };
const time = (s) => (s >= 60 ? Math.floor(s / 60) + ' min' + (s % 60 ? ' ' + Math.round(s % 60) + ' s' : '') : Math.round(s) + ' s');

export class ResearchScreen {
  constructor() { this.root = null; this.o = null; this.sel = null; this.timer = 0; }
  get isOpen() { return !!this.root; }

  open(root, o) {
    this.root = root;
    this.o = o;
    this.sel = o.research.lab(o.k)?.tech || TECHS.find((t) => o.research.available(t.id))?.id || TECHS[0].id;
    this.render();
    clearInterval(this.timer);
    this.timer = setInterval(() => this.renderLab(), 400);
  }
  close() { clearInterval(this.timer); this.timer = 0; this.root = null; this.o = null; }
  // (l'état a changé : une découverte, un dépôt, l'hôte qui renvoie l'état…)
  refresh() { if (this.root) this.render(); }

  state(id) {
    const R = this.o.research;
    if (this.o.all || R.done.has(id)) return 'done';
    if (R.available(id)) return 'open';
    return 'locked';
  }

  render() {
    const { root, o } = this;
    root.replaceChildren();
    const head = el('div', 'rs-head');
    head.append(el('h2', '', 'Laboratoire'), el('span', 'rs-count', o.all ? 'Tout est découvert (créatif)' : o.research.done.size + ' / ' + TECHS.length + ' technologies découvertes'));
    const x = el('button', 'rs-close', 'Fermer');
    x.addEventListener('click', () => o.onClose());
    head.appendChild(x);
    root.appendChild(head);
    this.labEl = el('div', 'rs-lab');
    root.appendChild(this.labEl);
    // l'arbre : une colonne par profondeur
    const tree = el('div', 'rs-tree');
    const cols = [];
    for (const t of TECHS) { const d = depthOf(t.id); (cols[d] ||= []).push(t); }
    for (const col of cols) {
      const c = el('div', 'rs-col');
      for (const t of col || []) {
        const st = this.state(t.id);
        const card = el('button', 'rs-tech ' + st + (t.id === this.sel ? ' sel' : '') + (o.research.lab(o.k)?.tech === t.id ? ' here' : ''));
        card.appendChild(o.icon(t.icone, 28));
        const txt = el('span', 'rs-name', t.nom);
        card.appendChild(txt);
        card.appendChild(el('span', 'rs-st', st === 'done' ? '✓' : st === 'open' ? '' : '🔒'));
        card.title = t.desc;
        card.addEventListener('click', () => { this.sel = t.id; this.render(); });
        c.appendChild(card);
      }
      tree.appendChild(c);
    }
    root.appendChild(tree);
    root.appendChild(this.detail());
    this.renderLab();
  }

  // ce que fait ce laboratoire
  renderLab() {
    const { o, labEl } = this;
    if (!labEl || !o) return;
    labEl.replaceChildren();
    const R = o.research, L = R.lab(o.k);
    if (o.all) { labEl.appendChild(el('p', 'rs-note', 'En créatif et dans les tutoriels, toutes les technologies sont déjà découvertes. En survie, presque tout se débloque ici.')); return; }
    if (!L) { labEl.appendChild(el('p', 'rs-note', 'Ce laboratoire ne cherche rien. Choisis une technologie disponible dans l\'arbre, puis « Rechercher ici ».')); return; }
    const T = TECH[L.tech];
    const top = el('div', 'rs-labtop');
    top.append(o.icon(T.icone, 36), el('b', '', T.nom));
    const ratio = o.ratio();
    top.appendChild(el('span', 'rs-pow ' + (ratio > 0 ? 'on' : ''), ratio > 0 ? '⚡ Branché : ' + Math.round((1 + 2 * Math.min(1, ratio)) * 100) / 100 + '× plus vite' : 'Sans courant : vitesse normale (branché au réseau : 3× plus vite)'));
    labEl.appendChild(top);
    const miss = R.missing(o.k);
    const samples = el('div', 'rs-samples');
    for (const [id, n] of T.cout) {
      const got = L.paid[id] || 0, s = el('div', 'rs-sample' + (got >= n ? ' ok' : ''));
      s.appendChild(o.icon(id, 28));
      s.appendChild(el('span', '', got + ' / ' + n));
      s.title = o.name(id) + ' (tu en as ' + o.count(id) + ')';
      samples.appendChild(s);
    }
    labEl.appendChild(samples);
    if (miss.length) {
      const can = miss.some(([id]) => o.count(id) > 0);
      const b = el('button', 'rs-give', 'Déposer les échantillons');
      b.disabled = !can;
      b.title = can ? 'Prend dans ton inventaire ce qui manque' : 'Tu n\'as aucun des échantillons qui manquent';
      b.addEventListener('click', () => { o.give(); this.render(); });
      labEl.appendChild(b);
      labEl.appendChild(el('p', 'rs-note', 'Il manque : ' + miss.map(([id, n]) => n + ' × ' + o.name(id)).join(', ') + '.'));
    } else {
      const p = R.progress(o.k), bar = el('div', 'rs-bar'), fill = el('i');
      fill.style.width = (p * 100).toFixed(1) + '%';
      bar.appendChild(fill);
      labEl.appendChild(bar);
      const left = (1 - p) * T.temps / (1 + 2 * Math.min(1, Math.max(0, ratio)));
      labEl.appendChild(el('p', 'rs-note', 'Analyse en cours : ' + Math.floor(p * 100) + ' % (encore ' + time(left) + ' environ). Le laboratoire continue tant que sa zone est chargée.'));
    }
  }

  // la technologie choisie dans l'arbre
  detail() {
    const { o } = this, T = TECH[this.sel], st = this.state(T.id), R = o.research;
    const d = el('div', 'rs-detail');
    const h = el('div', 'rs-dhead');
    h.append(o.icon(T.icone, 36), el('h3', '', T.nom), el('span', 'rs-tag ' + st, st === 'done' ? 'Découverte' : st === 'open' ? 'Disponible' : 'Verrouillée'));
    d.appendChild(h);
    d.appendChild(el('p', 'rs-desc', T.desc));
    if (T.req.length) d.appendChild(el('p', 'rs-req', 'Demande : ' + T.req.map((r) => TECH[r].nom + (R.done.has(r) || o.all ? ' ✓' : '')).join(', ')));
    const cost = el('div', 'rs-cost');
    cost.appendChild(el('span', '', 'Échantillons :'));
    for (const [id, n] of T.cout) { const s = el('span', 'rs-ci'); s.appendChild(o.icon(id, 22)); s.appendChild(el('b', '', n + ' ' + o.name(id))); cost.appendChild(s); }
    cost.appendChild(el('span', 'rs-time', '· ' + time(T.temps) + ' sans courant, ' + time(T.temps / 3) + ' branché'));
    d.appendChild(cost);
    if (st === 'open' && !o.all) {
      const here = R.lab(o.k)?.tech === T.id;
      const b = el('button', 'rs-pick', here ? 'Ce laboratoire la cherche déjà' : 'Rechercher ici');
      b.disabled = here;
      if (!here && R.lab(o.k) && Object.keys(R.lab(o.k).paid).length) b.title = 'Les échantillons déjà déposés pour ' + TECH[R.lab(o.k).tech].nom + ' te seront rendus';
      b.addEventListener('click', () => { o.pick(T.id); this.render(); });
      d.appendChild(b);
    }
    const un = T.unlocks || [];
    if (un.length) {
      d.appendChild(el('p', 'rs-req', 'Débloque ' + un.length + ' recette' + (un.length > 1 ? 's' : '') + ' :'));
      const g = el('div', 'rs-unlocks');
      for (const id of un.slice(0, 80)) { const c = el('span', 'rs-u'); c.appendChild(o.icon(id, 26)); c.title = o.name(id); g.appendChild(c); }
      if (un.length > 80) g.appendChild(el('span', 'rs-more', '+ ' + (un.length - 80)));
      d.appendChild(g);
    }
    return d;
  }
}
