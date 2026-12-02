// Les commandes d'avant, branchées sur le nouveau système (registre, permissions, aide, complétion)
// sans changer ce qu'elles font : leurs réponses (addChat) sont envoyées à celui qui les lance.
//
// L : ce que main.js fournit — capture(ctx, fn), legacy (setblock/fill/say/scoreboard : commands.run),
// completions(text), et les fonctions des anciennes commandes.
import { fail } from '../core.js?v=1.2.0-mx5oyu98';

export function install(sys, L) {
  const here = (ctx) => { if (ctx.realm !== sys.g.here()) fail(`Cette commande agit sur l'astre de l'hôte (${sys.g.realmName(sys.g.here())}) : lance-la depuis là`); };
  const hostSelf = (ctx, what) => { if (!ctx.as?.self) fail(`${what} : seulement pour l'hôte (ou en solo)`); };
  const words = (t) => (t ? t.split(/\s+/).filter(Boolean) : []);
  // (la complétion de commands.js pour /setblock, /fill, /say, /scoreboard)
  const oldComplete = (line, toks) => {
    const list = L.completions('/' + line);
    return { list: list.map((v) => ({ v, d: '' })), usage: [], at: toks[toks.length - 1].a };
  };
  // (une liste de mots par position)
  const wordsComplete = (table) => (line, toks) => {
    const n = toks.length - 1, prev = toks.slice(1, n).map((t) => t.t.toLowerCase()), part = toks[n].t.toLowerCase();
    const src = typeof table === 'function' ? table(n, prev) : table[n - 1] || [];
    return { list: src.filter((w) => w.toLowerCase().startsWith(part)).map((v) => ({ v, d: '' })), usage: [], at: toks[n].a };
  };
  const legacy = (name, o) => sys.add({ syntax: [['[arguments:text]', (ctx, a) => L.capture(ctx, () => o.run(ctx, a.arguments || '')), { perm: null }]], ...o, name, run: undefined });

  // ---------- Les commandes de commands.js (Minecraft) ----------
  for (const [name, level, desc, build] of [
    ['setblock', 'admin', 'Poser un bloc (comme Minecraft : ~ relatif, ^ local, états [..], données {..})', true],
    ['fill', 'admin', 'Remplir une zone (32 768 blocs au plus)', true],
    ['say', 'mod', 'Un message à tout le monde, à ton nom (@a, @p… remplacés par les noms)', false],
    ['scoreboard', 'admin', 'Le tableau des scores (objectifs, joueurs, affichage, opérations)', false],
  ]) {
    legacy(name, {
      level, desc, cheat: build, complete: oldComplete, run: (ctx, args) => {
        if (build) { here(ctx); L.noRank(); }
        return L.legacy(`/${name} ${args}`, ctx);
      },
    });
  }

  // ---------- Celles de main.js ----------
  legacy('astre', { level: 'admin', desc: 'Aller sur un astre (créatif, outil de développement)', complete: wordsComplete(() => [L.realmIds()]), run: (ctx, t) => { hostSelf(ctx, '/astre'); L.astre(t); } });
  legacy('voie', { aliases: ['rail', 'rails'], level: 'admin', desc: 'Tracer une voie de train entre deux points (x1 z1 x2 z2 [double] [y])', cheat: true, run: (ctx, t) => { here(ctx); L.voie(words(t)); } });
  legacy('place', { level: 'admin', desc: 'Poser une structure (village, maison… ou une structure enregistrée)', cheat: true, complete: wordsComplete((n) => (n === 1 ? L.buildNames() : n <= 4 ? ['~'] : [])), run: (ctx, t) => { here(ctx); L.place(words(t)); } });
  legacy('rebellion', { aliases: ['rébellion', 'rebelles'], level: 'admin', desc: 'Les rébellions des villages (etat, on, off, delai, complot, attaque…)', complete: wordsComplete([['etat', 'on', 'off', 'delai', 'complot', 'pionniers', 'exode', 'attaque', 'avance', 'fin'], ['maintenant']]), run: (ctx, t) => L.rebellion(words(t)) });
  legacy('villageois', { aliases: ['villagers'], level: 'admin', desc: 'Le développement des villages (etat, vitesse, normal, grandir)', complete: wordsComplete([['etat', 'vitesse', 'normal', 'grandir'], ['2', '5', '10', '20']]), run: (ctx, t) => L.villagers(words(t)) });
  sys.add({ name: 'saison', aliases: ['season'], desc: 'La saison (et passer à une autre)', complete: wordsComplete([['printemps', 'été', 'automne', 'hiver']]), syntax: [
    ['', (ctx) => L.capture(ctx, () => L.season([])), { perm: null }],
    ['<saison:text>', (ctx, a) => L.capture(ctx, () => L.season(words(a.saison))), { perm: 'hexa.saison.set', level: 'admin' }],
  ] });
  legacy('worldrule', { aliases: ['gamerule'], level: 'admin', desc: 'Les règles du monde (carburantInfini, chargesNucleaires…)', complete: wordsComplete([L.ruleNames(), ['true', 'false']]), run: (ctx, t) => L.worldrule(words(t)) });
  legacy('vaisseau', { level: 'admin', desc: 'Faire apparaître le vaisseau HEXA-7 devant toi', cheat: true, run: (ctx) => { hostSelf(ctx, '/vaisseau'); L.ship(); } });

  // ---------- Celles qui ne touchent que celui qui les tape (chez lui, même en invité) ----------
  const local = (name, o) => legacy(name, { where: 'local', ...o });
  local('traveler', { desc: 'Aller devant l\'épave du Traveler-98', run: () => L.traveler() });
  local('secret', { desc: 'Montrer ou cacher les objets secrets', complete: wordsComplete([['on', 'off']]), run: (ctx, t) => L.secret(words(t)[0]) });
  local('equipe', { aliases: ['équipe'], desc: 'Ton équipe pour les tourelles (rouge, bleu, vert, jaune, aucune)', complete: wordsComplete(() => [L.turretTeams()]), run: (ctx, t) => L.turretTeam(words(t)[0]) });
  local('admin', { desc: 'Le menu admin des objets physiques (créatif)', run: () => L.admin() });
  local('intro', { desc: 'Revoir la cinématique d\'introduction', run: () => L.scene('intro') });
  local('intromulti', { desc: 'La cinématique d\'introduction du multijoueur', hidden: true, run: () => L.scene('intromulti') });
  local('capsule', { desc: 'L\'écrasement de la capsule (développement)', hidden: true, run: () => L.scene('capsule') });
}
