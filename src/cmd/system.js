// Le système de commandes : il réunit le registre, la lecture des lignes, les permissions et les
// ranks, les sélecteurs, les données (étiquettes, équipes, variables…), les journaux, et lance les
// commandes avec leur contexte d'exécution.
//
// En ligne, c'est l'hôte qui lance les commandes (il est le serveur) : un invité lui envoie sa ligne
// (voir net.handleChat), et reçoit les réponses. Quelques commandes ne touchent que celui qui les tape
// (where: 'local') : elles se lancent chez lui, avec les permissions que l'hôte lui a envoyées.
//
// g : ce que le jeu fournit (voir main.js, cmdGame) ; tout le reste est ici ou dans builtin/.
import { Reader, Registry, TYPES, CmdError, fail, match, usageOf, tokens, MAX_DEPTH, MAX_BUDGET, fmtDuration } from './core.js?v=1.2.0-mx5oyu98';
import { Perms } from './perms.js?v=1.2.0-mx5oyu98';
import { Selectors } from './select.js?v=1.2.0-mx5oyu98';

export const CMD_VERSION = '2.0';
const RATE_N = 20, RATE_T = 5000; // (au plus 20 commandes en 5 secondes, sauf l'hôte et le staff)
const lower = (s) => String(s || '').toLowerCase();

// Les données du système (gardées avec le monde)
export class CmdData {
  constructor() { this.clear(); }
  clear() {
    this.tags = new Map(); this.teams = new Map(); this.vars = new Map(); this.aliases = new Map(); this.customs = new Map();
    this.cooldowns = new Map(); this.used = new Map(); this.timers = new Map(); this.schedules = []; this.nextId = 1;
    this.kits = new Map(); this.kitUsed = new Map(); this.rules = []; this.bans = new Map(); this.mutes = new Map();
    this.whitelist = { on: false, names: new Set() }; this.sanctions = []; this.reports = []; this.audit = []; this.logs = [];
    this.config = {}; this.ann = { on: false, every: 600, list: [], i: 0, t: 0 }; this.vote = null; this.events = new Map();
    this.playtime = new Map(); this.seen = new Map(); this.spawn = null; this.back = new Map(); this.ender = new Map();
    this.maint = { on: false, msg: '' }; this.msgoff = new Set(); this.chat = { on: true, slow: 0, filter: [] };
  }
  serialize() {
    const M = (m, f = (v) => v) => [...m].map(([k, v]) => [k, f(v)]);
    return {
      tags: M(this.tags, (s) => [...s]), teams: M(this.teams, (t) => ({ ...t, members: [...t.members] })), vars: M(this.vars), aliases: M(this.aliases),
      customs: M(this.customs), cooldowns: M(this.cooldowns), used: M(this.used), timers: M(this.timers), schedules: this.schedules, nextId: this.nextId,
      kits: M(this.kits), kitUsed: M(this.kitUsed), rules: this.rules, bans: M(this.bans), mutes: M(this.mutes),
      whitelist: { on: this.whitelist.on, names: [...this.whitelist.names] }, sanctions: this.sanctions.slice(-500), reports: this.reports.slice(-200),
      audit: this.audit.slice(-500), logs: this.logs.slice(-300), config: this.config, ann: this.ann, vote: this.vote && { ...this.vote, votes: [...this.vote.votes] },
      events: M(this.events), playtime: M(this.playtime), seen: M(this.seen), spawn: this.spawn, back: M(this.back), ender: M(this.ender),
      maint: this.maint, msgoff: [...this.msgoff], chat: this.chat,
    };
  }
  load(d) {
    this.clear();
    if (!d || typeof d !== 'object') return;
    const pairs = (a) => (Array.isArray(a) ? a.filter((e) => Array.isArray(e) && typeof e[0] === 'string') : []);
    const obj = (v) => v && typeof v === 'object' && !Array.isArray(v);
    for (const [k, v] of pairs(d.tags)) if (Array.isArray(v)) this.tags.set(k, new Set(v.filter((x) => typeof x === 'string')));
    for (const [k, v] of pairs(d.teams)) if (obj(v)) this.teams.set(k, { ...v, members: new Set(Array.isArray(v.members) ? v.members : []) });
    for (const [k, v] of pairs(d.vars)) if (typeof v === 'number' || typeof v === 'string') this.vars.set(k, v);
    for (const [k, v] of pairs(d.aliases)) if (obj(v) && typeof v.cmd === 'string') this.aliases.set(k, v);
    for (const [k, v] of pairs(d.customs)) if (obj(v) && Array.isArray(v.lines)) this.customs.set(k, v);
    for (const [k, v] of pairs(d.cooldowns)) if (Number.isFinite(v)) this.cooldowns.set(k, v);
    for (const [k, v] of pairs(d.used)) if (Number.isFinite(v)) this.used.set(k, v);
    for (const [k, v] of pairs(d.timers)) if (obj(v)) this.timers.set(k, v);
    if (Array.isArray(d.schedules)) this.schedules = d.schedules.filter((s) => obj(s) && typeof s.cmd === 'string' && Number.isFinite(s.at)).slice(0, 500);
    this.nextId = Number.isInteger(d.nextId) ? d.nextId : 1;
    for (const [k, v] of pairs(d.kits)) if (obj(v) && Array.isArray(v.items)) this.kits.set(k, v);
    for (const [k, v] of pairs(d.kitUsed)) if (Number.isFinite(v)) this.kitUsed.set(k, v);
    if (Array.isArray(d.rules)) this.rules = d.rules.filter((x) => typeof x === 'string').slice(0, 50);
    for (const [k, v] of pairs(d.bans)) if (obj(v)) this.bans.set(k, v);
    for (const [k, v] of pairs(d.mutes)) if (obj(v)) this.mutes.set(k, v);
    if (obj(d.whitelist)) this.whitelist = { on: !!d.whitelist.on, names: new Set(Array.isArray(d.whitelist.names) ? d.whitelist.names : []) };
    for (const f of ['sanctions', 'reports', 'audit', 'logs']) if (Array.isArray(d[f])) this[f] = d[f].filter(obj);
    if (obj(d.config)) this.config = d.config;
    if (obj(d.ann)) this.ann = { on: !!d.ann.on, every: Number(d.ann.every) || 600, list: Array.isArray(d.ann.list) ? d.ann.list : [], i: 0, t: 0 };
    if (obj(d.vote) && Array.isArray(d.vote.opts)) this.vote = { ...d.vote, votes: new Map(pairs(d.vote.votes)) };
    for (const [k, v] of pairs(d.events)) if (obj(v)) this.events.set(k, v);
    for (const [k, v] of pairs(d.playtime)) if (Number.isFinite(v)) this.playtime.set(k, v);
    for (const [k, v] of pairs(d.seen)) if (obj(v)) this.seen.set(k, v);
    if (obj(d.spawn)) this.spawn = d.spawn;
    for (const [k, v] of pairs(d.back)) if (obj(v)) this.back.set(k, v);
    for (const [k, v] of pairs(d.ender)) if (v && typeof v === 'object') this.ender.set(k, v);
    if (obj(d.maint)) this.maint = { on: !!d.maint.on, msg: String(d.maint.msg || '') };
    if (Array.isArray(d.msgoff)) this.msgoff = new Set(d.msgoff.filter((x) => typeof x === 'string'));
    if (obj(d.chat)) this.chat = { on: d.chat.on !== false, slow: Number(d.chat.slow) || 0, filter: Array.isArray(d.chat.filter) ? d.chat.filter.filter((x) => typeof x === 'string') : [] };
  }
}

// Les réglages de /config : leur type, leur défaut, leur explication
export const CONFIG = {
  'chat.slowmode': { t: 'duration0', d: 0, desc: 'secondes entre deux messages d\'un joueur (0 : libre)' },
  'chat.enabled': { t: 'bool', d: true, desc: 'le chat public est ouvert' },
  'chat.mentions': { t: 'bool', d: true, desc: 'un pseudo écrit dans le chat est mis en avant chez ce joueur' },
  'commands.ratelimit': { t: 'int', d: RATE_N, min: 5, max: 200, desc: 'commandes au plus en 5 secondes (sauf staff)' },
  'commands.blocks': { t: 'bool', d: true, desc: 'les blocs de commande peuvent lancer les nouvelles commandes' },
  'afk.timeout': { t: 'int', d: 5, min: 0, max: 120, desc: 'minutes sans bouger avant d\'être AFK (0 : jamais)' },
  'join.message': { t: 'string', d: '', desc: 'message envoyé à chaque joueur qui arrive ({joueur} : son pseudo)' },
  'server.name': { t: 'string', d: '', desc: 'le nom du serveur dans /serverinfo' },
  'kit.first': { t: 'string', d: '', desc: 'kit donné au premier passage d\'un joueur (vide : aucun)' },
  'report.cooldown': { t: 'int', d: 60, min: 0, max: 3600, desc: 'secondes entre deux signalements d\'un joueur' },
};

export class CommandSystem {
  constructor(g) {
    this.g = g;
    this.reg = new Registry(TYPES);
    this.perms = new Perms();
    this.data = new CmdData();
    this.sel = new Selectors(this);
    this.started = Date.now();
    this.pending = new Map();   // confirmations en attente : pseudo -> { run, desc, until }
    this.rate = new Map();      // pseudo -> [instants]
    this.lastMsg = new Map();   // pseudo -> instant (chat lent)
    this.lastPm = new Map();    // pseudo -> dernier correspondant (/r)
    this.debug = new Set();     // pseudos qui suivent la lecture de leurs commandes (/debug on)
    this.stats = { run: 0, err: 0, denied: 0 };
    this.remotePerms = null;    // (invité) les permissions envoyées par l'hôte
    this.clock = 0;
    g.tagsOf = (h) => this.data.tags.get(h) || EMPTY;
    g.teamOf = (h) => { for (const [n, t] of this.data.teams) if (t.members.has(h)) return n; return null; };
    this.perms.onChange = () => this.permsChanged();
  }
  add(def) { return this.reg.add(def); }
  cfg(k) { const c = CONFIG[k]; return k in this.data.config ? this.data.config[k] : c?.d; }

  // ---------- Sauvegarde ----------
  serialize() { return { v: 1, perms: this.perms.serialize(), data: this.data.serialize() }; }
  load(d, legacyOps = []) {
    this.perms.load(d?.perms);
    this.data.load(d?.data);
    // (les opérateurs d'avant : le rank admin)
    for (const n of legacyOps) if (!this.perms.ranksOf(n).some((r) => r.id === 'admin')) this.perms.give(n, 'admin', Infinity, '(/op)');
    this.pending.clear();
    this.permsChanged();
  }

  // ---------- Qui lance, et ses droits ----------
  // src : { kind: 'player' | 'block' | 'script', name, owner, client, local }
  owner(src) { return src.kind !== 'player' && src.kind !== 'script' ? src.kind === 'server' : !!src.owner || this.g.isOwnerName(src.name); }
  can(src, perm, level = 'admin') {
    if (!perm) return true;
    if (src.kind === 'block') return !this.blockDenied(perm);
    if (src.kind === 'server' || this.owner(src)) return true;
    // (invité : ce que l'hôte nous a dit)
    if (src.local && this.remotePerms) return this.remotePerms.has(perm) || (this.remotePerms.has('*') && !this.remotePerms.has('-' + perm));
    if (src.sudoBy && !this.can(src.sudoBy, perm, level)) return false; // (sudo : jamais plus que celui qui le lance)
    return this.perms.allowed(src.name, perm, level);
  }
  // (les blocs de commande : pas les commandes d'administration ni de modération)
  blockDenied(perm) { return /^hexa\.(rank|perm|ban|unban|kick|mute|unmute|whitelist|sudo|op|deop|reset|reload|config|maintenance|audit|logs|invsee|enderchest|history|debug)\b/.test(perm); }
  isStaff(name) { return this.g.isOwnerName(name) || this.perms.allowed(name, 'hexa.level.mod', 'mod'); }
  cmdAllowed(src, cmd) {
    if (!this.can(src, cmd.perm, cmd.level)) return false;
    return cmd.variants.some((v) => !v.perm || this.can(src, v.perm, v.level || cmd.level));
  }
  // (hôte) la liste des permissions d'un invité, pour qu'il voie ses commandes et lance celles d'ici
  permsFor(name) {
    const out = [];
    for (const c of this.reg.list()) {
      if (this.perms.allowed(name, c.perm, c.level)) out.push(c.perm);
      for (const v of c.variants) if (v.perm && this.perms.allowed(name, v.perm, v.level || c.level)) out.push(v.perm);
    }
    for (const k of this.data.kits.keys()) if (this.perms.allowed(name, 'hexa.kit.' + k, 'all')) out.push('hexa.kit.' + k);
    for (const [k, c] of this.data.customs) if (this.perms.allowed(name, c.perm || 'hexa.custom.' + k, c.level || 'all')) out.push(c.perm || 'hexa.custom.' + k);
    return out;
  }
  permsChanged() { this.g.permsChanged?.(); }

  // ---------- Contexte ----------
  // Le contexte de départ : la position et le regard de celui qui lance
  context(src) {
    const e = src.entity || (src.kind === 'player' ? this.g.entities().find((x) => x.player && x.name.toLowerCase() === lower(src.name)) : null);
    const p = e?.pos || src.pos || { x: 0, y: 0, z: 0 };
    return {
      sys: this, src, as: src.kind === 'block' ? null : e || null,
      pos: { x: p.x, y: p.y, z: p.z }, rot: { yaw: e?.yaw ?? src.yaw ?? 0, pitch: e?.pitch ?? src.pitch ?? 0 }, realm: e?.realm ?? src.realm ?? this.g.here(), anchor: 'feet',
      depth: 0, budget: { n: 0 }, outs: [], out: (t, k = 'sys') => this.reply(src, t, k),
    };
  }
  sub(ctx, o) { return { ...ctx, ...o, pos: { ...(o.pos || ctx.pos) }, rot: { ...(o.rot || ctx.rot) } }; }
  reply(src, t, kind = 'sys') {
    if (src.silent) return;
    if (src.sink) { src.sink(t, kind); return; }
    if (src.kind === 'player') this.g.tell(src.name, t, kind);
    else if (src.kind === 'script' && src.name && this.g.isOnline(src.name) && kind === 'err') this.g.tell(src.name, `[${src.label || 'script'}] ${t}`, kind);
  }

  // ---------- Positions ----------
  parsePos(r, ctx) {
    const a = [r.need('x'), r.need('y'), r.need('z')], locals = a.filter((c) => c[0] === '^').length;
    if (locals && locals !== 3) fail('On ne mélange pas ^ avec les autres coordonnées');
    const p = ctx.pos, eye = ctx.anchor === 'eyes' ? 1.62 : 0;
    if (locals) {
      const n = a.map((c) => { const x = c.length > 1 ? Number(c.slice(1)) : 0; if (!Number.isFinite(x)) fail(`Coordonnée invalide : ${c}`); return x; });
      const { yaw, pitch } = ctx.rot, cp = Math.cos(pitch);
      const f = [-Math.sin(yaw) * cp, Math.sin(pitch), -Math.cos(yaw) * cp], right = [Math.cos(yaw), 0, -Math.sin(yaw)];
      const up = [right[1] * f[2] - right[2] * f[1], right[2] * f[0] - right[0] * f[2], right[0] * f[1] - right[1] * f[0]];
      const v = [0, 1, 2].map((i) => [p.x, p.y + eye, p.z][i] - right[i] * n[0] + up[i] * n[1] + f[i] * n[2]);
      return { x: v[0], y: v[1], z: v[2] };
    }
    const o = this.g.origin(ctx.realm, p);
    const v = a.map((c, i) => {
      const base = [p.x, p.y, p.z][i];
      if (c[0] === '~') { const n = c.length > 1 ? Number(c.slice(1)) : 0; if (!Number.isFinite(n)) fail(`Coordonnée invalide : ${c}`); return base + n; }
      const n = Number(c.replace(',', '.'));
      if (!Number.isFinite(n)) fail(`Coordonnée invalide : ${c}`);
      return n + (i === 0 ? o.x0 : i === 2 ? o.z0 : 0); // (comme F3 : depuis l'origine de l'astre)
    });
    return { x: v[0], y: v[1], z: v[2] };
  }
  parsePos2(r, ctx) {
    const [x, z] = [r.need('x'), r.need('z')];
    const p = this.parsePos(new Reader(`${x} ~ ${z}`), ctx);
    return { x: p.x, y: null, z: p.z };
  }

  // ---------- Lancer ----------
  // Une ligne tapée (ou d'un bloc, d'un script) : rend { ok, n } (n : le résultat, comme Minecraft)
  run(text, src, o = {}) {
    const ctx = o.ctx || this.context(src);
    return this.exec(String(text || '').replace(/^\/+/, '').trim(), ctx, o);
  }
  exec(line, ctx, o = {}) {
    const { src } = ctx;
    if (!line) return { ok: false, n: 0 };
    if (ctx.depth > MAX_DEPTH) { ctx.out(`Trop de commandes imbriquées (${MAX_DEPTH} au plus)`, 'err'); return { ok: false, n: 0 }; }
    if (++ctx.budget.n > MAX_BUDGET) { if (ctx.budget.n === MAX_BUDGET + 1) ctx.out(`Trop de commandes lancées d'un coup (${MAX_BUDGET} au plus) : arrêté`, 'err'); return { ok: false, n: 0 }; }
    const r = new Reader(line), word = lower(r.word(true));
    const cmd = this.reg.get(word);
    // (un alias, une commande perso)
    if (!cmd) {
      const al = this.data.aliases.get(word);
      if (al) return this.runScript([al.cmd], ctx, r.rest(), { label: 'alias /' + word });
      const cu = this.data.customs.get(word);
      if (cu) {
        if (!this.can(src, cu.perm || 'hexa.custom.' + word, cu.level || 'all')) return this.denied(ctx, '/' + word);
        if (!this.cooldownOk(ctx, word)) return { ok: false, n: 0 };
        return this.runScript(cu.lines, ctx, r.rest(), { label: '/' + word });
      }
      // (invité : les alias et les commandes perso sont chez l'hôte)
      if (src.local && this.g.sendToHost) { this.g.sendToHost('/' + line); return { ok: true, n: 1, sent: true }; }
      this.stats.err++;
      ctx.out(`Commande inconnue : /${word} (tape /help)`, 'err');
      this.logRun(ctx, line, false, 'inconnue');
      return { ok: false, n: 0 };
    }
    // (invité : les commandes de l'hôte partent chez lui)
    if (src.local && cmd.where !== 'local' && this.g.sendToHost) { this.g.sendToHost('/' + line); return { ok: true, n: 1, sent: true }; }
    if (!this.can(src, cmd.perm, cmd.level)) return this.denied(ctx, '/' + cmd.name, cmd.perm);
    if (src.kind === 'player' && !src.local && !this.owner(src) && !o.noRate && !this.rateOk(src)) { ctx.out('Trop de commandes à la suite : attends un peu', 'err'); return { ok: false, n: 0 }; }
    let m;
    try { m = match(cmd, line, r.i, ctx, this); } catch (e) {
      if (!(e instanceof CmdError)) return this.crash(ctx, line, e);
      this.stats.err++;
      ctx.out(e.message, 'err');
      if (e.usage) ctx.out(`Syntaxe : ${e.usage}  (/help ${cmd.name})`, 'info');
      this.logRun(ctx, line, false, e.message);
      return { ok: false, n: 0 };
    }
    const { v, args } = m;
    if (v.perm && !this.can(src, v.perm, v.level || cmd.level)) return this.denied(ctx, usageOf(cmd, v), v.perm);
    if (this.debug.has(lower(src.name))) ctx.out(`[debug] /${cmd.name} → variante « ${v.spec || '(vide)'} » ; ${Object.entries(args).filter(([k]) => k[0] !== '_').map(([k, x]) => `${k}=${short(x)}`).join(', ') || 'sans argument'}`, 'info');
    if (src.kind === 'player' && !this.owner(src) && !cmd.noCooldown && !this.cooldownOk(ctx, cmd.name)) return { ok: false, n: 0 };
    if (cmd.cheat || v.cheat) this.g.cheated?.(cmd.name);
    let res;
    try {
      res = v.run(ctx, args, this);
    } catch (e) {
      if (!(e instanceof CmdError)) return this.crash(ctx, line, e);
      this.stats.err++;
      ctx.out(e.message, 'err');
      this.logRun(ctx, line, false, e.message);
      return { ok: false, n: 0 };
    }
    this.stats.run++;
    const n = typeof res === 'number' ? res : res === false ? 0 : 1;
    this.logRun(ctx, line, n > 0);
    if ((cmd.audit || v.audit) && ctx.depth === 0) this.auditLog(src, '/' + line);
    return { ok: n > 0, n };
  }
  denied(ctx, what, perm = null) {
    this.stats.denied++;
    ctx.out(`Tu n'as pas la permission d'utiliser ${what}${perm ? ` (il faut ${perm})` : ''}`, 'err');
    this.logRun(ctx, what, false, 'refusée');
    return { ok: false, n: 0 };
  }
  crash(ctx, line, e) {
    console.error(e);
    this.stats.err++;
    ctx.out('Erreur interne pendant la commande (voir /debug stats et la console)', 'err');
    this.logRun(ctx, line, false, 'erreur interne : ' + (e?.message || e));
    return { ok: false, n: 0 };
  }
  rateOk(src) {
    if (this.isStaff(src.name)) return true;
    const t = Date.now(), k = lower(src.name), l = (this.rate.get(k) || []).filter((x) => t - x < RATE_T);
    l.push(t);
    this.rate.set(k, l);
    return l.length <= this.cfg('commands.ratelimit');
  }
  cooldownOk(ctx, name) {
    const cd = this.data.cooldowns.get(name);
    if (!cd || !ctx.src.name || this.can(ctx.src, 'hexa.cooldown.bypass', 'admin')) return true;
    const k = lower(ctx.src.name) + '|' + name, last = this.data.used.get(k) || 0, left = cd - (Date.now() - last) / 1000;
    if (left > 0) { ctx.out(`Attends encore ${fmtDuration(left)} avant de relancer /${name}`, 'err'); return false; }
    this.data.used.set(k, Date.now());
    return true;
  }
  // Une suite de commandes enregistrées (alias, commande perso, événement…) : $1 $2… $* les arguments
  runScript(lines, ctx, argText = '', o = {}) {
    const args = new Reader(argText), list = [];
    while (args.more) list.push(args.word());
    let n = 0, ok = true;
    for (const raw of lines) {
      const line = this.expand(raw, ctx, list, argText.trim());
      const res = this.exec(line.replace(/^\/+/, ''), { ...ctx, depth: ctx.depth + 1 }, { noRate: true });
      n += res.n;
      if (!res.ok) ok = false;
      if (ctx.budget.n > MAX_BUDGET) break;
    }
    return { ok, n: Math.max(n, ok ? 1 : 0) };
  }
  // Les remplacements dans une commande enregistrée
  expand(s, ctx, args = [], all = '') {
    const who = ctx.as?.name || ctx.src.name || '';
    return s
      .replace(/\$\*/g, all)
      .replace(/\$(\d)/g, (_, i) => args[Number(i) - 1] ?? '')
      .replace(/\{(joueur|player)\}/g, who)
      .replace(/\{(x|y|z)\}/g, (_, a) => String(Math.round(ctx.pos[a] * 100) / 100))
      .replace(/\{var:([A-Za-z0-9_.-]+)\}/g, (_, k) => String(this.data.vars.get(k) ?? ''))
      .replace(/\{score:([^:}]+):([^}]+)\}/g, (_, h, o) => String(this.g.scoreboard().entry(h === '@s' ? who : h, o, false)?.v ?? 0));
  }
  logRun(ctx, line, ok, msg = '') {
    const { src } = ctx, e = { t: Date.now(), who: src.name || (src.kind === 'block' ? 'bloc de commande' : src.kind), cmd: line.slice(0, 200), ok, msg: String(msg).slice(0, 160), d: ctx.depth };
    this.data.logs.push(e);
    if (this.data.logs.length > 600) this.data.logs.splice(0, 100);
  }
  auditLog(src, what) {
    this.data.audit.push({ t: Date.now(), who: src.name || src.kind, what: String(what).slice(0, 240) });
    if (this.data.audit.length > 600) this.data.audit.splice(0, 100);
  }
  // Une action à confirmer (/confirm dans les 30 secondes)
  confirm(ctx, desc, run) {
    const k = lower(ctx.src.name || ctx.src.kind);
    this.pending.set(k, { desc, run, until: Date.now() + 30000 });
    ctx.out(`⚠ ${desc} — tape /confirm dans les 30 secondes pour le faire (ou /confirm annuler)`, 'warn');
    return 1;
  }
  sanction(type, who, by, reason, dur) {
    this.data.sanctions.push({ t: Date.now(), type, who, by, reason: reason || '', dur: Number.isFinite(dur) ? dur : null });
    this.auditLog({ name: by }, `${type} ${who}${reason ? ' : ' + reason : ''}${dur ? ' (' + fmtDuration(dur) + ')' : ''}`);
  }

  // ---------- Pseudos connus (bannir, donner un rank à un absent) ----------
  knownNames() {
    const s = new Set([...this.g.entities().filter((e) => e.player).map((e) => e.name), ...[...this.data.seen.keys()].map((k) => this.data.seen.get(k).name || k)]);
    return [...s].slice(0, 200);
  }
  knownName(w) { const k = lower(w); return this.knownNames().find((n) => lower(n) === k) || w; }
  knownPerms() {
    const s = new Set(['*', 'hexa.*', 'hexa.level.mod', 'hexa.level.admin', 'hexa.cooldown.bypass', 'hexa.chat.bypass', 'hexa.maintenance.bypass', 'hexa.report.notify', 'hexa.msgtoggle.bypass']);
    for (const c of this.reg.list()) { s.add(c.perm); for (const v of c.variants) if (v.perm) s.add(v.perm); }
    for (const k of this.data.kits.keys()) s.add('hexa.kit.' + k);
    return [...s].sort();
  }

  // ---------- Autocomplétion et aide en direct ----------
  // Pour la ligne en cours : { list: [{ v, d }], usage: [..], at (début du mot à remplacer), err }
  inspect(text, src) {
    const line = text.replace(/^\//, ''), off = text.length - line.length, toks = tokens(line);
    const ctx = this.context(src), last = toks[toks.length - 1];
    if (toks.length <= 1) {
      const p = lower(last?.t || '');
      const list = [];
      for (const c of this.reg.list()) {
        if (!this.cmdAllowed(src, c)) continue;
        for (const n of [c.name, ...c.aliases]) if (n.startsWith(p)) { list.push({ v: n, d: c.desc }); break; }
      }
      for (const [n, a] of this.data.aliases) if (n.startsWith(p)) list.push({ v: n, d: 'alias : /' + a.cmd });
      for (const [n, c] of this.data.customs) if (n.startsWith(p) && this.can(src, c.perm || 'hexa.custom.' + n, c.level || 'all')) list.push({ v: n, d: c.desc || 'commande perso' });
      for (const [n, d] of this.remoteCustom || []) if (n.startsWith(p)) list.push({ v: n, d }); // (invité : celles de l'hôte)
      return { list: list.slice(0, 60), usage: [], at: off + (last?.a || 0) };
    }
    const cmd = this.reg.get(toks[0].t);
    if (!cmd) {
      const al = this.data.aliases.get(lower(toks[0].t)), cu = this.data.customs.get(lower(toks[0].t));
      return { list: [], usage: al ? ['/' + toks[0].t + ' → /' + al.cmd] : cu ? ['/' + toks[0].t + (cu.args ? ' ' + cu.args : '') + ' — ' + (cu.desc || 'commande perso')] : [], at: off + last.a, err: al || cu ? null : `Commande inconnue : /${toks[0].t}` };
    }
    if (!this.cmdAllowed(src, cmd)) return { list: [], usage: [], at: off + last.a, err: 'Tu n\'as pas accès à cette commande' };
    if (cmd.complete) { const c = cmd.complete(line, toks, ctx, this); if (c) return { ...c, at: off + (c.at ?? last.a) }; }
    return this.completeVariants(cmd, line, toks, ctx, src, off);
  }
  completeVariants(cmd, line, toks, ctx, src, off = 0, base = 1) {
    const last = toks[toks.length - 1], part = last.t, out = new Map(), usage = [];
    let err = null;
    for (const v of cmd.variants) {
      if (v.perm && !this.can(src, v.perm, v.level || cmd.level)) continue;
      // les mots déjà écrits correspondent-ils ?
      const r = new Reader(line, toks[base]?.a ?? line.length);
      let ok = true, k = 0;
      for (; k < v.nodes.length; k++) {
        const n = v.nodes[k];
        r.ws();
        if (r.i >= last.a) break; // (on est sur le mot entamé)
        try {
          if (n.lit) { const w = lower(r.word()); if (!n.alts.includes(w)) { ok = false; break; } } else if (n.greedy) {
            if (n.type.command) { // (une commande dans la commande : on complète celle-là)
              r.ws();
              const res = this.inspect('/' + line.slice(r.i), src);
              return { list: res.list, usage: res.usage, hint: res.hint, at: off + r.i + (res.at - 1), err: res.err };
            }
            r.i = line.length; break;
          } else n.type.parse(r, ctx, this, n.type.opts);
        } catch (e) { if (!(e instanceof CmdError)) throw e; ok = false; err = e.message; break; }
      }
      if (!ok) continue;
      usage.push(usageOf(cmd, v));
      const n = v.nodes[k];
      if (!n) continue;
      // (un argument de plusieurs mots : x y z — on suggère selon le mot où l'on en est)
      if (n.lit) { for (const a of n.alts) if (a.startsWith(lower(part))) out.set(a, n.alts.length > 1 ? '' : ''); continue; }
      if (n.type.command) { for (const c of this.reg.list()) if (c.name.startsWith(lower(part)) && this.cmdAllowed(src, c)) out.set(c.name, c.desc); continue; }
      const inside = (n.tname === 'entities' || n.tname === 'entity' || n.tname === 'players' || n.tname === 'player' || n.tname === 'holders') ? this.sel.suggestInside(part) : null;
      const list = inside || (n.type.suggest ? n.type.suggest(ctx, this, part) : []);
      for (const s of list) if (lower(s).startsWith(lower(part)) || inside) out.set(s, n.type.describe?.(s) || `<${n.arg}>${n.type.label !== n.arg ? " " + n.type.label : ""}`);
      if (!list.length) out.set('', `<${n.arg}> : ${n.type.label}`);
    }
    const list = [...out].filter(([v]) => v !== '' || out.size === 1).map(([v, d]) => ({ v, d })).slice(0, 60);
    return { list: list.filter((x) => x.v), hint: list.find((x) => !x.v)?.d, usage: [...new Set(usage)].slice(0, 8), at: off + last.a, err: usage.length ? null : err || 'Aucune syntaxe ne correspond' };
  }
  // Vérifie une ligne sans la lancer (pour /debug parse et l'aide en direct)
  check(text, src) {
    const line = text.replace(/^\//, ''), r = new Reader(line), word = lower(r.word(true)), cmd = this.reg.get(word);
    if (!cmd) return { ok: !!(this.data.aliases.get(word) || this.data.customs.get(word)), msg: this.data.aliases.has(word) ? 'alias' : this.data.customs.has(word) ? 'commande perso' : `Commande inconnue : /${word}` };
    try {
      const { v, args } = match(cmd, line, r.i, this.context(src), this);
      return { ok: true, cmd, v, args, msg: `/${cmd.name} : variante « ${v.spec || '(vide)'} »${v.perm ? ' (permission ' + v.perm + ')' : ''}` };
    } catch (e) {
      if (!(e instanceof CmdError)) return { ok: false, msg: 'Erreur interne : ' + e.message };
      return { ok: false, msg: e.message + (e.usage ? ' — syntaxe : ' + e.usage : '') };
    }
  }

  // ---------- Chaque image (hôte ou solo) ----------
  tick(dt) {
    this.clock += dt;
    if (this.clock < 0.25) return;
    const step = this.clock;
    this.clock = 0;
    const d = this.data, now = Date.now(), gt = this.g.gameTime();
    // les programmations (/schedule) : en temps de jeu
    for (const s of [...d.schedules]) {
      if (s.at > gt) continue;
      d.schedules.splice(d.schedules.indexOf(s), 1);
      this.runAs(s.by, s.cmd, 'schedule #' + s.id);
      if (s.every) d.schedules.push({ ...s, at: gt + s.every });
    }
    // les minuteurs (/timer)
    for (const [name, t] of d.timers) {
      if (!t.run) continue;
      t.left -= step;
      if (t.show && Math.ceil(t.left + step) !== Math.ceil(t.left) && t.left > 0) this.g.actionbarAll(`${t.label || name} : ${fmtDuration(Math.ceil(t.left))}`);
      if (t.left > 0) continue;
      if (t.cmd) this.runAs(t.by, t.cmd, 'timer ' + name);
      if (t.repeat) t.left += t.dur; else { t.run = false; t.left = 0; }
      if (t.show) this.g.actionbarAll(`${t.label || name} : terminé`);
    }
    // ce qui expire : ranks, permissions, bannissements, sourdines, votes, événements
    if ((this.expT = (this.expT || 0) + step) >= 2) {
      this.expT = 0;
      this.perms.expire();
      for (const [k, b] of d.bans) if (b.until && b.until <= now) d.bans.delete(k);
      for (const [k, b] of d.mutes) if (b.until && b.until <= now) { d.mutes.delete(k); if (this.g.isOnline(b.name || k)) this.g.tell(b.name || k, 'Tu peux de nouveau écrire dans le chat', 'sys'); }
      for (const [k, p] of this.pending) if (p.until < now) this.pending.delete(k);
      if (d.vote && d.vote.until && d.vote.until <= now) this.endVote();
      for (const [n, e] of d.events) if (e.active && e.until && e.until <= now) this.stopEvent(n, null);
    }
    // les annonces
    if (d.ann.on && d.ann.list.length) {
      d.ann.t += step;
      if (d.ann.t >= d.ann.every) { d.ann.t = 0; d.ann.i = (d.ann.i + 1) % d.ann.list.length; this.g.broadcast('📢 ' + d.ann.list[d.ann.i].text, 'announce'); }
    }
    // le temps de jeu et l'AFK
    for (const e of this.g.entities()) {
      if (!e.player) continue;
      const k = lower(e.name);
      d.playtime.set(k, (d.playtime.get(k) || 0) + step);
      const s = d.seen.get(k) || { name: e.name, first: now };
      s.name = e.name; s.last = now;
      d.seen.set(k, s);
      this.afkTick(e, step);
    }
  }
  // Une commande enregistrée par quelqu'un, lancée plus tard (avec ses droits à lui, s'il les a encore)
  runAs(by, cmd, label) {
    const src = { kind: 'script', name: by || '', owner: !by || this.g.isOwnerName(by), label };
    return this.run(cmd, src);
  }
  // ---------- AFK ----------
  afkTick(e, step) {
    const k = lower(e.name), m = (this.moved ||= new Map()), was = m.get(k);
    const p = `${Math.round(e.pos.x)},${Math.round(e.pos.y)},${Math.round(e.pos.z)},${Math.round(e.yaw * 10)}`;
    if (!was || was.p !== p) { m.set(k, { p, t: 0, afk: was?.afk && !was.manual ? false : was?.afk || false, manual: was?.manual }); if (was?.afk && !was.manual) this.setAfk(e.name, false); return; }
    was.t += step;
    const lim = this.cfg('afk.timeout') * 60;
    if (lim > 0 && !was.afk && was.t >= lim) this.setAfk(e.name, true);
  }
  isAfk(name) { return !!this.moved?.get(lower(name))?.afk; }
  setAfk(name, on, manual = false) {
    const m = (this.moved ||= new Map()), k = lower(name), e = m.get(k) || { p: '', t: 0 };
    if (!!e.afk === on) return false;
    e.afk = on; e.manual = on && manual;
    m.set(k, e);
    this.g.broadcast(on ? `${name} est absent (AFK)` : `${name} est de retour`, 'sys');
    this.g.playersChanged?.();
    return true;
  }
  // ---------- Votes et événements (utilisés par leurs commandes et par tick) ----------
  endVote() {
    const v = this.data.vote;
    if (!v) return;
    this.data.vote = null;
    const n = v.opts.map(() => 0);
    for (const i of v.votes.values()) n[i]++;
    const max = Math.max(...n), win = n.map((x, i) => (x === max && max > 0 ? v.opts[i] : null)).filter(Boolean);
    this.g.broadcast(`🗳 Vote terminé : « ${v.q} » — ${v.opts.map((o, i) => `${o} : ${n[i]}`).join(', ')}${win.length ? ' → ' + win.join(' / ') : ' (aucun vote)'}`, 'announce');
  }
  stopEvent(name, ctx) {
    const e = this.data.events.get(name);
    if (!e?.active) return false;
    e.active = false; e.until = null;
    this.g.broadcast(`🎉 Événement terminé : ${e.title || name}`, 'announce');
    for (const c of e.on?.end || []) this.runAs(e.by, c, 'événement ' + name);
    return true;
  }
}
const EMPTY = new Set();
const short = (x) => {
  if (Array.isArray(x)) return `[${x.length}${x[0]?.name ? ' : ' + x.slice(0, 3).map((e) => e.name).join(', ') : ''}]`;
  if (x && typeof x === 'object') return x.name || (Number.isFinite(x.x) ? `${x.x.toFixed(1)} ${x.y?.toFixed?.(1) ?? '~'} ${x.z.toFixed(1)}` : JSON.stringify(x).slice(0, 30));
  return String(x).slice(0, 30);
};
