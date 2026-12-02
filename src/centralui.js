// L'écran de l'ordinateur central (voir upkeep.js : centralReport) : trois onglets, les réseaux
// électriques, les stocks des coffres reliés à son réseau, les alertes de toutes les usines.
// Il se met à jour toutes les 2 secondes tant qu'il est ouvert.
import { watts } from './powerui.js?v=1.2.0-mx5oyu98';
import { LIQUID_NAME } from './liquids.js?v=1.2.0-mx5oyu98';

// (les couleurs des courbes : 5 teintes distinctes, dans cet ordre ; celles des états des machines)
const SERIES = ['#3987e5', '#d95926', '#199e70', '#c98500', '#d55181'];
const STATE = [['work', 'Travaille', '#0ca30c'], ['noin', 'Attend son entrée', '#fab219'], ['full', 'Sortie pleine', '#ec835a'], ['power', 'Sans courant', '#d03b3b'], ['stop', "À l'arrêt", '#7a8088']];

const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt !== undefined) e.textContent = txt; return e; };

export class CentralScreen {
  constructor() { this.timer = null; this.tab = 'alertes'; this.filter = ''; }
  // o = { fetch(cb), icon(id, size), name(id), onClose() }
  open(root, o) {
    this.close();
    this.root = root; this.o = o; this.data = null;
    root.replaceChildren(el('p', 'cs-wait', 'Lecture des usines…'));
    const pull = () => o.fetch((d) => { if (this.root === root && d) { this.data = d; this.render(); } });
    pull();
    this.timer = setInterval(pull, 2000);
  }
  close() { clearInterval(this.timer); this.timer = null; this.root = null; }

  render() {
    const root = this.root, d = this.data, o = this.o;
    if (!root || !d) return;
    // (le champ de recherche garde la main pendant les mises à jour)
    const typing = document.activeElement?.classList.contains('cs-search');
    if (typing && this.tab === 'stocks') { this.renderStocks(root.querySelector('.cs-body')); return; }
    if (this.tab === 'prod' && root.querySelector('.cs-chart canvas:hover')) return; // (la souris sur la courbe : on attend)
    root.replaceChildren();
    const h = el('div', 'pw-head');
    h.append(el('h2', '', 'Ordinateur central'), el('span', 'pw-sub', d.nets.length + ' réseau' + (d.nets.length > 1 ? 'x' : '') + ' · ' + d.machines + ' machines · ' + d.chests + ' coffre' + (d.chests > 1 ? 's' : '') + ' reliés'));
    const x = el('button', '', 'Fermer');
    x.addEventListener('click', o.onClose);
    h.appendChild(x);
    root.appendChild(h);
    // les tuiles
    const bad = d.alerts.filter((a) => a.lvl === 'bad').length;
    const tiles = el('div', 'pw-tiles');
    const tile = (cls, label, big, small) => { const t = el('div', 'pw-tile ' + cls); t.append(el('span', 'pw-l', label), el('b', '', big), el('span', 'pw-s', small)); tiles.appendChild(t); };
    const mine = d.nets.find((n) => n.mine);
    tile(mine ? (mine.ratio < 1 ? 'bad' : 'ok') : '', 'Son réseau', mine ? watts(mine.prod) : '—', mine ? watts(mine.demand) + ' demandés' : 'pas branché');
    tile(bad ? 'bad' : d.alerts.length ? 'charge' : 'ok', 'Alertes', String(d.alerts.length), bad ? bad + ' graves' : d.alerts.length ? 'à surveiller' : 'tout va bien');
    tile(d.broken || d.hot ? 'bad' : 'ok', 'Machines', d.broken + ' en panne', d.hot + ' en surchauffe');
    tile(d.airPol > 200 || d.waterPol > 100 ? 'use' : 'ok', 'Pollution', String(d.airPol), 'air · eau : ' + d.waterPol);
    root.appendChild(tiles);
    // les onglets
    const tabs = el('div', 'cs-tabs');
    for (const [id, label] of [['alertes', 'Alertes'], ['prod', 'Production'], ['reseaux', 'Réseaux électriques'], ['stocks', 'Stocks']]) {
      const b = el('button', 'cs-tab' + (this.tab === id ? ' on' : ''), label);
      b.addEventListener('click', () => { this.tab = id; this.render(); });
      tabs.appendChild(b);
    }
    root.appendChild(tabs);
    const body = el('div', 'cs-body');
    root.appendChild(body);
    if (this.tab === 'alertes') this.renderAlerts(body);
    else if (this.tab === 'reseaux') this.renderNets(body);
    else if (this.tab === 'prod') this.renderProd(body);
    else this.renderStocks(body, true);
  }
  renderAlerts(body) {
    const d = this.data;
    if (!d.alerts.length) { body.appendChild(el('p', 'pw-note', '✔ Aucune alerte : les réacteurs sont froids, les machines en état, les réseaux servis.')); return; }
    for (const a of d.alerts) body.appendChild(el('div', 'cs-alert ' + a.lvl, (a.lvl === 'bad' ? '⚠ ' : '• ') + a.txt));
  }
  // (un objet, ou un liquide 'f:<clé>')
  label(k) { return typeof k === 'string' && k.startsWith('f:') ? (LIQUID_NAME[k.slice(2)] || k.slice(2)) + ' (mB)' : this.o.name(k); }
  // ---------- La production : goulots, courbes, machines, bilan par heure ----------
  renderProd(body) {
    const P = this.data.prod;
    if (!P || (!P.items.length && !P.machines.length)) { body.appendChild(el('p', 'pw-note', "Rien de fabriqué pour l'instant : les statistiques se remplissent quand des machines travaillent (concasseurs, fours, foreuses, assembleurs, machines à liquides…).")); return; }
    body.appendChild(el('p', 'pw-note', 'Sur ' + (P.span >= 60 ? 'la dernière heure' : P.span <= 1 ? 'la dernière minute' : 'les ' + P.span + ' dernières minutes') + ', dans tout le monde chargé (les chiffres « par heure » sont ramenés à une heure).'));
    // les goulots d'étranglement
    body.appendChild(el('h3', 'cs-h', 'Ce qui bloque'));
    if (!P.jams.length) body.appendChild(el('p', 'pw-note', "✔ Rien ne bloque : aucune sorte de machine n'attend plus d'un quart du temps, aucune ne manque de courant."));
    for (const j of P.jams) {
      const a = el('div', 'cs-alert ' + j.lvl, (j.lvl === 'bad' ? '⚠ ' : '• ') + j.txt);
      a.appendChild(el('small', 'cs-fix', '→ ' + j.fix));
      body.appendChild(a);
    }
    // les courbes
    if (P.series.length) {
      body.appendChild(el('h3', 'cs-h', 'Fabriqué par minute (les ' + P.series.length + ' plus fabriqués)'));
      const leg = el('div', 'cs-leg');
      P.series.forEach((S, i) => { const sp = el('span'); const sw = el('i'); sw.style.background = SERIES[i]; sp.append(sw, document.createTextNode(this.label(S.k))); leg.appendChild(sp); });
      const box = el('div', 'cs-chart');
      const cv = el('canvas');
      const tip = el('div', 'cs-tip');
      tip.hidden = true;
      box.append(cv, tip);
      body.append(leg, box);
      requestAnimationFrame(() => this.drawChart(cv, tip, P));
    }
    // les machines
    if (P.machines.length) {
      body.appendChild(el('h3', 'cs-h', 'Ce que font les machines'));
      const leg = el('div', 'cs-leg');
      for (const [, name, col] of STATE) { const sp = el('span'); const sw = el('i', 'sq'); sw.style.background = col; sp.append(sw, document.createTextNode(name)); leg.appendChild(sp); }
      body.appendChild(leg);
      for (const m of P.machines) {
        const row = el('div', 'cs-mrow');
        row.appendChild(el('span', 'cs-mname', m.name + ' × ' + m.count));
        const bar = el('div', 'cs-bar');
        bar.title = STATE.filter(([s]) => m[s] > 0.005).map(([s, name]) => name + ' ' + Math.round(m[s] * 100) + ' %').join(' · ');
        for (const [st, , col] of STATE) {
          if (m[st] < 0.005) continue;
          const seg = el('i');
          seg.style.flexGrow = String(m[st]);
          seg.style.background = col;
          bar.appendChild(seg);
        }
        row.append(bar, el('span', 'cs-mpct', Math.round(m.work * 100) + ' % au travail'));
        body.appendChild(row);
      }
    }
    // le bilan par heure
    if (P.items.length) {
      body.appendChild(el('h3', 'cs-h', 'Bilan par heure'));
      const t = el('table', 'cs-table');
      const hr = el('tr');
      for (const c of ['Objet', 'Fabriqué / h', 'Consommé / h', 'Bilan / h']) hr.appendChild(el('th', '', c));
      t.appendChild(hr);
      const fmt = (n) => (Math.abs(n) >= 10000 ? Math.round(n / 1000) + 'k' : String(n));
      for (const it of P.items) {
        const tr = el('tr'), net = it.made - it.used;
        tr.append(el('td', '', this.label(it.k)), el('td', '', fmt(it.made)), el('td', '', fmt(it.used)),
          el('td', net < 0 ? 'bad' : '', (net > 0 ? '▲ +' : net < 0 ? '▼ ' : '') + fmt(net) + (net < 0 ? " (on en consomme plus qu'on n'en fait)" : '')));
        t.appendChild(tr);
      }
      body.appendChild(t);
    }
  }
  // Les courbes : une ligne par objet, minute par minute ; au survol, les valeurs de la minute
  drawChart(cv, tip, P) {
    const W = cv.clientWidth || 600, H = 220, pr = Math.min(2, devicePixelRatio || 1);
    cv.width = W * pr; cv.height = H * pr;
    const g = cv.getContext('2d');
    const n = P.series[0].v.length, max = Math.max(1, ...P.series.flatMap((S) => S.v));
    const nice = (() => { const p = 10 ** Math.floor(Math.log10(max)), m = max / p; return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 5 ? 5 : 10) * p; })();
    const L = 46, R = 12, T = 10, B = 24;
    const x = (i) => (n <= 1 ? W - R : L + (i / (n - 1)) * (W - L - R)), y = (v) => T + (1 - v / nice) * (H - T - B);
    const draw = (hover) => {
      g.setTransform(pr, 0, 0, pr, 0, 0);
      g.clearRect(0, 0, W, H);
      g.font = '11px Segoe UI, system-ui, sans-serif';
      // (grille discrète, 4 graduations)
      for (let k = 0; k <= 4; k++) {
        const v = (nice * k) / 4, yy = Math.round(y(v)) + 0.5;
        g.strokeStyle = k ? 'rgba(255,255,255,0.07)' : 'rgba(255,255,255,0.25)';
        g.lineWidth = 1;
        g.beginPath(); g.moveTo(L, yy); g.lineTo(W - R, yy); g.stroke();
        g.fillStyle = '#8ea0ad'; g.textAlign = 'right'; g.fillText(String(Math.round(v)), L - 6, yy + 4);
      }
      g.textAlign = 'left'; g.fillText(n > 1 ? '−' + (n - 1) + ' min' : '', L, H - 6);
      g.textAlign = 'right'; g.fillText('maintenant', W - R, H - 6);
      g.lineWidth = 2; g.lineJoin = 'round';
      P.series.forEach((S, i) => {
        g.strokeStyle = SERIES[i];
        g.fillStyle = SERIES[i];
        if (n === 1) { g.beginPath(); g.arc(x(0), y(S.v[0]), 4, 0, Math.PI * 2); g.fill(); return; }
        g.beginPath();
        S.v.forEach((v, j) => (j ? g.lineTo(x(j), y(v)) : g.moveTo(x(j), y(v))));
        g.stroke();
      });
      if (hover != null) {
        g.strokeStyle = 'rgba(255,255,255,0.35)'; g.lineWidth = 1;
        g.beginPath(); g.moveTo(Math.round(x(hover)) + 0.5, T); g.lineTo(Math.round(x(hover)) + 0.5, H - B); g.stroke();
        P.series.forEach((S, i) => { g.fillStyle = SERIES[i]; g.strokeStyle = '#0b0e11'; g.lineWidth = 2; g.beginPath(); g.arc(x(hover), y(S.v[hover]), 4, 0, Math.PI * 2); g.fill(); g.stroke(); });
      }
    };
    draw(null);
    cv.onmousemove = (e) => {
      const r = cv.getBoundingClientRect();
      const i = n <= 1 ? 0 : Math.max(0, Math.min(n - 1, Math.round(((e.clientX - r.left - L) / Math.max(1, W - L - R)) * (n - 1))));
      draw(i);
      const ago = P.live ? 0 : n - i;
      tip.replaceChildren(el('b', '', ago ? (ago === 1 ? 'la dernière minute' : 'il y a ' + ago + ' min') : 'cette minute (estimé)'));
      P.series.forEach((S, j) => { const row = el('div'); const sw = el('i'); sw.style.background = SERIES[j]; row.append(sw, document.createTextNode(this.label(S.k) + ' : ' + S.v[i])); tip.appendChild(row); });
      tip.hidden = false;
      tip.style.left = (x(i) + 214 > W ? x(i) - 196 : x(i) + 22) + 'px';
    };
    cv.onmouseleave = () => { tip.hidden = true; draw(null); };
  }
  renderNets(body) {
    const d = this.data;
    const t = el('table', 'cs-table');
    const hr = el('tr');
    for (const c of ['', 'Production', 'Consommation', 'Servi', 'Batteries', 'Blocs', 'Où']) hr.appendChild(el('th', '', c));
    t.appendChild(hr);
    for (const n of d.nets) {
      const tr = el('tr', n.mine ? 'mine' : '');
      tr.append(el('td', '', n.mine ? '★ le sien' : ''), el('td', '', watts(n.prod)), el('td', '', watts(n.demand)), el('td', n.ratio < 1 ? 'bad' : '', Math.round(n.ratio * 100) + ' %'),
        el('td', '', n.cap ? Math.round((n.stored / n.cap) * 100) + ' %' : '—'), el('td', '', String(n.members)), el('td', 'cs-at', n.at.join(', ')));
      t.appendChild(tr);
    }
    body.appendChild(t);
  }
  renderStocks(body, fresh = false) {
    const d = this.data, o = this.o;
    if (!body) return;
    if (fresh) {
      body.replaceChildren();
      const s = el('input', 'cs-search');
      s.type = 'text'; s.placeholder = 'Chercher un objet…'; s.value = this.filter; s.spellcheck = false;
      s.addEventListener('keydown', (e) => { if (e.key !== 'Escape') e.stopPropagation(); });
      s.addEventListener('keyup', (e) => e.stopPropagation());
      s.addEventListener('input', () => { this.filter = s.value; this.renderStocks(body); });
      body.appendChild(s);
      body.appendChild(el('div', 'cs-grid'));
    }
    const grid = body.querySelector('.cs-grid');
    grid.replaceChildren();
    if (!d.chests) { grid.appendChild(el('p', 'pw-note', 'Aucun coffre relié : pose des coffres contre les câbles ou les machines de son réseau électrique.')); return; }
    const f = this.filter.trim().toLowerCase();
    const list = d.stocks.filter(([id]) => !f || o.name(id).toLowerCase().includes(f));
    if (!list.length) { grid.appendChild(el('p', 'pw-note', 'Rien de tel dans les coffres reliés.')); return; }
    for (const [id, n] of list) {
      const c = el('div', 'cs-item');
      c.title = o.name(id);
      c.append(o.icon(id, 32), el('b', '', n >= 10000 ? Math.round(n / 1000) + 'k' : String(n)), el('span', '', o.name(id)));
      grid.appendChild(c);
    }
  }
}
