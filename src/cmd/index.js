// Le système de commandes, prêt à l'emploi : createCommands(g, legacy) installe toutes les commandes.
// Pour en ajouter : un module avec install(sys) qui appelle sys.add(...) (voir builtin/), puis
// sys.use(module) — sans toucher au reste.
import { CommandSystem } from './system.js?v=1.2.0-mx5oyu98';
import * as execute from './builtin/execute.js?v=1.2.0-mx5oyu98';
import * as social from './builtin/social.js?v=1.2.0-mx5oyu98';
import * as moderation from './builtin/moderation.js?v=1.2.0-mx5oyu98';
import * as ranks from './builtin/ranks.js?v=1.2.0-mx5oyu98';
import * as data from './builtin/data.js?v=1.2.0-mx5oyu98';
import * as world from './builtin/world.js?v=1.2.0-mx5oyu98';
import * as legacyCmds from './builtin/legacy.js?v=1.2.0-mx5oyu98';

export function createCommands(g, legacy = null) {
  const sys = new CommandSystem(g);
  sys.use = (mod, ...a) => { mod.install(sys, ...a); return sys; };
  for (const m of [world, social, moderation, ranks, data, execute]) sys.use(m);
  if (legacy) sys.use(legacyCmds, legacy);
  return sys;
}
export { CommandSystem };
export { EFFECTS } from './builtin/world.js?v=1.2.0-mx5oyu98';
export { richText } from './builtin/social.js?v=1.2.0-mx5oyu98';
