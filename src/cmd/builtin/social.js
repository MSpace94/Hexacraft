// Les commandes sociales et d'information : messages privés, titres, liste, aide, règles,
// signalements, AFK, réglages du chat, annonces, votes, profils.
import { fail, fmtDuration, usageOf, oneOf, parseDuration, CmdError } from '../core.js?v=1.2.0-mx5oyu98';
import { CMD_VERSION } from '../system.js?v=1.2.0-mx5oyu98';

const lower = (s) => String(s || '').toLowerCase();
const plural = (n, w) => `${n} ${w}${n > 1 ? 's' : ''}`;
const date = (t) => new Date(t).toLocaleString('fr-FR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
// Un texte de /title : simple, ou {"text":"…","color":"…"} comme Minecraft
export function richText(raw) {
  const t = raw.trim();
  if (/^[{"[]/.test(t)) {
    try {
      const v = JSON.parse(t);
      if (typeof v === 'string') return { text: v };
      const flat = (o) => (typeof o === 'string' ? o : Array.isArray(o) ? o.map(flat).join('') : (o?.text || '') + (Array.isArray(o?.extra) ? o.extra.map(flat).join('') : ''));
      return { text: flat(v), color: Array.isArray(v) ? v[0]?.color : v.color, bold: !!v.bold };
    } catch { /* (du texte simple) */ }
  }
  return { text: t };
}

export function install(sys) {
  const g = sys.g, D = sys.data;
  const me = (ctx) => { const n = ctx.src.name || ctx.as?.name; if (!n) fail('Il faut un joueur pour cette commande'); return n; };
  const muted = (name) => { const m = D.mutes.get(lower(name)); return m && (!m.until || m.until > Date.now()) ? m : null; };

  // ---------- Messages privés ----------
  const pm = (ctx, targets, text) => {
    const from = me(ctx);
    if (muted(from) && !sys.can(ctx.src, 'hexa.chat.bypass', 'mod')) fail('Tu es réduit au silence : pas de message privé');
    let n = 0;
    for (const t of targets) {
      if (lower(t.name) === lower(from)) { ctx.out('Tu ne peux pas t\'écrire à toi-même', 'err'); continue; }
      if (D.msgoff.has(lower(t.name)) && !sys.can(ctx.src, 'hexa.msgtoggle.bypass', 'mod')) { ctx.out(`${t.name} ne reçoit pas de messages privés`, 'err'); continue; }
      g.pm(from, t.name, text);
      sys.lastPm.set(lower(from), t.name);
      sys.lastPm.set(lower(t.name), from);
      n++;
    }
    return n;
  };
  sys.add({
    name: 'msg', aliases: ['tell', 'w', 'm', 'mp'], desc: 'Un message privé', syntax: [
      ['<joueurs:players> <message:text>', (ctx, a) => pm(ctx, a.joueurs, a.message)],
    ],
  });
  sys.add({
    name: 'r', aliases: ['reply', 'repondre'], desc: 'Répondre au dernier message privé', syntax: [
      ['<message:text>', (ctx, a) => {
        const to = sys.lastPm.get(lower(me(ctx)));
        if (!to) fail('Personne à qui répondre');
        const e = g.entities().find((x) => x.player && lower(x.name) === lower(to));
        if (!e) fail(`${to} n'est plus connecté`);
        return pm(ctx, [e], a.message);
      }],
    ],
  });
  sys.add({ name: 'msgtoggle', aliases: ['togglemsg'], desc: 'Recevoir ou non les messages privés', syntax: [['', (ctx) => {
    const k = lower(me(ctx));
    if (D.msgoff.has(k)) { D.msgoff.delete(k); ctx.out('Tu reçois de nouveau les messages privés'); } else { D.msgoff.add(k); ctx.out('Tu ne reçois plus les messages privés (sauf du staff)'); }
  }, { perm: null }]] });

  // ---------- Titres ----------
  sys.add({
    name: 'title', level: 'mod', desc: 'Un titre, un sous-titre ou une barre d\'action à l\'écran', syntax: [
      ['<cibles:players> clear', (ctx, a) => { for (const e of a.cibles) g.title(e, 'clear'); return a.cibles.length; }],
      ['<cibles:players> reset', (ctx, a) => { for (const e of a.cibles) g.title(e, 'reset'); return a.cibles.length; }],
      ['<cibles:players> times <apparition:int> <durée:int> <disparition:int>', (ctx, a) => {
        for (const x of [a.apparition, a['durée'], a.disparition]) if (x < 0 || x > 72000) fail('Durées en ticks (20 par seconde), de 0 à 72000');
        for (const e of a.cibles) g.title(e, 'times', null, [a.apparition, a['durée'], a.disparition]);
        return a.cibles.length;
      }, { perm: 'times' }],
      ['<cibles:players> title|subtitle|actionbar <texte:text>', (ctx, a) => {
        const t = richText(a.texte), kind = a._1;
        for (const e of a.cibles) g.title(e, kind, t);
        ctx.out(`${kind === 'title' ? 'Titre' : kind === 'subtitle' ? 'Sous-titre' : 'Barre d\'action'} affiché pour ${a.cibles.length === 1 ? a.cibles[0].name : plural(a.cibles.length, 'joueur')}`);
        return a.cibles.length;
      }, { perm: 'show' }],
    ],
  });
  sys.add({ name: 'actionbar', level: 'mod', desc: 'Un message dans la barre d\'action', syntax: [['<cibles:players> <texte:text>', (ctx, a) => {
    const t = richText(a.texte);
    for (const e of a.cibles) g.title(e, 'actionbar', t);
    return a.cibles.length;
  }, { perm: null }]] });

  // ---------- Joueurs ----------
  sys.add({ name: 'list', aliases: ['liste', 'online'], desc: 'Les joueurs connectés', syntax: [['', (ctx) => {
    const l = g.entities().filter((e) => e.player);
    ctx.out(`Joueurs connectés (${l.length}) :`);
    for (const e of l) {
      const d = sys.perms.display(e.name), t = g.teamOf(e.holder);
      ctx.out(`  ${d.pre}${e.name}${d.suf}${t ? ' [' + (D.teams.get(t)?.display || t) + ']' : ''}${sys.isAfk(e.name) ? ' (AFK)' : ''} — ${g.realmName(e.realm)}${e.ping != null ? ' — ' + e.ping + ' ms' : ''}`, 'list');
    }
    return l.length;
  }, { perm: null }]] });
  sys.add({ name: 'ping', desc: 'La latence (en ligne)', syntax: [['[joueur:player]', (ctx, a) => {
    const e = a.joueur || ctx.as;
    if (!e?.player) fail('Il faut un joueur');
    if (!g.online()) { ctx.out('Pas en ligne : aucune latence'); return 1; }
    ctx.out(e.self && g.isHost() ? `${e.name} : c'est l'hôte (0 ms)` : `${e.name} : ${e.ping ?? '?'} ms`);
    return 1;
  }, { perm: null }]] });
  sys.add({ name: 'afk', desc: 'Absent : en solo, le monde continue sans toi ; en ligne, les autres le voient', syntax: [['[message:text]', (ctx, a) => {
    if (!g.online()) { g.soloAfk(); return 1; }
    const n = me(ctx), on = !sys.isAfk(n);
    sys.setAfk(n, on, true);
    if (on && a.message) g.broadcast(`${n} : ${a.message}`, 'sys');
    return 1;
  }, { perm: null }]] });
  sys.add({ name: 'playtime', aliases: ['tempsdejeu'], desc: 'Le temps de jeu', syntax: [
    ['top', (ctx) => {
      const l = [...D.playtime].sort((x, y) => y[1] - x[1]).slice(0, 10);
      if (!l.length) fail('Aucun temps de jeu enregistré');
      ctx.out('Les plus assidus :');
      l.forEach(([k, s], i) => ctx.out(`  ${i + 1}. ${D.seen.get(k)?.name || k} : ${fmtDuration(s)}`, 'list'));
      return l.length;
    }, { perm: null }],
    ['[joueur:pseudo]', (ctx, a) => {
      const n = a.joueur || me(ctx), s = D.playtime.get(lower(n)) || 0;
      if (a.joueur && lower(a.joueur) !== lower(ctx.src.name) && !sys.can(ctx.src, 'hexa.playtime.others', 'all')) fail('Tu ne peux voir que le tien');
      ctx.out(`Temps de jeu de ${n} : ${fmtDuration(s)}`);
      return 1;
    }, { perm: null }],
  ] });
  sys.add({ name: 'profile', aliases: ['profil', 'whois'], desc: 'Le profil d\'un joueur', syntax: [['[joueur:pseudo]', (ctx, a) => {
    const n = a.joueur || me(ctx), k = lower(n), staff = sys.can(ctx.src, 'hexa.profile.full', 'mod');
    const seen = D.seen.get(k), on = g.isOnline(n), d = sys.perms.display(n);
    if (!seen && !on && !g.isOwnerName(n)) fail(`Joueur inconnu ici : ${n}`);
    ctx.out(`— Profil de ${d.pre}${seen?.name || n}${d.suf} —`);
    ctx.out(`  Ranks : ${sys.perms.ranksOf(n).map((r) => r.name).join(', ') || 'aucun'}${g.isOwnerName(n) ? ' (hôte : tous les droits)' : ''}`, 'list');
    const t = g.teamOf(n);
    if (t) ctx.out(`  Équipe : ${D.teams.get(t)?.display || t}`, 'list');
    ctx.out(`  ${on ? 'Connecté' + (sys.isAfk(n) ? ' (AFK)' : '') : 'Vu le ' + (seen?.last ? date(seen.last) : '?')}${seen?.first ? ' — première venue le ' + date(seen.first) : ''}`, 'list');
    ctx.out(`  Temps de jeu : ${fmtDuration(D.playtime.get(k) || 0)}`, 'list');
    const tags = [...g.tagsOf(n)];
    if (tags.length) ctx.out(`  Étiquettes : ${tags.join(', ')}`, 'list');
    if (staff) {
      const s = D.sanctions.filter((x) => lower(x.who) === k);
      ctx.out(`  Sanctions : ${s.length}${D.bans.has(k) ? ' — BANNI' : ''}${muted(n) ? ' — réduit au silence' : ''}`, 'list');
    }
    return 1;
  }, { perm: null }]] });

  // ---------- Infos ----------
  sys.add({ name: 'version', aliases: ['ver'], desc: 'La version du jeu et des commandes', syntax: [['', (ctx) => {
    ctx.out(`HexaCraft ${g.version()} — système de commandes ${CMD_VERSION} (${sys.reg.cmds.size} commandes, ${D.aliases.size} alias, ${D.customs.size} commandes perso)`);
  }, { perm: null }]] });
  sys.add({ name: 'uptime', desc: 'Depuis quand la partie tourne', syntax: [['', (ctx) => { ctx.out(`En marche depuis ${fmtDuration((Date.now() - sys.started) / 1000)}`); }, { perm: null }]] });
  sys.add({ name: 'serverinfo', aliases: ['info', 'serveur'], desc: 'Les informations sur la partie', syntax: [['', (ctx) => {
    const l = g.entities().filter((e) => e.player), w = g.worldInfo();
    ctx.out(`— ${sys.cfg('server.name') || w.name} —`);
    ctx.out(`  Version ${g.version()} · ${g.online() ? 'en ligne, hôte : ' + w.host : 'en solo'} · ${plural(l.length, 'joueur')} · ${w.mode}`, 'list');
    ctx.out(`  Astre de l'hôte : ${g.realmName(g.here())} · jour ${w.day} · en marche depuis ${fmtDuration((Date.now() - sys.started) / 1000)}`, 'list');
    ctx.out(`  ${D.whitelist.on ? 'Liste blanche active' : 'Ouvert à tous'}${D.maint.on ? ' · EN MAINTENANCE' : ''} · ${sys.perms.ranks.size} ranks · ${D.teams.size} équipes`, 'list');
    if (D.rules.length) ctx.out('  Règles : /rules', 'list');
  }, { perm: null }]] });

  // ---------- Aide ----------
  sys.add({ name: 'help', aliases: ['aide', '?'], desc: 'Les commandes que tu peux utiliser', syntax: [
    ['<commande:word>', (ctx, a) => {
      const c = sys.reg.get(a.commande.replace(/^\//, ''));
      if (!c) {
        if (/^\d+$/.test(a.commande)) return page(ctx, Number(a.commande));
        const al = D.aliases.get(lower(a.commande)), cu = D.customs.get(lower(a.commande));
        if (al) { ctx.out(`/${a.commande} : alias de /${al.cmd}`); return 1; }
        if (cu) { ctx.out(`/${a.commande} : ${cu.desc || 'commande perso'} (${plural(cu.lines.length, 'ligne')})`); return 1; }
        fail(`Commande inconnue : ${a.commande}`);
      }
      if (!sys.cmdAllowed(ctx.src, c)) fail('Tu n\'as pas accès à cette commande');
      ctx.out(`— /${c.name}${c.aliases.length ? ' (' + c.aliases.map((x) => '/' + x).join(', ') + ')' : ''} : ${c.desc} —`);
      for (const v of c.variants) {
        const ok = !v.perm || sys.can(ctx.src, v.perm, v.level || c.level);
        ctx.out(`  ${usageOf(c, v)}${ok ? '' : '   (pas la permission)'}${v.perm && sys.can(ctx.src, 'hexa.perm', 'admin') ? '   [' + v.perm + ']' : ''}`, ok ? 'list' : 'muted');
      }
      for (const l of c.help || []) ctx.out('  ' + l, 'info');
      ctx.out(`  Permission : ${c.perm} · pour : ${{ all: 'tout le monde', mod: 'modérateurs', admin: 'administrateurs' }[c.level]}`, 'muted');
      return 1;
    }, { perm: null }],
    ['', (ctx) => page(ctx, 1), { perm: null }],
  ] });
  function page(ctx, n) {
    const list = sys.reg.list().filter((c) => sys.cmdAllowed(ctx.src, c) && !c.hidden);
    const per = 14, pages = Math.max(1, Math.ceil(list.length / per));
    if (n < 1 || n > pages) fail(`Page ${n} : il y en a ${pages}`);
    ctx.out(`— Commandes (page ${n}/${pages}) — /help <commande> pour le détail, Tab pour compléter —`);
    for (const c of list.slice((n - 1) * per, n * per)) ctx.out(`  /${c.name} : ${c.desc}`, 'list');
    if (n === 1) {
      const cu = [...D.customs.keys()].filter((k) => sys.can(ctx.src, D.customs.get(k).perm || 'hexa.custom.' + k, D.customs.get(k).level || 'all'));
      if (cu.length) ctx.out(`  Commandes du serveur : ${cu.map((k) => '/' + k).join(', ')}`, 'list');
      if (D.aliases.size) ctx.out(`  Alias : ${[...D.aliases.keys()].map((k) => '/' + k).join(', ')}`, 'list');
    }
    if (n < pages) ctx.out(`  … /help ${n + 1} pour la suite`, 'muted');
    return 1;
  }

  // ---------- Règles ----------
  sys.add({ name: 'rules', aliases: ['regles', 'règles'], desc: 'Les règles du serveur', syntax: [
    ['add <règle:text>', (ctx, a) => { if (D.rules.length >= 50) fail('50 règles au plus'); D.rules.push(a['règle'].slice(0, 200)); ctx.out(`Règle ${D.rules.length} ajoutée`); }, { level: 'admin', audit: true }],
    ['set <n:int> <règle:text>', (ctx, a) => { if (!D.rules[a.n - 1]) fail(`Pas de règle ${a.n}`); D.rules[a.n - 1] = a['règle'].slice(0, 200); ctx.out(`Règle ${a.n} modifiée`); }, { level: 'admin', audit: true }],
    ['remove <n:int>', (ctx, a) => { if (!D.rules[a.n - 1]) fail(`Pas de règle ${a.n}`); D.rules.splice(a.n - 1, 1); ctx.out(`Règle ${a.n} retirée`); }, { level: 'admin', audit: true }],
    ['clear', (ctx) => sys.confirm(ctx, `Effacer les ${D.rules.length} règles`, () => { D.rules = []; ctx.out('Règles effacées'); }), { level: 'admin', audit: true }],
    ['', (ctx) => {
      if (!D.rules.length) { ctx.out('Aucune règle pour l\'instant' + (sys.can(ctx.src, 'hexa.rules.add', 'admin') ? ' (/rules add <règle>)' : '')); return 0; }
      ctx.out('— Règles du serveur —');
      D.rules.forEach((r, i) => ctx.out(`  ${i + 1}. ${r}`, 'list'));
      return D.rules.length;
    }, { perm: null }],
  ] });

  // ---------- Signalements ----------
  sys.add({ name: 'report', aliases: ['signaler'], desc: 'Signaler un joueur au staff', syntax: [
    ['list', (ctx) => {
      const l = D.reports.filter((r) => r.open);
      if (!l.length) { ctx.out('Aucun signalement ouvert'); return 0; }
      for (const r of l.slice(-20)) ctx.out(`  #${r.id} ${date(r.t)} — ${r.by} signale ${r.who} : ${r.reason}`, 'list');
      return l.length;
    }, { level: 'mod' }],
    ['close <id:int> [note:text]', (ctx, a) => {
      const r = D.reports.find((x) => x.id === a.id);
      if (!r) fail(`Signalement inconnu : #${a.id}`);
      if (!r.open) fail('Déjà fermé');
      r.open = false; r.closedBy = ctx.src.name; r.note = a.note || '';
      ctx.out(`Signalement #${a.id} fermé`);
      if (g.isOnline(r.by)) g.tell(r.by, `Ton signalement contre ${r.who} a été traité${a.note ? ' : ' + a.note : ''}`, 'sys');
    }, { level: 'mod', audit: true }],
    ['<joueur:pseudo> <raison:text>', (ctx, a) => {
      const by = me(ctx);
      if (lower(a.joueur) === lower(by)) fail('Tu ne peux pas te signaler toi-même');
      const cd = sys.cfg('report.cooldown'), last = D.reports.filter((r) => lower(r.by) === lower(by)).pop();
      if (last && (Date.now() - last.t) / 1000 < cd && !sys.isStaff(by)) fail(`Attends ${fmtDuration(cd - (Date.now() - last.t) / 1000)} avant un autre signalement`);
      const r = { id: (D.reports.at(-1)?.id || 0) + 1, t: Date.now(), by, who: a.joueur, reason: a.raison.slice(0, 200), open: true };
      D.reports.push(r);
      ctx.out(`Merci : ${a.joueur} est signalé au staff (#${r.id})`);
      for (const e of g.entities()) if (e.player && lower(e.name) !== lower(by) && (sys.isStaff(e.name) || sys.perms.allowed(e.name, 'hexa.report.notify', 'mod'))) g.tell(e.name, `⚑ Signalement #${r.id} : ${by} signale ${a.joueur} — ${r.reason} (/report list)`, 'warn');
      return 1;
    }, { perm: null }],
  ] });

  // ---------- Le chat ----------
  sys.add({ name: 'chat', desc: 'Réglages du chat', syntax: [
    ['clear', (ctx) => { g.clearChat(ctx.src.name); }, { perm: null }],
    ['history', (ctx) => { g.chatHistory(ctx.src.name); }, { perm: null }],
    ['slow <durée:duration>', (ctx, a) => {
      if (!Number.isFinite(a['durée'])) fail('Une durée en secondes (0s pour arrêter)');
      D.config['chat.slowmode'] = a['durée'];
      g.broadcast(a['durée'] > 0 ? `Chat lent : un message toutes les ${fmtDuration(a['durée'])}` : 'Chat lent arrêté', 'sys');
    }, { level: 'mod', audit: true }],
    ['off', (ctx) => { sys.data.config['chat.enabled'] = false; g.broadcast('Le chat est fermé par le staff', 'sys'); }, { level: 'mod', audit: true }],
    ['on', (ctx) => { sys.data.config['chat.enabled'] = true; g.broadcast('Le chat est rouvert', 'sys'); }, { level: 'mod', audit: true }],
    ['filter add <mot:word>', (ctx, a) => { const w = lower(a.mot); if (D.chat.filter.includes(w)) fail('Déjà filtré'); D.chat.filter.push(w); ctx.out(`« ${w} » sera masqué dans le chat`); }, { level: 'mod', perm: 'filter' }],
    ['filter remove <mot:word>', (ctx, a) => { const i = D.chat.filter.indexOf(lower(a.mot)); if (i < 0) fail('Pas dans le filtre'); D.chat.filter.splice(i, 1); ctx.out('Retiré du filtre'); }, { level: 'mod', perm: 'filter' }],
    ['filter list', (ctx) => { ctx.out(D.chat.filter.length ? 'Mots filtrés : ' + D.chat.filter.join(', ') : 'Aucun mot filtré'); }, { level: 'mod', perm: 'filter' }],
  ] });

  // ---------- Annonces ----------
  sys.add({ name: 'announcement', aliases: ['annonce', 'announce', 'bc', 'broadcast'], level: 'mod', desc: 'Les annonces (tout de suite, ou à intervalle régulier)', syntax: [
    ['now <texte:text>', (ctx, a) => { g.broadcast('📢 ' + a.texte, 'announce'); return 1; }, { audit: true }],
    ['add <texte:text>', (ctx, a) => { const id = (D.ann.list.at(-1)?.id || 0) + 1; D.ann.list.push({ id, text: a.texte.slice(0, 200) }); ctx.out(`Annonce #${id} ajoutée${D.ann.on ? '' : ' (/announcement on pour les lancer)'}`); }, { level: 'admin' }],
    ['remove <id:int>', (ctx, a) => { const i = D.ann.list.findIndex((x) => x.id === a.id); if (i < 0) fail(`Annonce inconnue : #${a.id}`); D.ann.list.splice(i, 1); ctx.out('Annonce retirée'); }, { level: 'admin' }],
    ['list', (ctx) => {
      ctx.out(`Annonces : ${D.ann.on ? 'en marche' : 'arrêtées'}, toutes les ${fmtDuration(D.ann.every)}`);
      for (const x of D.ann.list) ctx.out(`  #${x.id} ${x.text}`, 'list');
      return D.ann.list.length;
    }],
    ['interval <durée:duration>', (ctx, a) => { if (!Number.isFinite(a['durée']) || a['durée'] < 30) fail('30 secondes au moins'); D.ann.every = a['durée']; ctx.out(`Une annonce toutes les ${fmtDuration(a['durée'])}`); }, { level: 'admin' }],
    ['on', (ctx) => { if (!D.ann.list.length) fail('Aucune annonce (/announcement add <texte>)'); D.ann.on = true; D.ann.t = 0; ctx.out('Annonces lancées'); }, { level: 'admin' }],
    ['off', (ctx) => { D.ann.on = false; ctx.out('Annonces arrêtées'); }, { level: 'admin' }],
  ] });

  // ---------- Votes ----------
  sys.add({ name: 'vote', aliases: ['sondage'], desc: 'Les votes', syntax: [
    ['start <durée:duration> <question:string> <options:text>', (ctx, a) => {
      if (D.vote) fail('Un vote est déjà en cours (/vote end)');
      const opts = a.options.split(/\s*[|,;]\s*/).map((x) => x.trim()).filter(Boolean).slice(0, 9);
      if (opts.length < 2) fail('Au moins deux choix, séparés par | (ex. Oui | Non)');
      if (!Number.isFinite(a['durée']) || a['durée'] < 10 || a['durée'] > 86400) fail('Durée : de 10 secondes à 1 jour');
      D.vote = { q: a.question.slice(0, 120), opts, votes: new Map(), until: Date.now() + a['durée'] * 1000, by: ctx.src.name };
      g.broadcast(`🗳 Vote : « ${D.vote.q} » — ${opts.map((o, i) => `${i + 1}. ${o}`).join('   ')} — /vote <numéro> (${fmtDuration(a['durée'])})`, 'announce');
    }, { level: 'mod', audit: true }],
    ['end', (ctx) => { if (!D.vote) fail('Aucun vote en cours'); sys.endVote(); }, { level: 'mod' }],
    ['cancel', (ctx) => { if (!D.vote) fail('Aucun vote en cours'); D.vote = null; g.broadcast('Vote annulé', 'sys'); }, { level: 'mod' }],
    ['results', (ctx) => {
      const v = D.vote;
      if (!v) fail('Aucun vote en cours');
      const n = v.opts.map(() => 0);
      for (const i of v.votes.values()) n[i]++;
      ctx.out(`« ${v.q} » (encore ${fmtDuration((v.until - Date.now()) / 1000)}) : ${v.opts.map((o, i) => `${o} : ${n[i]}`).join(', ')}`);
    }, { perm: null }],
    ['<choix:int>', (ctx, a) => {
      const v = D.vote;
      if (!v) fail('Aucun vote en cours');
      if (a.choix < 1 || a.choix > v.opts.length) fail(`Choix de 1 à ${v.opts.length}`);
      const k = lower(me(ctx)), was = v.votes.get(k);
      v.votes.set(k, a.choix - 1);
      ctx.out(was === undefined ? `Vote enregistré : ${v.opts[a.choix - 1]}` : `Vote changé : ${v.opts[a.choix - 1]}`);
    }, { perm: null }],
  ] });

  // ---------- Confirmer ----------
  sys.add({ name: 'confirm', aliases: ['confirmer'], desc: 'Confirmer (ou annuler) une action sensible', noCooldown: true, syntax: [
    ['annuler|cancel', (ctx) => { if (!sys.pending.delete(lower(ctx.src.name || ctx.src.kind))) fail('Rien à annuler'); ctx.out('Annulé'); }, { perm: null }],
    ['', (ctx) => {
      const k = lower(ctx.src.name || ctx.src.kind), p = sys.pending.get(k);
      if (!p || p.until < Date.now()) { sys.pending.delete(k); fail('Rien à confirmer (ou c\'était il y a plus de 30 secondes)'); }
      sys.pending.delete(k);
      try { p.run(); } catch (e) { if (e instanceof CmdError) fail(e.message); throw e; }
      sys.auditLog(ctx.src, 'confirmé : ' + p.desc);
      return 1;
    }, { perm: null }],
  ] });
  return { richText, parseDuration, oneOf };
}
