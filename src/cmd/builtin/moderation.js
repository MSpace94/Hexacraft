// La modération : /kick, /ban, /unban, /mute, /unmute, /whitelist, /maintenance, /history, /invsee,
// /enderchest, /audit, /logs, /sudo.
//
// Protection contre les abus : on ne sanctionne pas l'hôte, ni quelqu'un d'un rank aussi haut ou plus
// haut que le sien (sauf l'hôte) ; tout est noté dans le journal d'audit.
import { fail, fmtDuration } from '../core.js?v=1.2.0-mx5oyu98';

const lower = (s) => String(s || '').toLowerCase();
const date = (t) => new Date(t).toLocaleString('fr-FR', { day: '2-digit', month: '2-digit', year: '2-digit', hour: '2-digit', minute: '2-digit' });

export function install(sys) {
  const g = sys.g, D = sys.data;
  const power = (name) => (g.isOwnerName(name) ? Infinity : sys.perms.top(name)?.priority ?? 0);
  const by = (ctx) => ctx.src.name || (ctx.src.kind === 'block' ? 'bloc de commande' : ctx.src.kind);
  // (on ne touche qu'à plus petit que soi)
  const guard = (ctx, target, what) => {
    if (g.isOwnerName(target)) fail(`On ne peut pas ${what} l'hôte`);
    if (ctx.src.name && lower(ctx.src.name) === lower(target)) fail(`Tu ne peux pas te ${what} toi-même`);
    if (!sys.owner(ctx.src) && ctx.src.name && power(target) >= power(ctx.src.name)) fail(`${target} a un rank aussi haut que le tien (ou plus) : tu ne peux pas le ${what}`);
  };
  const live = (m, k) => { const e = m.get(lower(k)); return e && (!e.until || e.until > Date.now()) ? e : null; };

  // ---------- Les entrées (bannis, liste blanche, maintenance) : appelé par le réseau ----------
  sys.joinCheck = (name) => {
    const k = lower(name), b = live(D.bans, k);
    if (b) return `Tu es banni de ce serveur${b.reason ? ' : ' + b.reason : ''}${b.until ? ' (encore ' + fmtDuration((b.until - Date.now()) / 1000) + ')' : ''}`;
    if (D.maint.on && !sys.perms.allowed(name, 'hexa.maintenance.bypass', 'mod')) return `Serveur en maintenance${D.maint.msg ? ' : ' + D.maint.msg : ''}`;
    if (D.whitelist.on && !D.whitelist.names.has(k) && !sys.isStaff(name)) return 'Tu n\'es pas sur la liste blanche de ce serveur';
    return null;
  };
  sys.isMuted = (name) => live(D.mutes, name);

  // ---------- Expulser ----------
  sys.add({ name: 'kick', level: 'mod', desc: 'Expulser un joueur', audit: true, syntax: [['<joueurs:players> [raison:text]', (ctx, a) => {
    let n = 0;
    for (const e of a.joueurs) {
      try { guard(ctx, e.name, 'expulser'); } catch (err) { ctx.out(err.message, 'err'); continue; }
      if (e.self) { ctx.out('L\'hôte ne peut pas être expulsé', 'err'); continue; }
      const reason = a.raison || 'Expulsé par ' + by(ctx);
      g.kick(e.name, reason);
      sys.sanction('kick', e.name, by(ctx), a.raison);
      g.broadcast(`${e.name} a été expulsé (${reason})`, 'sys');
      n++;
    }
    return n;
  }, { perm: null }]] });

  // ---------- Bannir ----------
  const ban = (ctx, name, dur, reason) => {
    guard(ctx, name, 'bannir');
    const until = Number.isFinite(dur) ? Date.now() + dur * 1000 : null;
    D.bans.set(lower(name), { name, by: by(ctx), reason: reason || '', until, t: Date.now() });
    sys.sanction('ban', name, by(ctx), reason, dur);
    if (g.isOnline(name)) g.kick(name, `Banni${reason ? ' : ' + reason : ''}${until ? ' pour ' + fmtDuration(dur) : ''}`);
    g.broadcast(`${name} a été banni ${until ? 'pour ' + fmtDuration(dur) : 'définitivement'}${reason ? ' (' + reason + ')' : ''}`, 'sys');
    return 1;
  };
  sys.add({ name: 'ban', aliases: ['tempban'], level: 'mod', desc: 'Bannir un joueur (pour un temps, ou définitivement)', audit: true, help: ['Durées : 30m, 2h, 7j, perm (définitif). /ban Bob 1j triche'], syntax: [
    ['list', (ctx) => {
      const l = [...D.bans.values()].filter((b) => !b.until || b.until > Date.now());
      if (!l.length) { ctx.out('Personne n\'est banni'); return 0; }
      for (const b of l) ctx.out(`  ${b.name} — par ${b.by}, le ${date(b.t)}${b.until ? ', encore ' + fmtDuration((b.until - Date.now()) / 1000) : ', définitif'}${b.reason ? ' : ' + b.reason : ''}`, 'list');
      return l.length;
    }, { perm: 'hexa.ban' }],
    ['<joueur:pseudo> <durée:duration> [raison:text]', (ctx, a) => ban(ctx, a.joueur, a['durée'], a.raison), { perm: null }],
    ['<joueur:pseudo> [raison:text]', (ctx, a) => ban(ctx, a.joueur, Infinity, a.raison), { perm: null }],
  ] });
  sys.add({ name: 'unban', aliases: ['pardon', 'debannir'], level: 'mod', desc: 'Lever un bannissement', audit: true, syntax: [['<joueur:pseudo>', (ctx, a) => {
    if (!D.bans.delete(lower(a.joueur))) fail(`${a.joueur} n'est pas banni`);
    sys.sanction('unban', a.joueur, by(ctx));
    ctx.out(`${a.joueur} n'est plus banni`);
  }, { perm: null }]] });

  // ---------- Réduire au silence ----------
  const mute = (ctx, name, dur, reason) => {
    guard(ctx, name, 'réduire au silence');
    const until = Number.isFinite(dur) ? Date.now() + dur * 1000 : null;
    D.mutes.set(lower(name), { name, by: by(ctx), reason: reason || '', until, t: Date.now() });
    sys.sanction('mute', name, by(ctx), reason, dur);
    if (g.isOnline(name)) g.tell(name, `Tu es réduit au silence ${until ? 'pour ' + fmtDuration(dur) : 'jusqu\'à nouvel ordre'}${reason ? ' : ' + reason : ''}`, 'warn');
    ctx.out(`${name} est réduit au silence ${until ? 'pour ' + fmtDuration(dur) : 'définitivement'}`);
    return 1;
  };
  sys.add({ name: 'mute', level: 'mod', desc: 'Empêcher un joueur d\'écrire dans le chat', audit: true, syntax: [
    ['list', (ctx) => {
      const l = [...D.mutes.values()].filter((b) => !b.until || b.until > Date.now());
      if (!l.length) { ctx.out('Personne n\'est réduit au silence'); return 0; }
      for (const b of l) ctx.out(`  ${b.name} — par ${b.by}${b.until ? ', encore ' + fmtDuration((b.until - Date.now()) / 1000) : ''}${b.reason ? ' : ' + b.reason : ''}`, 'list');
      return l.length;
    }, { perm: 'hexa.mute' }],
    ['<joueur:pseudo> <durée:duration> [raison:text]', (ctx, a) => mute(ctx, a.joueur, a['durée'], a.raison), { perm: null }],
    ['<joueur:pseudo> [raison:text]', (ctx, a) => mute(ctx, a.joueur, Infinity, a.raison), { perm: null }],
  ] });
  sys.add({ name: 'unmute', level: 'mod', desc: 'Rendre la parole à un joueur', audit: true, syntax: [['<joueur:pseudo>', (ctx, a) => {
    if (!D.mutes.delete(lower(a.joueur))) fail(`${a.joueur} n'est pas réduit au silence`);
    sys.sanction('unmute', a.joueur, by(ctx));
    if (g.isOnline(a.joueur)) g.tell(a.joueur, 'Tu peux de nouveau écrire dans le chat', 'sys');
    ctx.out(`${a.joueur} peut de nouveau parler`);
  }, { perm: null }]] });

  // ---------- Liste blanche ----------
  sys.add({ name: 'whitelist', aliases: ['listeblanche'], level: 'admin', desc: 'La liste blanche (seuls ses joueurs peuvent entrer)', audit: true, syntax: [
    ['on', (ctx) => {
      D.whitelist.on = true;
      for (const e of g.entities()) if (e.player && !e.self) D.whitelist.names.add(lower(e.name)); // (ceux qui sont là restent)
      ctx.out(`Liste blanche active (${D.whitelist.names.size} joueurs, staff toujours admis)`);
    }],
    ['off', (ctx) => { D.whitelist.on = false; ctx.out('Liste blanche arrêtée : tout le monde peut entrer'); }],
    ['add <joueur:pseudo>', (ctx, a) => { const k = lower(a.joueur); if (D.whitelist.names.has(k)) fail('Déjà sur la liste'); D.whitelist.names.add(k); ctx.out(`${a.joueur} ajouté à la liste blanche`); }],
    ['remove <joueur:pseudo>', (ctx, a) => {
      if (!D.whitelist.names.delete(lower(a.joueur))) fail('Pas sur la liste');
      ctx.out(`${a.joueur} retiré de la liste blanche`);
      if (D.whitelist.on && g.isOnline(a.joueur) && !sys.isStaff(a.joueur)) g.kick(a.joueur, 'Retiré de la liste blanche');
    }],
    ['list', (ctx) => { ctx.out(`Liste blanche (${D.whitelist.on ? 'active' : 'arrêtée'}) : ${[...D.whitelist.names].join(', ') || 'vide'}`); return D.whitelist.names.size; }],
    ['reload', (ctx) => { let n = 0; if (D.whitelist.on) for (const e of g.entities()) if (e.player && !e.self && !D.whitelist.names.has(lower(e.name)) && !sys.isStaff(e.name)) { g.kick(e.name, 'Pas sur la liste blanche'); n++; } ctx.out(`Liste blanche appliquée (${n} expulsé${n > 1 ? 's' : ''})`); }],
  ] });

  // ---------- Maintenance ----------
  sys.add({ name: 'maintenance', level: 'admin', desc: 'Fermer le serveur (seul le staff reste et entre)', audit: true, syntax: [
    ['on [message:text]', (ctx, a) => sys.confirm(ctx, 'Passer en maintenance (les joueurs hors staff seront expulsés)', () => {
      D.maint = { on: true, msg: a.message || '' };
      let n = 0;
      for (const e of g.entities()) if (e.player && !e.self && !sys.perms.allowed(e.name, 'hexa.maintenance.bypass', 'mod')) { g.kick(e.name, `Maintenance${a.message ? ' : ' + a.message : ''}`); n++; }
      g.broadcast(`Serveur en maintenance${a.message ? ' : ' + a.message : ''} (${n} joueur${n > 1 ? 's' : ''} expulsé${n > 1 ? 's' : ''})`, 'warn');
    })],
    ['off', (ctx) => { if (!D.maint.on) fail('Pas en maintenance'); D.maint = { on: false, msg: '' }; g.broadcast('Fin de la maintenance : le serveur est rouvert', 'sys'); }],
    ['', (ctx) => { ctx.out(D.maint.on ? `En maintenance${D.maint.msg ? ' : ' + D.maint.msg : ''}` : 'Pas en maintenance (/maintenance on [message])'); }, { perm: null }],
  ] });

  // ---------- L'historique d'un joueur ----------
  sys.add({ name: 'history', aliases: ['historique', 'casier'], level: 'mod', desc: 'Les sanctions et changements de rank d\'un joueur', syntax: [['<joueur:pseudo> [n:int]', (ctx, a) => {
    const k = lower(a.joueur), n = Math.max(1, Math.min(100, a.n ?? 20));
    const l = [
      ...D.sanctions.filter((s) => lower(s.who) === k).map((s) => ({ t: s.t, text: `${s.type}${s.dur ? ' ' + fmtDuration(s.dur) : ''} par ${s.by}${s.reason ? ' : ' + s.reason : ''}` })),
      ...sys.perms.history.filter((h) => lower(h.who) === k).map((h) => ({ t: h.t, text: `${h.what} (par ${h.by})` })),
      ...D.reports.filter((r) => lower(r.who) === k).map((r) => ({ t: r.t, text: `signalé par ${r.by} : ${r.reason}${r.open ? '' : ' (traité)'}` })),
    ].sort((x, y) => x.t - y.t);
    if (!l.length) { ctx.out(`Rien dans l'historique de ${a.joueur}`); return 0; }
    ctx.out(`— Historique de ${a.joueur} (${l.length}) —`);
    for (const e of l.slice(-n)) ctx.out(`  ${date(e.t)} ${e.text}`, 'list');
    return l.length;
  }, { perm: null }]] });

  // ---------- Inventaires ----------
  sys.add({ name: 'invsee', aliases: ['inventaire'], level: 'mod', desc: 'Voir l\'inventaire d\'un joueur', syntax: [['<joueur:player>', (ctx, a) => {
    const viewer = ctx.src.name;
    if (!viewer) fail('Il faut un joueur pour voir un inventaire');
    g.invsee(viewer, a.joueur, (lines) => { for (const l of lines) sys.reply(ctx.src, l, 'list'); });
    return 1;
  }, { perm: null }]] });
  sys.add({ name: 'enderchest', aliases: ['ec', 'coffreperso'], desc: 'Ton coffre personnel (le même partout)', syntax: [
    ['', (ctx) => { if (!ctx.src.name) fail('Il faut un joueur'); g.openEnder(ctx.src.name, ctx.src.name); }, { perm: null }],
    ['<joueur:pseudo>', (ctx, a) => {
      if (lower(a.joueur) !== lower(ctx.src.name)) {
        if (!sys.can(ctx.src, 'hexa.enderchest.others', 'mod')) fail('Seul le staff peut ouvrir le coffre personnel d\'un autre');
        sys.auditLog(ctx.src, 'ouvre le coffre personnel de ' + a.joueur);
      }
      g.openEnder(ctx.src.name, a.joueur);
    }, { perm: null }],
  ] });

  // ---------- Journaux ----------
  sys.add({ name: 'audit', level: 'admin', desc: 'Le journal des actions importantes', syntax: [
    ['search <texte:text>', (ctx, a) => {
      const q = lower(a.texte), l = D.audit.filter((e) => lower(e.who + ' ' + e.what).includes(q));
      for (const e of l.slice(-30)) ctx.out(`  ${date(e.t)} ${e.who} : ${e.what}`, 'list');
      ctx.out(`${l.length} résultat${l.length > 1 ? 's' : ''}`);
      return l.length;
    }],
    ['[n:int]', (ctx, a) => {
      const n = Math.max(1, Math.min(100, a.n ?? 20)), l = D.audit.slice(-n);
      if (!l.length) { ctx.out('Journal d\'audit vide'); return 0; }
      ctx.out(`— Audit (${l.length} sur ${D.audit.length}) —`);
      for (const e of l) ctx.out(`  ${date(e.t)} ${e.who} : ${e.what}`, 'list');
      return l.length;
    }, { perm: null }],
  ] });
  const showLogs = (ctx, l, n) => {
    if (!l.length) { ctx.out('Rien dans le journal'); return 0; }
    for (const e of l.slice(-n)) ctx.out(`  ${date(e.t)} ${e.ok ? '✓' : '✗'} ${e.who}${e.d ? ' (' + e.d + ')' : ''} : /${e.cmd}${e.msg ? ' — ' + e.msg : ''}`, e.ok ? 'list' : 'muted');
    return l.length;
  };
  sys.add({ name: 'logs', aliases: ['journal'], level: 'admin', desc: 'Le journal des commandes lancées', syntax: [
    ['player <joueur:pseudo> [n:int]', (ctx, a) => showLogs(ctx, D.logs.filter((e) => lower(e.who) === lower(a.joueur)), a.n ?? 20)],
    ['errors [n:int]', (ctx, a) => showLogs(ctx, D.logs.filter((e) => !e.ok), a.n ?? 20)],
    ['search <texte:text>', (ctx, a) => showLogs(ctx, D.logs.filter((e) => lower(e.cmd).includes(lower(a.texte))), 30)],
    ['clear', (ctx) => sys.confirm(ctx, `Effacer le journal des commandes (${D.logs.length} lignes)`, () => { D.logs = []; ctx.out('Journal effacé'); }), { audit: true }],
    ['[n:int]', (ctx, a) => showLogs(ctx, D.logs, Math.max(1, Math.min(100, a.n ?? 20))), { perm: null }],
  ] });

  // ---------- Sudo ----------
  sys.add({ name: 'sudo', level: 'admin', desc: 'Lancer une commande (ou écrire, avec c:) à la place d\'un joueur', audit: true, help: [
    'Protégé : jamais l\'hôte, jamais un rank aussi haut que le tien ; la commande n\'a que les droits que vous avez tous les deux.',
    '/sudo Bob spawn — /sudo Bob c:bonjour (écrit dans le chat à sa place)',
  ], syntax: [['<joueur:player> <commande:text>', (ctx, a) => {
    const t = a.joueur;
    guard(ctx, t.name, 'forcer');
    if (/^c:/i.test(a.commande)) {
      const text = a.commande.slice(2).trim();
      if (!text) fail('Rien à écrire');
      if (text.startsWith('/')) fail('c: sert à écrire dans le chat, pas à lancer une commande');
      g.chatAs(t.name, text);
      sys.auditLog(ctx.src, `sudo ${t.name} (chat) : ${text}`);
      return 1;
    }
    const line = a.commande.replace(/^\/+/, '');
    if (/^sudo(\s|$)/i.test(line)) fail('Pas de /sudo dans un /sudo');
    const src = { kind: 'player', name: t.name, entity: t, sudoBy: ctx.src, sink: (x, k) => ctx.out(`[${t.name}] ${x}`, k) };
    const c = sys.context(src);
    c.depth = ctx.depth + 1;
    c.budget = ctx.budget;
    const res = sys.exec(line, c, { noRate: true });
    return res.n;
  }, { perm: null }]] });
}
