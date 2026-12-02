// Les données et l'automatisation : /tag, /team, /variable, /alias, /command, /cooldown, /timer,
// /schedule, /trigger, /event, /config, /reload, /reset, /debug, /kit.
import { fail, fmtDuration, oneOf, Reader, CmdError } from '../core.js?v=1.2.0-mx5oyu98';
import { CONFIG, CMD_VERSION } from '../system.js?v=1.2.0-mx5oyu98';

const lower = (s) => String(s || '').toLowerCase();
const plural = (n, w) => `${n} ${w}${n > 1 ? 's' : ''}`;
const who = (l) => (l.length === 1 ? l[0] : `${l.length} entités`);
const NAME_RE = /^[a-z0-9_.-]{1,32}$/;
// (plusieurs commandes sur une ligne : séparées par &&)
const splitLines = (t) => t.split(/\s*&&\s*/).map((x) => x.trim().replace(/^\/+/, '')).filter(Boolean);

export function install(sys) {
  const g = sys.g, D = sys.data, T = sys.reg.types;
  T.cfgkey = oneOf(Object.keys(CONFIG), 'réglage');
  T.level = oneOf(['all', 'mod', 'admin'], 'niveau');
  // (plusieurs porteurs à la suite : /team join rouge Bob Alice @a[tag=x])
  T.members = { label: 'membres…', greedy: true, parse: (r, ctx, sys_) => { const out = []; while (r.more) { const h = sys_.sel.holders(r, ctx); if (h === '*') { if (out.length || r.more) fail('* seul, ou des membres'); return '*'; } out.push(...h); } if (!out.length) fail('Il manque des membres'); return [...new Set(out)]; }, suggest: (ctx, sys_) => ['*', ...sys_.sel.suggest(ctx)] };
  const by = (ctx) => ctx.src.name || '';
  const holdersOf = (h, ctx) => (h === '*' ? [...new Set([...D.tags.keys(), ...g.entities().map((e) => e.holder)])] : h);

  // ---------- Étiquettes ----------
  sys.add({ name: 'tag', level: 'mod', desc: 'Les étiquettes des entités (pour les sélecteurs @a[tag=…])', syntax: [
    ['list', (ctx) => {
      const all = new Map();
      for (const [h, s] of D.tags) for (const t of s) all.set(t, (all.get(t) || 0) + 1);
      ctx.out(all.size ? `Étiquettes : ${[...all].map(([t, n]) => `${t} (${n})`).join(', ')}` : 'Aucune étiquette');
      return all.size;
    }, { perm: 'hexa.tag.list' }],
    ['<cibles:holders> add <tag:name>', (ctx, a) => {
      const done = [];
      for (const h of holdersOf(a.cibles, ctx)) {
        const s = D.tags.get(h) || new Set();
        if (s.has(a.tag)) continue;
        if (s.size >= 1024) { ctx.out(`${h} a déjà 1024 étiquettes`, 'err'); continue; }
        s.add(a.tag); D.tags.set(h, s); done.push(h);
      }
      if (!done.length) fail(`Rien n'a changé : déjà l'étiquette ${a.tag}`);
      ctx.out(`Étiquette ${a.tag} ajoutée à ${who(done)}`);
      return done.length;
    }],
    ['<cibles:holders> remove <tag:name>', (ctx, a) => {
      let n = 0;
      for (const h of holdersOf(a.cibles, ctx)) { const s = D.tags.get(h); if (s?.delete(a.tag)) { n++; if (!s.size) D.tags.delete(h); } }
      if (!n) fail(`Personne n'avait l'étiquette ${a.tag}`);
      ctx.out(`Étiquette ${a.tag} retirée (${plural(n, 'entité')})`);
      return n;
    }],
    ['<cibles:holders> removeall', (ctx, a) => {
      let n = 0;
      for (const h of holdersOf(a.cibles, ctx)) { const s = D.tags.get(h); if (s) { n += s.size; D.tags.delete(h); } }
      ctx.out(`${plural(n, 'étiquette')} retirée${n > 1 ? 's' : ''}`);
      return n;
    }, { perm: 'hexa.tag.remove' }],
    ['<cibles:holders> list', (ctx, a) => {
      let n = 0;
      for (const h of holdersOf(a.cibles, ctx)) { const s = [...(D.tags.get(h) || [])]; n += s.length; ctx.out(`${h} : ${s.join(', ') || 'aucune étiquette'}`, 'list'); }
      return n;
    }, { perm: 'hexa.tag.list' }],
  ] });

  // ---------- Équipes (comme Minecraft) ----------
  const team = (n) => D.teams.get(n);
  const leave = (h) => { for (const t of D.teams.values()) t.members.delete(h); };
  sys.add({ name: 'team', level: 'mod', desc: 'Les équipes (couleur, préfixe, tirs amis…)', help: ['Les équipes des tourelles restent sur /equipe.'], syntax: [
    ['add <équipe:name> [nom:text]', (ctx, a) => {
      if (D.teams.has(a['équipe'])) fail(`L'équipe ${a['équipe']} existe déjà`);
      if (D.teams.size >= 100) fail('100 équipes au plus');
      D.teams.set(a['équipe'], { display: (a.nom || a['équipe']).replace(/^"|"$/g, '').slice(0, 32), color: 'reset', prefix: '', suffix: '', friendlyFire: true, members: new Set() });
      ctx.out(`Équipe ${a['équipe']} créée`);
      g.playersChanged?.();
    }],
    ['remove <équipe:team>', (ctx, a) => { D.teams.delete(a['équipe']); ctx.out(`Équipe ${a['équipe']} supprimée`); g.playersChanged?.(); }],
    ['empty <équipe:team>', (ctx, a) => { const t = team(a['équipe']), n = t.members.size; if (!n) fail('L\'équipe est déjà vide'); t.members.clear(); ctx.out(`${plural(n, 'membre')} retiré${n > 1 ? 's' : ''} de ${a['équipe']}`); g.playersChanged?.(); return n; }],
    ['join <équipe:team> [membres:members]', (ctx, a) => {
      const l = a.membres ? (a.membres === '*' ? fail('* ne désigne pas des membres ici') : a.membres) : [ctx.as?.holder || fail('Qui ? (/team join <équipe> <membres>)')];
      for (const h of l) { leave(h); team(a['équipe']).members.add(h); }
      ctx.out(`${who(l)} dans l'équipe ${team(a['équipe']).display}`);
      g.playersChanged?.();
      return l.length;
    }],
    ['leave <membres:members>', (ctx, a) => {
      const l = a.membres === '*' ? [...new Set([...D.teams.values()].flatMap((t) => [...t.members]))] : a.membres;
      let n = 0;
      for (const h of l) if (g.teamOf(h)) { leave(h); n++; }
      if (!n) fail('Personne n\'était dans une équipe');
      ctx.out(`${plural(n, 'membre')} sorti${n > 1 ? 's' : ''} de son équipe`);
      g.playersChanged?.();
      return n;
    }],
    ['list [équipe:team]', (ctx, a) => {
      if (a['équipe']) { const t = team(a['équipe']); ctx.out(`${t.display} (${t.members.size}) : ${[...t.members].join(', ') || 'personne'}`); return t.members.size; }
      ctx.out(D.teams.size ? `Équipes (${D.teams.size}) : ${[...D.teams].map(([n, t]) => `${n} [${t.display}] (${t.members.size})`).join(', ')}` : 'Aucune équipe (/team add <nom>)');
      return D.teams.size;
    }, { level: 'all' }],
    ['modify <équipe:team> color <couleur:color>', (ctx, a) => { team(a['équipe']).color = a.couleur; ctx.out(`${a['équipe']} : couleur ${a.couleur}`); g.playersChanged?.(); }],
    ['modify <équipe:team> friendlyfire <valeur:bool>', (ctx, a) => { team(a['équipe']).friendlyFire = a.valeur; ctx.out(`${a['équipe']} : tirs amis ${a.valeur ? 'permis' : 'interdits'}`); }],
    ['modify <équipe:team> prefix|suffix|displayname <texte:text>', (ctx, a) => {
      const k = a._2 === 'displayname' ? 'display' : a._2, v = a.texte.replace(/^"|"$/g, '').slice(0, 32);
      team(a['équipe'])[k] = v;
      ctx.out(`${a['équipe']} : ${a._2} « ${v} »`);
      g.playersChanged?.();
    }],
  ] });
  // (le réseau demande si deux joueurs peuvent se frapper)
  sys.friendlyOk = (a, b) => { const t = g.teamOf(a); return !t || t !== g.teamOf(b) || D.teams.get(t)?.friendlyFire !== false; };

  // ---------- Variables ----------
  const val = (s) => (/^-?\d+(\.\d+)?$/.test(s) ? Number(s) : s);
  sys.add({ name: 'variable', aliases: ['var'], level: 'mod', desc: 'Des variables pour les scripts ({var:nom} dans une commande)', syntax: [
    ['set <nom:name> <valeur:string>', (ctx, a) => { if (D.vars.size >= 1000 && !D.vars.has(a.nom)) fail('1000 variables au plus'); D.vars.set(a.nom, val(a.valeur)); ctx.out(`${a.nom} = ${a.valeur}`); return 1; }],
    ['add <nom:name> <n:number>', (ctx, a) => {
      const v = D.vars.get(a.nom) ?? 0;
      if (typeof v !== 'number') fail(`${a.nom} n'est pas un nombre (${v})`);
      D.vars.set(a.nom, v + a.n);
      ctx.out(`${a.nom} = ${v + a.n}`);
      return v + a.n;
    }],
    ['get <nom:name>', (ctx, a) => { if (!D.vars.has(a.nom)) fail(`Variable inconnue : ${a.nom}`); const v = D.vars.get(a.nom); ctx.out(`${a.nom} = ${v}`); return typeof v === 'number' ? v : 1; }],
    ['remove <nom:name>', (ctx, a) => { if (!D.vars.delete(a.nom)) fail(`Variable inconnue : ${a.nom}`); ctx.out(`${a.nom} supprimée`); }],
    ['list', (ctx) => { ctx.out(D.vars.size ? [...D.vars].map(([k, v]) => `${k} = ${v}`).join(', ') : 'Aucune variable'); return D.vars.size; }],
  ] });

  // ---------- Alias et commandes perso ----------
  const freeName = (n) => {
    const k = lower(n);
    if (!NAME_RE.test(k)) fail('Nom : lettres, chiffres, _ . - (32 au plus)');
    if (sys.reg.get(k)) fail(`/${k} est déjà une commande du jeu`);
    return k;
  };
  sys.add({ name: 'alias', level: 'admin', desc: 'Un raccourci vers une commande (/alias add maison tp 10 64 -20)', audit: true, help: ['Les mots tapés après l\'alias s\'ajoutent à la fin ; $1 $2… les placent ailleurs.'], syntax: [
    ['add <nom:name> <commande:command>', (ctx, a) => {
      const k = freeName(a.nom);
      if (D.customs.has(k)) fail(`/${k} est une commande perso`);
      const cmd = /\$\d|\$\*/.test(a.commande) ? a.commande : a.commande + ' $*';
      D.aliases.set(k, { cmd: cmd.trim(), by: by(ctx) });
      ctx.out(`/${k} → /${a.commande}`);
    }],
    ['remove <nom:word>', (ctx, a) => { if (!D.aliases.delete(lower(a.nom))) fail(`Alias inconnu : ${a.nom}`); ctx.out(`Alias /${lower(a.nom)} supprimé`); }],
    ['list', (ctx) => { ctx.out(D.aliases.size ? [...D.aliases].map(([k, v]) => `/${k} → /${v.cmd.replace(/ \$\*$/, '')}`).join('   ') : 'Aucun alias'); return D.aliases.size; }, { level: 'all' }],
  ] });
  const custom = (n) => { const c = D.customs.get(lower(n)); if (!c) fail(`Commande perso inconnue : ${n}`); return c; };
  sys.add({ name: 'command', aliases: ['cmd', 'commande'], level: 'admin', desc: 'Les commandes perso du serveur (plusieurs commandes, des arguments, une permission)', audit: true, help: [
    '/command create bienvenue say Bienvenue {joueur} ! && give @s pain 3',
    '$1 $2… : les mots tapés après ; $* : tout ; {joueur}, {x} {y} {z}, {var:nom}, {score:@s:objectif}.',
    'Elle se lance avec les droits de celui qui la tape (une commande d\'admin dedans lui est refusée s\'il ne l\'a pas).',
  ], syntax: [
    ['create <nom:name> <commandes:command>', (ctx, a) => {
      const k = freeName(a.nom);
      if (D.aliases.has(k)) fail(`/${k} est un alias`);
      if (D.customs.has(k)) fail(`/${k} existe déjà (/command addline, /command remove)`);
      if (D.customs.size >= 200) fail('200 commandes perso au plus');
      D.customs.set(k, { lines: splitLines(a.commandes).slice(0, 50), desc: '', perm: null, level: 'all', args: '', by: by(ctx) });
      ctx.out(`/${k} créée (${plural(D.customs.get(k).lines.length, 'ligne')}) — permission hexa.custom.${k}`);
      sys.permsChanged();
    }],
    ['addline <nom:word> <commande:command>', (ctx, a) => { const c = custom(a.nom); if (c.lines.length >= 50) fail('50 lignes au plus'); c.lines.push(...splitLines(a.commande)); ctx.out(`/${lower(a.nom)} : ${plural(c.lines.length, 'ligne')}`); }],
    ['removeline <nom:word> <n:int>', (ctx, a) => { const c = custom(a.nom); if (!c.lines[a.n - 1]) fail(`Pas de ligne ${a.n}`); c.lines.splice(a.n - 1, 1); ctx.out(`Ligne ${a.n} retirée`); }],
    ['remove <nom:word>', (ctx, a) => { custom(a.nom); D.customs.delete(lower(a.nom)); ctx.out(`/${lower(a.nom)} supprimée`); sys.permsChanged(); }],
    ['desc <nom:word> <texte:text>', (ctx, a) => { custom(a.nom).desc = a.texte.slice(0, 120); ctx.out('Description changée'); }],
    ['usage <nom:word> <texte:text>', (ctx, a) => { custom(a.nom).args = a.texte.slice(0, 80); ctx.out('Arguments affichés : ' + a.texte); }],
    ['perm <nom:word> <permission:perm>', (ctx, a) => { custom(a.nom).perm = a.permission; ctx.out(`/${lower(a.nom)} demande ${a.permission}`); sys.permsChanged(); }],
    ['level <nom:word> <niveau:level>', (ctx, a) => { custom(a.nom).level = a.niveau; ctx.out(`/${lower(a.nom)} : pour ${a.niveau}`); sys.permsChanged(); }],
    ['info <nom:word>', (ctx, a) => {
      const c = custom(a.nom);
      ctx.out(`/${lower(a.nom)}${c.args ? ' ' + c.args : ''} — ${c.desc || 'sans description'} (permission ${c.perm || 'hexa.custom.' + lower(a.nom)}, niveau ${c.level})`);
      c.lines.forEach((l, i) => ctx.out(`  ${i + 1}. /${l}`, 'list'));
      return c.lines.length;
    }],
    ['list', (ctx) => { ctx.out(D.customs.size ? [...D.customs].map(([k, c]) => `/${k} (${c.lines.length})`).join(', ') : 'Aucune commande perso'); return D.customs.size; }, { level: 'all' }],
  ] });

  // ---------- Délais entre deux utilisations ----------
  sys.add({ name: 'cooldown', level: 'admin', desc: 'Un délai entre deux utilisations d\'une commande (par joueur)', audit: true, syntax: [
    ['set <commande:word> <durée:duration>', (ctx, a) => {
      const c = sys.reg.get(a.commande.replace(/^\//, '')), k = c ? c.name : lower(a.commande.replace(/^\//, ''));
      if (!c && !D.customs.has(k)) fail(`Commande inconnue : ${a.commande}`);
      if (!Number.isFinite(a['durée']) || a['durée'] > 30 * 86400) fail('De 1 seconde à 30 jours');
      D.cooldowns.set(k, a['durée']);
      ctx.out(`/${k} : une fois toutes les ${fmtDuration(a['durée'])} par joueur (le staff avec hexa.cooldown.bypass n'attend pas)`);
    }],
    ['remove <commande:word>', (ctx, a) => { const k = sys.reg.get(a.commande)?.name || lower(a.commande); if (!D.cooldowns.delete(k)) fail('Pas de délai sur cette commande'); ctx.out(`/${k} : plus de délai`); }],
    ['reset <joueur:pseudo> [commande:word]', (ctx, a) => {
      let n = 0;
      for (const k of [...D.used.keys()]) if (k.startsWith(lower(a.joueur) + '|') && (!a.commande || k.endsWith('|' + (sys.reg.get(a.commande)?.name || lower(a.commande))))) { D.used.delete(k); n++; }
      ctx.out(`${plural(n, 'délai')} remis à zéro pour ${a.joueur}`);
      return n;
    }],
    ['list', (ctx) => { ctx.out(D.cooldowns.size ? [...D.cooldowns].map(([k, s]) => `/${k} : ${fmtDuration(s)}`).join(', ') : 'Aucun délai'); return D.cooldowns.size; }, { level: 'all' }],
  ] });

  // ---------- Minuteurs ----------
  const timer = (n) => { const t = D.timers.get(n); if (!t) fail(`Minuteur inconnu : ${n}`); return t; };
  sys.add({ name: 'timer', aliases: ['minuteur'], level: 'mod', desc: 'Des minuteurs (affichés ou non) qui lancent une commande à la fin', syntax: [
    ['create <nom:name> <durée:duration> [commande:command]', (ctx, a) => {
      if (!Number.isFinite(a['durée'])) fail('Une durée finie');
      if (D.timers.size >= 50 && !D.timers.has(a.nom)) fail('50 minuteurs au plus');
      if (a.commande && !sys.can(ctx.src, 'hexa.schedule', 'admin')) fail('Une commande au bout d\'un minuteur : il faut hexa.schedule (administrateurs)');
      D.timers.set(a.nom, { dur: a['durée'], left: a['durée'], run: false, show: true, repeat: false, cmd: a.commande || '', by: by(ctx), label: a.nom });
      ctx.out(`Minuteur ${a.nom} : ${fmtDuration(a['durée'])}${a.commande ? ', puis /' + a.commande : ''} (/timer start ${a.nom})`);
    }],
    ['start <nom:name>', (ctx, a) => { const t = timer(a.nom); if (t.left <= 0) t.left = t.dur; t.run = true; ctx.out(`${a.nom} lancé (${fmtDuration(t.left)})`); }],
    ['pause <nom:name>', (ctx, a) => { const t = timer(a.nom); t.run = false; ctx.out(`${a.nom} en pause (${fmtDuration(t.left)})`); }],
    ['stop <nom:name>', (ctx, a) => { const t = timer(a.nom); t.run = false; t.left = t.dur; ctx.out(`${a.nom} arrêté et remis à ${fmtDuration(t.dur)}`); }],
    ['add <nom:name> <durée:duration>', (ctx, a) => { const t = timer(a.nom); if (!Number.isFinite(a['durée'])) fail('Une durée finie'); t.left += a['durée']; ctx.out(`${a.nom} : ${fmtDuration(t.left)}`); }],
    ['remove <nom:name>', (ctx, a) => { timer(a.nom); D.timers.delete(a.nom); ctx.out(`${a.nom} supprimé`); }],
    ['show <nom:name> <valeur:bool>', (ctx, a) => { timer(a.nom).show = a.valeur; ctx.out(`${a.nom} ${a.valeur ? 'affiché' : 'caché'}`); }],
    ['repeat <nom:name> <valeur:bool>', (ctx, a) => { timer(a.nom).repeat = a.valeur; ctx.out(`${a.nom} ${a.valeur ? 'repart à chaque fin' : 's\'arrête à la fin'}`); }],
    ['label <nom:name> <texte:text>', (ctx, a) => { timer(a.nom).label = a.texte.slice(0, 40); ctx.out('Libellé changé'); }],
    ['query <nom:name>', (ctx, a) => { const t = timer(a.nom); ctx.out(`${a.nom} : ${fmtDuration(t.left)} ${t.run ? '(en marche)' : '(arrêté)'}`); return Math.ceil(t.left); }, { level: 'all', perm: 'hexa.timer.list' }],
    ['list', (ctx) => {
      if (!D.timers.size) { ctx.out('Aucun minuteur'); return 0; }
      for (const [n, t] of D.timers) ctx.out(`  ${n} : ${fmtDuration(t.left)} / ${fmtDuration(t.dur)} ${t.run ? '▶' : '⏸'}${t.repeat ? ' ↻' : ''}${t.cmd ? ' → /' + t.cmd : ''}`, 'list');
      return D.timers.size;
    }, { level: 'all' }],
  ] });

  // ---------- Programmation ----------
  sys.add({ name: 'schedule', aliases: ['programmer'], level: 'admin', desc: 'Lancer une commande plus tard (en temps de jeu), ou régulièrement', audit: true, help: ['La commande se lance avec tes droits. Le temps de jeu s\'arrête quand le jeu est en pause (en solo).'], syntax: [
    ['in <délai:duration> <commande:command>', (ctx, a) => {
      if (!Number.isFinite(a['délai'])) fail('Un délai fini');
      if (D.schedules.length >= 500) fail('500 programmations au plus');
      const id = D.nextId++;
      D.schedules.push({ id, at: g.gameTime() + a['délai'], cmd: a.commande, by: by(ctx) });
      ctx.out(`#${id} : /${a.commande} dans ${fmtDuration(a['délai'])}`);
      return id;
    }],
    ['every <période:duration> <commande:command>', (ctx, a) => {
      if (!Number.isFinite(a['période']) || a['période'] < 1) fail('Au moins toutes les secondes');
      if (D.schedules.length >= 500) fail('500 programmations au plus');
      const id = D.nextId++;
      D.schedules.push({ id, at: g.gameTime() + a['période'], every: a['période'], cmd: a.commande, by: by(ctx) });
      ctx.out(`#${id} : /${a.commande} toutes les ${fmtDuration(a['période'])}`);
      return id;
    }],
    // (la forme de Minecraft : /schedule function <commande perso> <délai> [append|replace])
    ['function <nom:word> <délai:word> [mode:word]', (ctx, a) => {
      const k = lower(a.nom.replace(/^[a-z]+:/, ''));
      if (!D.customs.has(k)) fail(`Commande perso inconnue : ${k} (/command create)`);
      const m = /^(\d+(?:\.\d+)?)(t|s|d)?$/.exec(lower(a['délai']));
      if (!m) fail('Délai : 20t, 5s, 1d');
      const secs = Number(m[1]) * ({ t: 0.05, s: 1, d: 1200 })[m[2] || 't'];
      if (a.mode && !['append', 'replace'].includes(lower(a.mode))) fail('append ou replace');
      if (lower(a.mode || 'replace') === 'replace') D.schedules = D.schedules.filter((s) => s.cmd !== k);
      const id = D.nextId++;
      D.schedules.push({ id, at: g.gameTime() + secs, cmd: k, by: by(ctx) });
      ctx.out(`#${id} : /${k} dans ${fmtDuration(secs)}`);
      return id;
    }],
    ['cancel <id:int>', (ctx, a) => { const i = D.schedules.findIndex((s) => s.id === a.id); if (i < 0) fail(`Programmation inconnue : #${a.id}`); D.schedules.splice(i, 1); ctx.out(`#${a.id} annulée`); }],
    ['clear [commande:word]', (ctx, a) => { const n = D.schedules.length; D.schedules = a.commande ? D.schedules.filter((s) => !s.cmd.startsWith(lower(a.commande))) : []; ctx.out(`${plural(n - D.schedules.length, 'programmation')} annulée${n - D.schedules.length > 1 ? 's' : ''}`); }],
    ['list', (ctx) => {
      if (!D.schedules.length) { ctx.out('Rien de programmé'); return 0; }
      const now = g.gameTime();
      for (const s of [...D.schedules].sort((x, y) => x.at - y.at)) ctx.out(`  #${s.id} dans ${fmtDuration(s.at - now)}${s.every ? ' (puis toutes les ' + fmtDuration(s.every) + ')' : ''} : /${s.cmd} — ${s.by || 'serveur'}`, 'list');
      return D.schedules.length;
    }, { level: 'mod' }],
  ] });

  // ---------- Déclencheurs (comme Minecraft) ----------
  sys.add({ name: 'trigger', desc: 'Activer un déclencheur (objectif trigger du tableau des scores)', help: ['Le staff l\'active pour un joueur : /scoreboard players enable <joueurs> <objectif>. Une fois utilisé, il se referme.'], syntax: [
    ['<objectif:objective> [mode:word] [valeur:int]', (ctx, a) => {
      const sb = g.scoreboard(), o = sb.objectives.get(a.objectif), me = ctx.as;
      if (!me?.player) fail('Seul un joueur peut utiliser /trigger');
      if (o.criteria !== 'trigger') fail(`${a.objectif} n'est pas un objectif trigger`);
      const e = sb.entry(me.holder, o.name, true);
      if (e.locked) fail(`Tu ne peux pas utiliser ce déclencheur (${a.objectif}) pour l'instant`);
      const mode = lower(a.mode || 'add');
      if (mode !== 'add' && mode !== 'set') fail('add ou set');
      const v = a.valeur ?? 1;
      e.v = mode === 'set' ? v : e.v + v;
      e.locked = true;
      ctx.out(`Déclencheur ${a.objectif} : ${mode === 'set' ? 'mis à' : '+'} ${v}`);
      // (un événement ou une commande perso du même nom : lancés)
      const hook = D.customs.get('trigger.' + lower(a.objectif));
      if (hook) sys.runScript(hook.lines, { ...ctx, depth: ctx.depth + 1 }, String(v));
      return e.v;
    }, { perm: null }],
  ] });

  // ---------- Événements ----------
  const ev = (n) => { const e = D.events.get(n); if (!e) fail(`Événement inconnu : ${n}`); return e; };
  sys.add({ name: 'event', aliases: ['evenement', 'événement'], level: 'admin', desc: 'Des événements : annoncés, avec des commandes au début et à la fin', help: ['/execute if event <nom> run … : seulement pendant l\'événement.'], syntax: [
    ['create <nom:name> [titre:text]', (ctx, a) => { if (D.events.has(a.nom)) fail('Il existe déjà'); D.events.set(a.nom, { title: (a.titre || a.nom).slice(0, 60), active: false, until: null, by: by(ctx), on: { start: [], end: [] } }); ctx.out(`Événement ${a.nom} créé (/event on ${a.nom} start|end <commande>, /event start ${a.nom} [durée])`); }],
    ['on <nom:name> start|end <commande:command>', (ctx, a) => { const e = ev(a.nom); if (e.on[a._2].length >= 20) fail('20 commandes au plus'); e.on[a._2].push(...splitLines(a.commande)); ctx.out(`${a.nom} : ${plural(e.on[a._2].length, 'commande')} au ${a._2 === 'start' ? 'début' : 'la fin'}`); }, { perm: 'hexa.event.edit' }],
    ['clear <nom:name> start|end', (ctx, a) => { ev(a.nom).on[a._2] = []; ctx.out('Commandes retirées'); }, { perm: 'hexa.event.edit' }],
    ['start <nom:name> [durée:duration]', (ctx, a) => {
      const e = ev(a.nom);
      if (e.active) fail('Déjà en cours');
      e.active = true; e.until = Number.isFinite(a['durée']) ? Date.now() + a['durée'] * 1000 : null; e.by = by(ctx) || e.by;
      g.broadcast(`🎉 Événement : ${e.title}${e.until ? ' (pendant ' + fmtDuration(a['durée']) + ')' : ''}`, 'announce');
      for (const c of e.on.start) sys.runAs(e.by, c, 'événement ' + a.nom);
    }],
    ['stop <nom:name>', (ctx, a) => { if (!sys.stopEvent(a.nom, ctx)) fail('Pas en cours'); }],
    ['remove <nom:name>', (ctx, a) => { const e = ev(a.nom); if (e.active) sys.stopEvent(a.nom, ctx); D.events.delete(a.nom); ctx.out(`${a.nom} supprimé`); }],
    ['list', (ctx) => {
      if (!D.events.size) { ctx.out('Aucun événement'); return 0; }
      for (const [n, e] of D.events) ctx.out(`  ${n} — ${e.title}${e.active ? ' — EN COURS' + (e.until ? ' (encore ' + fmtDuration((e.until - Date.now()) / 1000) + ')' : '') : ''}`, 'list');
      return D.events.size;
    }, { level: 'all' }],
  ] });

  // ---------- Réglages ----------
  const parseCfg = (k, raw) => {
    const c = CONFIG[k], t = raw.trim();
    if (c.t === 'bool') { if (/^(true|on|oui|1)$/i.test(t)) return true; if (/^(false|off|non|0)$/i.test(t)) return false; fail('true ou false'); }
    if (c.t === 'int' || c.t === 'duration0') {
      const n = Number(t);
      if (!Number.isInteger(n)) fail('Un nombre entier');
      if ((c.min !== undefined && n < c.min) || (c.max !== undefined && n > c.max) || n < 0) fail(`De ${c.min ?? 0} à ${c.max ?? '∞'}`);
      return n;
    }
    return t.replace(/^"|"$/g, '').slice(0, 200);
  };
  sys.add({ name: 'config', aliases: ['reglages'], level: 'admin', desc: 'Les réglages du serveur', audit: true, syntax: [
    ['list', (ctx) => { for (const [k, c] of Object.entries(CONFIG)) ctx.out(`  ${k} = ${JSON.stringify(sys.cfg(k))}${k in D.config ? '' : ' (défaut)'} — ${c.desc}`, 'list'); return Object.keys(CONFIG).length; }, { perm: 'hexa.config.get' }],
    ['get <clé:cfgkey>', (ctx, a) => { ctx.out(`${a['clé']} = ${JSON.stringify(sys.cfg(a['clé']))} — ${CONFIG[a['clé']].desc}`); }],
    ['set <clé:cfgkey> <valeur:text>', (ctx, a) => { D.config[a['clé']] = parseCfg(a['clé'], a.valeur); ctx.out(`${a['clé']} = ${JSON.stringify(D.config[a['clé']])}`); }],
    ['reset <clé:cfgkey>', (ctx, a) => { delete D.config[a['clé']]; ctx.out(`${a['clé']} : valeur par défaut (${JSON.stringify(CONFIG[a['clé']].d)})`); }],
  ] });
  sys.add({ name: 'reload', level: 'admin', desc: 'Réappliquer les permissions, les ranks et les réglages (et les renvoyer aux joueurs)', audit: true, syntax: [['', (ctx) => {
    sys.perms.expire();
    sys.perms.changed();
    sys.rate.clear();
    g.reloaded?.();
    ctx.out(`Rechargé : ${sys.perms.ranks.size} ranks, ${sys.reg.cmds.size} commandes, ${D.customs.size} commandes perso, ${D.aliases.size} alias`);
  }, { perm: null }]] });

  // ---------- Remise à zéro ----------
  const RESET = {
    scores: ['le tableau des scores', () => g.scoreboard().clear()],
    tags: ['les étiquettes', () => D.tags.clear()],
    teams: ['les équipes', () => D.teams.clear()],
    variables: ['les variables', () => D.vars.clear()],
    timers: ['les minuteurs', () => D.timers.clear()],
    schedules: ['les programmations', () => { D.schedules = []; }],
    cooldowns: ['les délais', () => { D.cooldowns.clear(); D.used.clear(); }],
    logs: ['le journal des commandes', () => { D.logs = []; }],
    sanctions: ['les sanctions (bannissements, silences, historique)', () => { D.bans.clear(); D.mutes.clear(); D.sanctions = []; }],
    ranks: ['les ranks et les permissions (retour aux ranks de départ)', () => { sys.perms.clear(); sys.perms.changed(); }],
    playtime: ['les temps de jeu', () => D.playtime.clear()],
    all: ['TOUTES les données des commandes (ranks, scores, équipes, étiquettes, variables, alias, commandes perso, kits, sanctions…)', () => { D.clear(); g.scoreboard().clear(); sys.perms.clear(); sys.perms.changed(); }],
  };
  sys.add({ name: 'reset', level: 'admin', desc: 'Remettre à zéro une partie des données (avec confirmation)', audit: true, syntax: [['<quoi:word>', (ctx, a) => {
    const r = RESET[lower(a.quoi)];
    if (!r) fail(`À remettre à zéro : ${Object.keys(RESET).join(', ')}`);
    if (lower(a.quoi) === 'all' && !sys.owner(ctx.src)) fail('Seul l\'hôte peut tout remettre à zéro');
    return sys.confirm(ctx, `Effacer ${r[0]}`, () => { r[1](); g.playersChanged?.(); ctx.out(`Effacé : ${r[0]}`); });
  }, { perm: null }]], complete: (line, toks) => (toks.length === 2 ? { list: Object.keys(RESET).filter((k) => k.startsWith(lower(toks[1].t))).map((k) => ({ v: k, d: RESET[k][0] })), usage: ['/reset <quoi>'] } : null) });

  // ---------- Débogage ----------
  sys.add({ name: 'debug', level: 'admin', desc: 'Comprendre une commande, une permission, un sélecteur', syntax: [
    ['on', (ctx) => { sys.debug.add(lower(ctx.src.name)); ctx.out('Débogage : chaque commande que tu lances montre comment elle a été lue'); }],
    ['off', (ctx) => { sys.debug.delete(lower(ctx.src.name)); ctx.out('Débogage arrêté'); }],
    ['parse <commande:command>', (ctx, a) => { const c = sys.check(a.commande, ctx.src); ctx.out((c.ok ? '✓ ' : '✗ ') + c.msg, c.ok ? 'sys' : 'err'); if (c.args) for (const [k, v] of Object.entries(c.args)) if (k[0] !== '_') ctx.out(`  ${k} = ${typeof v === 'object' ? JSON.stringify(v, (key, x) => (key === 'ref' || key === 'client' ? undefined : x)).slice(0, 120) : v}`, 'list'); return c.ok ? 1 : 0; }],
    ['select <sélecteur:word>', (ctx, a) => {
      const l = sys.sel.select(a['sélecteur'], ctx);
      ctx.out(`${a['sélecteur']} → ${l.length} entité${l.length > 1 ? 's' : ''}${l.length ? ' : ' + l.slice(0, 20).map((e) => e.name + (e.player ? '' : ' (' + e.type + ')')).join(', ') : ''}${l.length > 20 ? '…' : ''}`);
      return l.length;
    }],
    ['perm <joueur:pseudo> <permission:perm>', (ctx, a) => sys.run(`rank check ${a.joueur} ${a.permission}`, ctx.src, { ctx: { ...ctx, depth: ctx.depth + 1 } }).n],
    ['stats', (ctx) => {
      const s = sys.stats;
      ctx.out(`Système de commandes ${CMD_VERSION} : ${sys.reg.cmds.size} commandes. Lancées : ${s.run}, erreurs : ${s.err}, refusées : ${s.denied}. Journal : ${D.logs.length}, audit : ${D.audit.length}, programmations : ${D.schedules.length}, minuteurs : ${D.timers.size}`);
    }],
  ] });

  // ---------- Kits ----------
  const kit = (n) => { const k = D.kits.get(lower(n)); if (!k) fail(`Kit inconnu : ${n} (/kit list)`); return k; };
  const giveKit = (ctx, e, name) => {
    const k = kit(name);
    for (const it of k.items) { const err = g.give(e, it.id, it.n); if (err) fail(`${e.name} : ${err}`); }
    return k.items.length;
  };
  sys.add({ name: 'kit', aliases: ['kits'], desc: 'Les kits d\'objets', syntax: [
    ['list', (ctx) => {
      const l = [...D.kits].filter(([n, k]) => !k.restricted || sys.can(ctx.src, 'hexa.kit.' + n, 'admin'));
      ctx.out(l.length ? `Kits : ${l.map(([n, k]) => `${n}${k.delay ? ' (' + fmtDuration(k.delay) + ')' : ''}${k.restricted ? ' 🔒' : ''}`).join(', ')}` : 'Aucun kit');
      return l.length;
    }, { perm: null }],
    ['create <nom:name> [délai:duration]', (ctx, a) => {
      const n = lower(a.nom), items = g.inventory(ctx.as || fail('Il faut un joueur')) || fail('Ton inventaire n\'est pas lisible ici');
      if (!items.length) fail('Ton inventaire est vide : le kit prend ce que tu portes');
      if (D.kits.size >= 100 && !D.kits.has(n)) fail('100 kits au plus');
      D.kits.set(n, { items: items.slice(0, 36), delay: Number.isFinite(a['délai']) ? a['délai'] : 0, restricted: false, by: by(ctx) });
      ctx.out(`Kit ${n} : ${plural(items.length, 'pile')} d'objets${a['délai'] ? ', une fois toutes les ' + fmtDuration(a['délai']) : ''} (permission hexa.kit.${n})`);
      sys.permsChanged();
    }, { level: 'admin', audit: true }],
    ['remove <nom:word>', (ctx, a) => { kit(a.nom); D.kits.delete(lower(a.nom)); ctx.out('Kit supprimé'); sys.permsChanged(); }, { level: 'admin', audit: true }],
    ['delay <nom:word> <durée:duration>', (ctx, a) => { kit(a.nom).delay = Number.isFinite(a['durée']) ? a['durée'] : 0; ctx.out('Délai changé'); }, { level: 'admin' }],
    ['restrict <nom:word> <valeur:bool>', (ctx, a) => { kit(a.nom).restricted = a.valeur; ctx.out(a.valeur ? `Il faut maintenant hexa.kit.${lower(a.nom)} pour ce kit` : 'Ce kit est pour tout le monde'); sys.permsChanged(); }, { level: 'admin' }],
    ['give <joueurs:players> <nom:word>', (ctx, a) => { let n = 0; for (const e of a.joueurs) { giveKit(ctx, e, a.nom); n++; } ctx.out(`Kit ${lower(a.nom)} donné à ${n === 1 ? a.joueurs[0].name : n + ' joueurs'}`); return n; }, { level: 'mod', cheat: true }],
    ['<nom:word>', (ctx, a) => {
      const n = lower(a.nom), k = kit(n), e = ctx.as;
      if (!e?.player) fail('Il faut un joueur');
      if (!sys.can(ctx.src, 'hexa.kit.' + n, k.restricted ? 'admin' : 'all')) fail(`Ce kit est réservé (il faut hexa.kit.${n})`);
      const key = lower(e.name) + '|' + n, last = D.kitUsed.get(key) || 0;
      if (k.delay && !sys.can(ctx.src, 'hexa.cooldown.bypass', 'admin') && (Date.now() - last) / 1000 < k.delay) fail(`Kit ${n} : encore ${fmtDuration(k.delay - (Date.now() - last) / 1000)} à attendre`);
      giveKit(ctx, e, n);
      D.kitUsed.set(key, Date.now());
      ctx.out(`Kit ${n} reçu`);
      return 1;
    }, { perm: null }],
  ] });
  // (au premier passage d'un joueur : le kit de bienvenue, voir kit.first)
  sys.firstJoin = (e) => {
    const n = sys.cfg('kit.first');
    if (n && D.kits.has(n)) try { giveKit(sys.context({ kind: 'server' }), e, n); } catch (err) { if (!(err instanceof CmdError)) throw err; }
  };
  return { Reader };
}
