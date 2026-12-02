// Les joueurs et le monde : /tp, /spawn, /setspawn, /back, /gamemode, /give, /clear, /kill, /effect,
// /time, /weather, /playsound, /particle.
//
// Les cibles peuvent être l'hôte, les invités (le jeu leur envoie l'effet, voir main.js, cmdGame)
// ou les animaux (pour /tp, /kill).
import { fail, oneOf, fmtDuration } from '../core.js?v=1.2.0-mx5oyu98';
import { EFFECT_NAMES } from '../../effects.js?v=1.2.0-mx5oyu98';

export const EFFECTS = ['speed', 'slowness', 'jump_boost', 'regeneration', 'poison', 'wither', 'instant_health', 'instant_damage', 'saturation', 'hunger', 'levitation', 'slow_falling', 'night_vision', 'blindness', 'water_breathing', 'resistance', 'fire_resistance'];
export const EFFECT_FR = {
  vitesse: 'speed', lenteur: 'slowness', saut: 'jump_boost', regeneration: 'regeneration', 'régénération': 'regeneration', poison: 'poison', fletrissement: 'wither', 'flétrissement': 'wither',
  soin: 'instant_health', degats: 'instant_damage', 'dégâts': 'instant_damage', saturation: 'saturation', faim: 'hunger', levitation: 'levitation', 'lévitation': 'levitation', chute_lente: 'slow_falling',
  vision_nocturne: 'night_vision', cecite: 'blindness', 'cécité': 'blindness', respiration: 'water_breathing', resistance: 'resistance', 'résistance': 'resistance', resistance_feu: 'fire_resistance',
};
export const SOUNDS = ['break', 'place', 'eat', 'pickup', 'hurt', 'death', 'splash', 'hit', 'chest', 'craft', 'click', 'chime', 'whistle', 'horn', 'cannon', 'levelup'];
export const PARTICLES = ['dust', 'splash', 'hit', 'poof', 'heart', 'sparkle', 'explosion', 'smoke'];
const MODES = { survival: 'survival', survie: 'survival', s: 'survival', 0: 'survival', creative: 'creative', creatif: 'creative', 'créatif': 'creative', c: 'creative', 1: 'creative', adventure: 'adventure', aventure: 'adventure', 2: 'adventure', spectator: 'spectator', spectateur: 'spectator', 3: 'spectator' };
const MODE_FR = { survival: 'Survie', creative: 'Créatif', adventure: 'Aventure', spectator: 'Spectateur' };
const lower = (s) => String(s || '').toLowerCase();
const who = (l) => (l.length === 1 ? l[0].name : `${l.length} entités`);

export function install(sys) {
  const g = sys.g, D = sys.data, T = sys.reg.types;
  T.gamemode = { label: 'mode', parse: (r) => { const w = lower(r.need('un mode de jeu')), m = MODES[w]; if (!m) fail(`Mode inconnu : ${w} (survival, creative)`); return m; }, suggest: () => ['survival', 'creative', 'survie', 'creatif'] };
  T.effect = {
    label: 'effet',
    parse: (r) => { const w = lower(r.need('un effet')).replace(/^(minecraft|hexacraft):/, ''), e = EFFECT_FR[w] || w; if (!EFFECTS.includes(e)) fail(`Effet inconnu : ${w} (${EFFECTS.join(', ')})`); return e; },
    suggest: () => EFFECTS,
    describe: (id) => EFFECT_NAMES[id] || null,
  };
  T.sound = oneOf(SOUNDS, 'son');
  T.particle = oneOf(PARTICLES, 'particule');

  // (chaque téléportation d'un joueur garde d'où il vient, pour /back)
  const tp = (e, pos, rot, realm) => {
    if (e.player) D.back.set(lower(e.name), { x: e.pos.x, y: e.pos.y, z: e.pos.z, realm: e.realm, t: Date.now() });
    const err = g.teleport(e, pos, rot, realm ?? e.realm);
    if (err) fail(`${e.name} : ${err}`);
  };
  const where = (p) => { const o = g.origin(null, p); return `${(p.x - o.x0).toFixed(1)} / ${p.y === null ? 'sol' : p.y.toFixed(1)} / ${(p.z - o.z0).toFixed(1)}`; };
  const self = (ctx) => { if (!ctx.as) fail('Il faut une entité pour cette commande (execute as …)'); return ctx.as; };
  const spawnPos = () => D.spawn || g.worldSpawn();
  const tpTo = (ctx, list, dest) => {
    for (const e of list) {
      if (e === dest) continue;
      if (dest.realm !== e.realm) fail(`${dest.name} est sur un autre astre (${g.realmName(dest.realm)}) : pas de téléportation d'un astre à l'autre`);
      tp(e, { x: dest.pos.x + (e.player && dest.player ? 0.6 : 0), y: dest.pos.y, z: dest.pos.z }, null, dest.realm);
    }
    ctx.out(`${who(list)} téléporté${list.length > 1 ? 's' : ''} à côté de ${dest.name}`);
    return list.length;
  };
  const tpPos = (ctx, list, pos, rot = null) => {
    for (const e of list) tp(e, pos, rot, ctx.realm);
    ctx.out(`${who(list)} téléporté${list.length > 1 ? 's' : ''} en ${where(pos)}`);
    return list.length;
  };
  const tpSpawn = (ctx, list) => { const s = spawnPos(); for (const e of list) tp(e, s, null, s.realm ?? 0); ctx.out(`${who(list)} au point d'apparition`); return list.length; };
  const facing = (from, at) => { const dx = at.x - from.x, dy = at.y - from.y, dz = at.z - from.z; return { yaw: Math.atan2(-dx, -dz), pitch: Math.atan2(dy, Math.hypot(dx, dz)) }; };
  const S = { perm: 'hexa.tp.self', level: 'all' }, O = { perm: 'hexa.tp.others', level: 'mod' };
  sys.add({
    name: 'tp', aliases: ['teleport', 'tpto'], desc: 'Téléporter (soi, des joueurs, des entités)', help: [
      'Coordonnées : comme F3, depuis l\'origine de l\'astre ; ~ relatif, ^ local (regard). /tp x z : posé au sol.',
      'Par défaut, chacun peut se téléporter lui-même (hexa.tp.self) ; téléporter les autres : modérateurs (hexa.tp.others).',
    ], syntax: [
      ['spawn', (ctx) => tpSpawn(ctx, [self(ctx)]), S],
      ['<destination:entity>', (ctx, a) => tpTo(ctx, [self(ctx)], a.destination), S],
      ['<pos:pos>', (ctx, a) => tpPos(ctx, [self(ctx)], a.pos), S],
      ['<pos:pos2>', (ctx, a) => tpPos(ctx, [self(ctx)], a.pos), S],
      ['<cibles:entities> spawn', (ctx, a) => tpSpawn(ctx, a.cibles), O],
      ['<cibles:entities> <destination:entity>', (ctx, a) => tpTo(ctx, a.cibles, a.destination), O],
      ['<cibles:entities> <pos:pos> facing entity <regard:entity>', (ctx, a) => tpPos(ctx, a.cibles, a.pos, facing(a.pos, a.regard.pos)), O],
      ['<cibles:entities> <pos:pos> facing <regard:pos>', (ctx, a) => tpPos(ctx, a.cibles, a.pos, facing(a.pos, a.regard)), O],
      ['<cibles:entities> <pos:pos> [rot:rot]', (ctx, a) => tpPos(ctx, a.cibles, a.pos, a.rot || null), O],
      ['<cibles:entities> <pos:pos2>', (ctx, a) => tpPos(ctx, a.cibles, a.pos), O],
    ],
  });
  sys.add({ name: 'spawn', desc: 'Retourner au point d\'apparition', syntax: [
    ['', (ctx) => tpSpawn(ctx, [self(ctx)]), { perm: null }],
    ['<joueurs:players>', (ctx, a) => tpSpawn(ctx, a.joueurs), { perm: 'hexa.spawn.others', level: 'mod' }],
  ] });
  sys.add({ name: 'setspawn', aliases: ['setworldspawn'], level: 'admin', desc: 'Le point d\'apparition du serveur (pour /spawn)', audit: true, syntax: [
    ['reset', (ctx) => { D.spawn = null; ctx.out('Point d\'apparition : celui du monde'); }],
    ['[pos:pos]', (ctx, a) => { const p = a.pos || ctx.pos; D.spawn = { x: p.x, y: p.y, z: p.z, realm: ctx.realm }; ctx.out(`Point d'apparition : ${where(p)} (${g.realmName(ctx.realm)})`); }, { perm: null }],
  ] });
  sys.add({ name: 'back', aliases: ['retour'], desc: 'Revenir où tu étais avant ta dernière téléportation (ou ta mort)', syntax: [['', (ctx) => {
    const e = self(ctx), b = D.back.get(lower(e.name));
    if (!b) fail('Nulle part où revenir');
    if (b.realm !== e.realm) fail(`Ta position d'avant est sur un autre astre (${g.realmName(b.realm)})`);
    tp(e, b, null, b.realm);
    ctx.out(`Retour en ${where(b)}`);
  }, { perm: null }]] });

  // ---------- Le mode de jeu ----------
  const setMode = (ctx, list, m) => {
    if (m === 'adventure' || m === 'spectator') fail(`Le mode ${MODE_FR[m]} n'existe pas dans HexaCraft (survival ou creative)`);
    const done = [];
    for (const e of list) {
      if (!e.player) continue;
      if (e.mode === m) { if (list.length === 1) ctx.out(`${e.self ? 'Tu es' : e.name + ' est'} déjà en mode ${MODE_FR[m]}`); continue; }
      const err = g.setMode(e, m);
      if (err) { ctx.out(`${e.name} : ${err}`, 'err'); continue; }
      done.push(e);
      if (!e.self && lower(e.name) !== lower(ctx.src.name)) g.tell(e.name, `Mode de jeu : ${MODE_FR[m]}`, 'sys');
    }
    if (done.length) ctx.out(done.length === 1 && done[0].self ? `Mode de jeu : ${MODE_FR[m]}` : `Mode ${MODE_FR[m]} pour ${done.length === 1 ? done[0].name : done.length + ' joueurs'}`);
    return done.length;
  };
  sys.add({ name: 'gamemode', aliases: ['gm'], level: 'mod', desc: 'Le mode de jeu (survie ou créatif)', cheat: false, syntax: [
    ['', (ctx) => { const e = self(ctx); ctx.out(`Mode de jeu : ${MODE_FR[e.mode] || e.mode} (/gamemode survival | creative [joueurs])`); }, { perm: null, level: 'all' }],
    ['<mode:gamemode>', (ctx, a) => setMode(ctx, [self(ctx)], a.mode), { perm: 'hexa.gamemode.self' }],
    ['<mode:gamemode> <joueurs:players>', (ctx, a) => setMode(ctx, a.joueurs, a.mode), { perm: 'hexa.gamemode.others' }],
  ] });

  // ---------- Les objets ----------
  sys.add({ name: 'give', level: 'mod', desc: 'Donner des objets', cheat: true, syntax: [['<joueurs:players> <objet:item> [nombre:int]', (ctx, a) => {
    const n = a.nombre ?? 1;
    if (n < 1 || n > 6400) fail('De 1 à 6400 objets');
    let ok = 0;
    for (const e of a.joueurs) { const err = g.give(e, a.objet.id, n); if (err) ctx.out(`${e.name} : ${err}`, 'err'); else ok++; }
    if (ok) ctx.out(`${n} × ${g.itemLabel(a.objet.id)} donné${n > 1 ? 's' : ''} à ${ok === 1 ? a.joueurs[0].name : ok + ' joueurs'}`);
    return ok;
  }, { perm: null }]] });
  sys.add({ name: 'clear', level: 'mod', desc: 'Vider l\'inventaire (ou retirer un objet)', syntax: [['[joueurs:players] [objet:item] [max:int]', (ctx, a) => {
    const list = a.joueurs || [self(ctx)];
    if (a.max !== undefined && a.max < 0) fail('max : 0 ou plus (0 : compter sans retirer)');
    let total = 0, async = 0;
    for (const e of list) {
      const n = g.clearInv(e, a.objet?.id ?? null, a.max ?? Infinity);
      if (n === null) async++; else total += n;
    }
    if (async) ctx.out(`Demandé à ${async === 1 ? 'ce joueur' : async + ' joueurs'} (ils le font chez eux)`);
    if (!async || total) ctx.out(a.max === 0 ? `${total} objet${total > 1 ? 's' : ''} trouvé${total > 1 ? 's' : ''}` : `${total} objet${total > 1 ? 's' : ''} retiré${total > 1 ? 's' : ''} (${who(list)})`);
    return total || async;
  }, { perm: null }]] });
  sys.add({ name: 'kill', level: 'mod', desc: 'Tuer des entités (ou toi-même)', syntax: [['[cibles:entities]', (ctx, a) => {
    const list = a.cibles || [self(ctx)];
    let n = 0;
    for (const e of list) { const err = g.kill(e); if (err) ctx.out(`${e.name} : ${err}`, 'err'); else n++; }
    if (n) ctx.out(`${n === 1 ? list[0].name + ' a été tué' : n + ' entités tuées'}`);
    return n;
  }, { perm: null }]] });

  // ---------- Les effets ----------
  sys.add({ name: 'effect', aliases: ['effet'], level: 'mod', desc: 'Les effets (vitesse, saut, régénération, poison…)', cheat: true, syntax: [
    ['give <cibles:entities> <effet:effect> [secondes:int] [niveau:int] [masquer:bool]', (ctx, a) => {
      const secs = a.secondes ?? 30, amp = a.niveau ?? 0;
      if (secs < 0 || secs > 1000000) fail('Durée : de 0 à 1 000 000 secondes');
      if (amp < 0 || amp > 255) fail('Niveau : de 0 à 255');
      let n = 0;
      for (const e of a.cibles) {
        if (!e.player) continue;
        const err = g.effect(e, a.effet, secs, amp, !!a.masquer);
        if (err) ctx.out(`${e.name} : ${err}`, 'err'); else n++;
      }
      if (!n) fail('Les effets ne s\'appliquent qu\'aux joueurs');
      ctx.out(`Effet ${a.effet} ${amp + 1} pendant ${fmtDuration(secs)} pour ${n === 1 ? a.cibles.find((e) => e.player).name : n + ' joueurs'}`);
      return n;
    }],
    ['give <cibles:entities> <effet:effect> infinite [niveau:int] [masquer:bool]', (ctx, a) => {
      let n = 0;
      for (const e of a.cibles) if (e.player && !g.effect(e, a.effet, Infinity, a.niveau ?? 0, !!a.masquer)) n++;
      if (!n) fail('Les effets ne s\'appliquent qu\'aux joueurs');
      ctx.out(`Effet ${a.effet} pour toujours (${n} joueur${n > 1 ? 's' : ''})`);
      return n;
    }, { perm: 'give' }],
    ['clear [cibles:entities] [effet:effect]', (ctx, a) => {
      const list = (a.cibles || [self(ctx)]).filter((e) => e.player);
      for (const e of list) g.effect(e, a.effet || null, 0, 0, false);
      ctx.out(`${a.effet ? 'Effet ' + a.effet : 'Effets'} retiré${a.effet ? '' : 's'} (${who(list)})`);
      return list.length;
    }],
  ] });

  // ---------- Le temps ----------
  const TIME_W = { day: 1000, jour: 1000, noon: 6000, midi: 6000, night: 13000, nuit: 13000, midnight: 18000, minuit: 18000, sunrise: 23000, matin: 23000, sunset: 12000, soir: 12000 };
  const ticks = (w) => {
    const t = lower(w);
    if (TIME_W[t] !== undefined) return TIME_W[t];
    const m = /^(\d+(?:\.\d+)?)(t|s|d|j)?$/.exec(t);
    if (!m) fail(`Heure invalide : « ${w} » (day, night, noon, midnight, ou des ticks : 6000, 30s, 1d)`);
    return Math.round(Number(m[1]) * ({ t: 1, s: 20, d: 24000, j: 24000 })[m[2] || 't']);
  };
  sys.add({ name: 'time', aliases: ['temps', 'heure'], level: 'mod', desc: 'L\'heure du jour', help: [
    'Comme Minecraft : 0 = lever du soleil, 6000 = midi, 18000 = minuit (24 000 par jour).',
    'Les anciennes formes marchent toujours : /time jour | nuit | matin | soir [éternel], /time normal.',
  ], syntax: [
    ['', (ctx) => { const t = g.timeInfo(); ctx.out(`Il est ${t.text} (jour ${t.day}, ${Math.round(t.frac * 24000)} ticks)${t.lock ? ' — heure figée' : ''}`); }, { perm: null, level: 'all' }],
    ['set <heure:word>', (ctx, a) => { const v = ticks(a.heure) % 24000; g.setTime(v / 24000); ctx.out(`Heure réglée : ${g.timeInfo().text} (${v})`); return v; }],
    ['add <durée:word>', (ctx, a) => { const v = ticks(a['durée']); g.addTime(v / 24000); ctx.out(`${v} ticks ajoutés : il est ${g.timeInfo().text}`); return v; }],
    ['query', (ctx) => { const t = g.timeInfo(); ctx.out(`daytime : ${Math.round(t.frac * 24000)} · day : ${t.day} · gametime : ${Math.round((t.day + t.frac) * 24000)}`); return Math.round(t.frac * 24000); }, { level: 'all' }],
    ['query daytime|gametime|day', (ctx, a) => {
      const t = g.timeInfo(), v = a._1 === 'daytime' ? Math.round(t.frac * 24000) : a._1 === 'day' ? t.day : Math.round((t.day + t.frac) * 24000);
      ctx.out(`${a._1} : ${v}`);
      return v;
    }, { level: 'all' }],
    ['<mots:text>', (ctx, a) => g.legacyTime(a.mots.split(/\s+/), ctx), { perm: 'hexa.time.set' }],
  ] });
  sys.add({ name: 'weather', aliases: ['meteo', 'météo'], level: 'mod', desc: 'La météo', help: [
    'Comme Minecraft : clear | rain | thunder. Et celles d\'HexaCraft : un niveau de pression de -5 à 5, tornade, asteroides, reset.',
  ], syntax: [
    ['', (ctx) => { for (const l of g.legacyWeather([], ctx.pos)) ctx.out(l.text, l.kind); }, { perm: null, level: 'all' }],
    ['clear|rain|thunder [durée:duration]', (ctx, a) => { const t = g.setWeather(a._0, ctx.pos, a['durée']); ctx.out(t); return 1; }, { perm: 'hexa.weather.set' }],
    ['<niveau:word>', (ctx, a) => { let ok = true; for (const l of g.legacyWeather([a.niveau], ctx.pos)) { ctx.out(l.text, l.kind); if (l.kind === 'err') ok = false; } return ok; }, { perm: 'hexa.weather.set' }],
  ] });

  // ---------- Sons et particules ----------
  sys.add({ name: 'playsound', aliases: ['son'], level: 'mod', desc: 'Jouer un son', syntax: [
    ['<son:sound> [cibles:players] [volume:number] [hauteur:number]', (ctx, a) => {
      const list = a.cibles || (ctx.as?.player ? [ctx.as] : []);
      if (!list.length) fail('Personne pour l\'entendre');
      const vol = Math.max(0, Math.min(2, a.volume ?? 1)), pitch = Math.max(0.5, Math.min(2, a.hauteur ?? 1));
      for (const e of list) g.sound(e, a.son, vol, pitch, ctx.pos);
      ctx.out(`Son ${a.son} joué pour ${who(list)}`);
      return list.length;
    }, { perm: null }],
  ] });
  sys.add({ name: 'particle', aliases: ['particule'], level: 'mod', desc: 'Des particules', syntax: [
    ['<type:particle> [pos:pos] [nombre:int]', (ctx, a) => {
      const n = Math.max(1, Math.min(50, a.nombre ?? 1)), p = a.pos || ctx.pos;
      g.particle(a.type, p, n, ctx.realm);
      ctx.out(`Particules ${a.type} en ${where(p)}`);
      return n;
    }, { perm: null }],
  ] });
}
