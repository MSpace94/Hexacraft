// Les ranks et les permissions : /rank, /perm, /op, /deop, /ops, /pvp.
//
// Réservé aux administrateurs. Un administrateur (hors hôte) ne crée, ne modifie et ne donne que des
// ranks moins prioritaires que le sien : personne ne peut se hisser au-dessus de lui-même.
import { fail, fmtDuration, colorHex, COLORS } from '../core.js?v=1.2.0-mx5oyu98';

const lower = (s) => String(s || '').toLowerCase();
const date = (t) => new Date(t).toLocaleString('fr-FR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
const unq = (t) => { const s = String(t); return /^(".*"|'.*')$/.test(s) ? s.slice(1, -1) : /^(none|aucun|vide)$/i.test(s) ? '' : s; };
const left = (until) => (until ? ' (encore ' + fmtDuration((until - Date.now()) / 1000) + ')' : '');

export function install(sys) {
  const g = sys.g, P = sys.perms;
  const by = (ctx) => ctx.src.name || ctx.src.kind;
  const power = (ctx) => (sys.owner(ctx.src) ? Infinity : P.top(ctx.src.name)?.priority ?? 0);
  // (un rank qu'on peut toucher : moins prioritaire que le sien)
  const mine = (ctx, id) => {
    const r = P.ranks.get(id);
    if (r && r.priority >= power(ctx)) fail(`Le rank ${r.name} est aussi haut que le tien (ou plus) : seul un rank plus élevé (ou l'hôte) peut le modifier ou le donner`);
    return r;
  };
  const changed = (ctx, who, what) => { P.log(by(ctx), who, what); P.changed(); };
  const rankLine = (r) => `${r.id}${r.name !== r.id ? ' (' + r.name + ')' : ''} — priorité ${r.priority}${r.prefix ? ', préfixe « ' + r.prefix.trim() + ' »' : ''}${r.suffix ? ', suffixe « ' + r.suffix.trim() + ' »' : ''}, ${r.color}${P.defaultRank === r.id ? ' — par défaut' : ''}`;
  const playerOf = (name) => { const e = P.entry(name); return e ? e.ranks.filter((x) => x.until === null || x.until > Date.now()) : []; };
  // (/op : garder la liste des opérateurs du réseau en accord avec le rank admin)
  const syncOp = (name) => g.setOp?.(name, P.ranksOf(name).some((r) => r.id === 'admin'));

  sys.add({ name: 'rank', aliases: ['ranks', 'grade'], level: 'admin', desc: 'Les ranks (grades) : créer, régler, donner', audit: true, help: [
    'Un joueur peut avoir plusieurs ranks : le plus prioritaire donne son préfixe et sa couleur ; les permissions se cumulent (la plus précise l\'emporte, l\'exception -perm gagne à égalité).',
    'Durées : 30m, 2h, 7j, perm. Couleurs : ' + Object.keys(COLORS).join(', ') + ' ou #rrggbb.',
  ], syntax: [
    ['list', (ctx) => {
      const l = [...P.ranks.values()].sort((a, b) => b.priority - a.priority);
      ctx.out(`— Ranks (${l.length}) —`);
      for (const r of l) ctx.out('  ' + rankLine(r), 'list');
      return l.length;
    }, { level: 'all', perm: 'hexa.rank.list' }],
    ['info <rank:rank>', (ctx, a) => {
      const r = P.ranks.get(a.rank), n = [...P.players.values()].filter((p) => p.ranks.some((x) => x.id === r.id && (x.until === null || x.until > Date.now()))).length;
      ctx.out(`— ${r.name} —`);
      ctx.out('  ' + rankLine(r), 'list');
      ctx.out(`  Hérite de : ${r.inherits.join(', ') || 'rien'} · ${n} joueur${n > 1 ? 's' : ''}${r.id === P.defaultRank ? ' (+ tous ceux sans rank)' : ''}`, 'list');
      ctx.out(`  Permissions : ${r.perms.map((x) => x.p + left(x.until)).join(', ') || 'aucune'}`, 'list');
      return 1;
    }, { level: 'all', perm: 'hexa.rank.list' }],
    ['create <id:name> [nom:text]', (ctx, a) => {
      const id = lower(a.id);
      if (P.ranks.has(id)) fail(`Le rank ${id} existe déjà`);
      if (P.ranks.size >= 64) fail('64 ranks au plus');
      const prio = Math.min(1, power(ctx) - 1);
      P.ranks.set(id, { id, name: unq(a.nom || a.id).slice(0, 32), color: 'white', prefix: '', suffix: '', priority: Number.isFinite(prio) ? prio : 1, perms: [], inherits: [P.defaultRank].filter((x) => x !== id) });
      changed(ctx, 'rank ' + id, 'créé');
      ctx.out(`Rank ${id} créé (/rank set ${id} prefix|color|priority …, /rank perm ${id} add …)`);
    }],
    ['delete <rank:rank>', (ctx, a) => {
      const r = mine(ctx, a.rank);
      if (r.id === P.defaultRank) fail('C\'est le rank par défaut : choisis-en un autre d\'abord (/rank default)');
      if (r.id === 'admin') fail('Le rank admin sert à /op : on ne le supprime pas');
      return sys.confirm(ctx, `Supprimer le rank ${r.name} (et le retirer à tous ses joueurs)`, () => {
        P.ranks.delete(r.id);
        for (const x of P.ranks.values()) x.inherits = x.inherits.filter((i) => i !== r.id);
        for (const p of P.players.values()) p.ranks = p.ranks.filter((x) => x.id !== r.id);
        changed(ctx, 'rank ' + r.id, 'supprimé');
        ctx.out(`Rank ${r.name} supprimé`);
      });
    }],
    ['set <rank:rank> name|prefix|suffix <valeur:text>', (ctx, a) => {
      const r = mine(ctx, a.rank), k = a._2, v = unq(a.valeur).slice(0, 32);
      if (k === 'name' && !v) fail('Il faut un nom');
      r[k] = v;
      changed(ctx, 'rank ' + r.id, `${k} = « ${v} »`);
      ctx.out(`${r.id} : ${k === 'name' ? 'nom' : k === 'prefix' ? 'préfixe' : 'suffixe'} « ${v} »`);
    }],
    ['set <rank:rank> color <couleur:color>', (ctx, a) => { const r = mine(ctx, a.rank); r.color = a.couleur; changed(ctx, 'rank ' + r.id, 'couleur ' + a.couleur); ctx.out(`${r.id} : couleur ${a.couleur} (${colorHex(a.couleur) || 'aucune'})`); }],
    ['set <rank:rank> priority <priorité:int>', (ctx, a) => {
      const r = mine(ctx, a.rank);
      if (a['priorité'] >= power(ctx)) fail(`Priorité trop haute : moins que la tienne (${power(ctx)})`);
      if (a['priorité'] < -1000 || a['priorité'] > 100000) fail('Priorité : de -1000 à 100000');
      r.priority = a['priorité'];
      changed(ctx, 'rank ' + r.id, 'priorité ' + r.priority);
      ctx.out(`${r.id} : priorité ${r.priority}`);
    }],
    ['default <rank:rank>', (ctx, a) => { mine(ctx, a.rank); P.defaultRank = a.rank; changed(ctx, 'rank ' + a.rank, 'rank par défaut'); ctx.out(`Rank par défaut : ${a.rank} (tous les joueurs sans rank)`); }],
    ['perm <rank:rank> add <permission:perm> [durée:duration]', (ctx, a) => {
      const r = mine(ctx, a.rank);
      if (!sys.owner(ctx.src) && !a.permission.startsWith('-') && !sys.can(ctx.src, a.permission, 'admin')) fail(`Tu ne peux pas donner une permission que tu n'as pas (${a.permission})`);
      P.setPerm(r.perms, a.permission, a['durée']);
      changed(ctx, 'rank ' + r.id, `permission ${a.permission}${Number.isFinite(a['durée']) ? ' pour ' + fmtDuration(a['durée']) : ''}`);
      ctx.out(`${r.id} : ${a.permission.startsWith('-') ? 'exception' : 'permission'} ${a.permission}${Number.isFinite(a['durée']) ? ' pour ' + fmtDuration(a['durée']) : ''}`);
    }],
    ['perm <rank:rank> remove <permission:perm>', (ctx, a) => {
      const r = mine(ctx, a.rank), i = r.perms.findIndex((x) => x.p === a.permission);
      if (i < 0) fail(`${r.id} n'a pas ${a.permission}`);
      r.perms.splice(i, 1);
      changed(ctx, 'rank ' + r.id, 'permission retirée : ' + a.permission);
      ctx.out(`${r.id} : ${a.permission} retirée`);
    }],
    ['perm <rank:rank> list', (ctx, a) => { const r = P.ranks.get(a.rank); ctx.out(`${r.id} : ${r.perms.map((x) => x.p + left(x.until)).join(', ') || 'aucune permission'}`); return r.perms.length; }],
    ['inherit <rank:rank> add|remove <parent:rank>', (ctx, a) => {
      const r = mine(ctx, a.rank), p = a.parent;
      if (a._2 === 'add') {
        if (p === r.id) fail('Un rank n\'hérite pas de lui-même');
        if (r.inherits.includes(p)) fail('Déjà hérité');
        if (P.chain(p).some((x) => x.id === r.id)) fail(`${p} hérite déjà de ${r.id} : ça ferait une boucle`);
        r.inherits.push(p);
      } else {
        if (!r.inherits.includes(p)) fail(`${r.id} n'hérite pas de ${p}`);
        r.inherits = r.inherits.filter((x) => x !== p);
      }
      changed(ctx, 'rank ' + r.id, `${a._2 === 'add' ? 'hérite de' : 'n\'hérite plus de'} ${p}`);
      ctx.out(`${r.id} ${a._2 === 'add' ? 'hérite maintenant de' : 'n\'hérite plus de'} ${p}`);
    }, { perm: 'hexa.rank.inherit' }],
    ['give <joueur:pseudo> <rank:rank> [durée:duration]', (ctx, a) => {
      mine(ctx, a.rank);
      if (g.isOwnerName(a.joueur)) fail('L\'hôte a déjà tous les droits');
      P.give(a.joueur, a.rank, a['durée'], by(ctx));
      syncOp(a.joueur);
      const r = P.ranks.get(a.rank), t = Number.isFinite(a['durée']) ? ' pour ' + fmtDuration(a['durée']) : '';
      ctx.out(`${a.joueur} a le rank ${r.name}${t}`);
      if (g.isOnline(a.joueur)) g.tell(a.joueur, `Tu as maintenant le rank ${r.name}${t}`, 'sys');
      g.playersChanged?.();
    }],
    ['take <joueur:pseudo> <rank:rank>', (ctx, a) => {
      mine(ctx, a.rank);
      const top = P.top(a.joueur);
      if (!sys.owner(ctx.src) && top && top.priority >= power(ctx)) fail(`${a.joueur} a un rank aussi haut que le tien`);
      if (!P.take(a.joueur, a.rank, by(ctx))) fail(`${a.joueur} n'a pas le rank ${a.rank}${a.rank === P.defaultRank ? ' (c\'est le rank par défaut : tout le monde l\'a)' : ''}`);
      syncOp(a.joueur);
      ctx.out(`${a.joueur} n'a plus le rank ${a.rank}`);
      if (g.isOnline(a.joueur)) g.tell(a.joueur, `Tu n'as plus le rank ${P.ranks.get(a.rank)?.name || a.rank}`, 'sys');
      g.playersChanged?.();
    }],
    ['player <joueur:pseudo>', (ctx, a) => {
      const l = playerOf(a.joueur), e = P.entry(a.joueur);
      ctx.out(`— ${a.joueur}${g.isOwnerName(a.joueur) ? ' (hôte : tous les droits)' : ''} —`);
      ctx.out(`  Ranks : ${l.map((x) => (P.ranks.get(x.id)?.name || x.id) + left(x.until) + (x.by ? ' par ' + x.by : '')).join(', ') || 'aucun'} (+ ${P.defaultRank} par défaut)`, 'list');
      ctx.out(`  Permissions à lui : ${e?.perms.map((x) => x.p + left(x.until)).join(', ') || 'aucune'}`, 'list');
      ctx.out(`  Affiché : ${P.display(a.joueur).pre}${a.joueur}${P.display(a.joueur).suf}`, 'list');
      return 1;
    }, { level: 'mod' }],
    ['check <joueur:pseudo> <permission:perm>', (ctx, a) => {
      if (g.isOwnerName(a.joueur)) { ctx.out(`${a.joueur} est l'hôte : oui (tous les droits)`); return 1; }
      const d = P.decide(a.joueur, a.permission), cmd = sys.reg.list().find((c) => c.perm === a.permission || c.variants.some((v) => v.perm === a.permission));
      const level = cmd ? (cmd.perm === a.permission ? cmd.level : cmd.variants.find((v) => v.perm === a.permission).level || cmd.level) : 'admin';
      const ok = P.allowed(a.joueur, a.permission, level);
      ctx.out(`${a.joueur} → ${a.permission} : ${ok ? 'OUI' : 'NON'} (${d.ok !== null ? 'motif ' + d.why : 'aucun motif : niveau « ' + level + ' » de la commande'})`);
      return ok ? 1 : 0;
    }, { level: 'mod' }],
    ['history [joueur:pseudo]', (ctx, a) => {
      const l = a.joueur ? P.history.filter((h) => lower(h.who) === lower(a.joueur)) : P.history;
      if (!l.length) { ctx.out('Aucun changement noté'); return 0; }
      for (const h of l.slice(-25)) ctx.out(`  ${date(h.t)} ${h.by} → ${h.who} : ${h.what}`, 'list');
      return l.length;
    }],
  ] });

  // ---------- Les permissions d'un joueur ----------
  sys.add({ name: 'perm', aliases: ['permission', 'perms'], level: 'admin', desc: 'Les permissions propres à un joueur (en plus de ses ranks)', audit: true, syntax: [
    ['<joueur:pseudo> add <permission:perm> [durée:duration]', (ctx, a) => {
      if (g.isOwnerName(a.joueur)) fail('L\'hôte a déjà tous les droits');
      if (!sys.owner(ctx.src) && !a.permission.startsWith('-') && !sys.can(ctx.src, a.permission, 'admin')) fail(`Tu ne peux pas donner une permission que tu n'as pas (${a.permission})`);
      if (!sys.owner(ctx.src) && (P.top(a.joueur)?.priority ?? 0) >= power(ctx)) fail(`${a.joueur} a un rank aussi haut que le tien`);
      P.setPerm(P.entry(a.joueur, true).perms, a.permission, a['durée']);
      changed(ctx, a.joueur, `permission ${a.permission}${Number.isFinite(a['durée']) ? ' pour ' + fmtDuration(a['durée']) : ''}`);
      ctx.out(`${a.joueur} : ${a.permission}${Number.isFinite(a['durée']) ? ' pour ' + fmtDuration(a['durée']) : ''}`);
    }],
    ['<joueur:pseudo> remove <permission:perm>', (ctx, a) => {
      const e = P.entry(a.joueur), i = e ? e.perms.findIndex((x) => x.p === a.permission) : -1;
      if (i < 0) fail(`${a.joueur} n'a pas ${a.permission} à lui (elle vient peut-être d'un rank : /rank check)`);
      e.perms.splice(i, 1);
      changed(ctx, a.joueur, 'permission retirée : ' + a.permission);
      ctx.out(`${a.joueur} : ${a.permission} retirée`);
    }],
    ['<joueur:pseudo> clear', (ctx, a) => { const e = P.entry(a.joueur); if (!e?.perms.length) fail('Aucune permission à lui'); const n = e.perms.length; e.perms = []; changed(ctx, a.joueur, 'permissions retirées'); ctx.out(`${n} permission${n > 1 ? 's' : ''} retirée${n > 1 ? 's' : ''}`); }],
    ['<joueur:pseudo> list', (ctx, a) => {
      const e = P.entry(a.joueur), mine_ = e?.perms || [];
      ctx.out(`${a.joueur} : ${mine_.map((x) => x.p + left(x.until)).join(', ') || 'aucune permission à lui'}`);
      ctx.out(`  Commandes permises : ${sys.reg.list().filter((c) => sys.cmdAllowed({ kind: 'player', name: a.joueur }, c)).map((c) => '/' + c.name).join(' ')}`, 'list');
      return mine_.length;
    }, { level: 'mod' }],
  ] });

  // ---------- Opérateurs (comme avant : le rank admin) ----------
  sys.add({ name: 'op', level: 'admin', desc: 'Rendre un joueur opérateur (le rank admin)', audit: true, syntax: [['<joueur:pseudo>', (ctx, a) => {
    if (g.isOwnerName(a.joueur)) fail('L\'hôte a déjà tous les droits');
    if (P.ranksOf(a.joueur).some((r) => r.id === 'admin')) fail(`${a.joueur} est déjà opérateur`);
    if (!sys.owner(ctx.src)) fail('Seul l\'hôte peut nommer un opérateur (le rank admin a tous les droits)');
    P.give(a.joueur, 'admin', Infinity, by(ctx));
    syncOp(a.joueur);
    g.broadcast(`${a.joueur} est maintenant opérateur`, 'sys');
    g.playersChanged?.();
  }, { perm: null }]] });
  sys.add({ name: 'deop', level: 'admin', desc: 'Retirer les droits d\'opérateur', audit: true, syntax: [['<joueur:pseudo>', (ctx, a) => {
    if (!sys.owner(ctx.src) && lower(a.joueur) !== lower(ctx.src.name)) fail('Seul l\'hôte peut retirer un opérateur');
    if (!P.take(a.joueur, 'admin', by(ctx))) fail(`${a.joueur} n'est pas opérateur`);
    syncOp(a.joueur);
    g.broadcast(`${a.joueur} n'est plus opérateur`, 'sys');
    g.playersChanged?.();
  }, { perm: null }]] });
  sys.add({ name: 'ops', desc: 'Les opérateurs de ce monde', syntax: [['', (ctx) => {
    const l = [...P.players.values()].filter((p) => p.ranks.some((x) => x.id === 'admin' && (x.until === null || x.until > Date.now()))).map((p) => p.name);
    ctx.out(l.length ? `Opérateurs : ${l.join(', ')}` : 'Aucun opérateur (/op <pseudo>)');
    return l.length;
  }, { perm: null }]] });
  sys.add({ name: 'pvp', level: 'mod', desc: 'Les joueurs peuvent se frapper (en survie) ou non', syntax: [
    ['on|off', (ctx, a) => { g.setPvp(a._0 === 'on'); g.broadcast(a._0 === 'on' ? 'PvP activé : les joueurs en survie peuvent se frapper' : 'PvP désactivé', 'sys'); }, { perm: 'hexa.pvp.set', audit: true }],
    ['', (ctx) => { ctx.out(`PvP : ${g.pvp() ? 'activé' : 'désactivé'} (/pvp on ou /pvp off)`); }, { perm: null, level: 'all' }],
  ] });
}
