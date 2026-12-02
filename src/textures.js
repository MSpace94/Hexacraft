import * as THREE from 'three';
import { textureFiles } from './contenus-reg.js?v=1.2.0-mx5oyu98';
import { findHexGrid } from './hexmodel.js?v=1.2.0-mx5oyu98';
import { isDecorTexture, decorTextures, fringeSide, addSampled } from './decortex.js?v=1.2.0-mx5oyu98';
import { METALS, oreTex, blockTex } from './metals.js?v=1.2.0-mx5oyu98';
import { ENV_TEXTURES } from './biomes.js?v=1.2.0-mx5oyu98';
import { WOODS, woodFiles, woodFallback } from './woods.js?v=1.2.0-mx5oyu98';
import { FURN_TEXTURES } from './furniture.js?v=1.2.0-mx5oyu98';

export const TILE = 16;
const CAP = 128;  // résolution des dessus hexagonaux (haute pour des anneaux bien lisses)
const CELL = CAP; // taille d'une texture dans l'atlas (les côtés 16 px y sont agrandis sans flou)
// Autour de chaque texture, une bordure de PAD pixels : ses propres bords, prolongés. Sans elle, au
// ras du bord d'une face, la carte graphique attrapait parfois un pixel de la texture voisine dans
// l'atlas : une fine ligne pointillée entre deux blocs, même quand leurs textures se raccordent.
const PAD = 4, SLOT = CELL + 2 * PAD;
const HI = 128;   // taille des textures hexagonales (dessinées en grand) une fois réduites

// nom interne -> fichier dans le dossier texture/ (toutes dessinées en pixels hexagonaux)
const FILES = {
  bone: 'blocs/decor/bone.png',
  carpet_red: 'blocs/decor/carpet_red.png',
  checker_floor: 'blocs/decor/checker_floor.png',
  clay: 'blocs/decor/clay.png',
  cobble_street: 'blocs/decor/cobble_street.png',
  cracked_earth: 'blocs/decor/cracked_earth.png',
  cracked_stone_bricks: 'blocs/decor/cracked_stone_bricks.png',
  crystal: 'blocs/decor/crystal.png',
  dragon_scales: 'blocs/decor/dragon_scales.png',
  embers: 'blocs/decor/embers.png',
  flagstone: 'blocs/decor/flagstone.png',
  glow_fungus: 'blocs/decor/glow_fungus.png',
  half_timber: 'blocs/decor/half_timber.png',
  hay_bale: 'blocs/decor/hay_bale.png',
  honeycomb: 'blocs/decor/honeycomb.png',
  iron_plate: 'blocs/decor/iron_plate.png',
  lichen_rock: 'blocs/decor/lichen_rock.png',
  marble: 'blocs/decor/marble.png',
  moss: 'blocs/decor/moss.png',
  mossy_stone_bricks: 'blocs/decor/mossy_stone_bricks.png',
  mud_brick: 'blocs/decor/mud_brick.png',
  mushroom_block: 'blocs/decor/mushroom_block.png',
  polished_stone: 'blocs/decor/polished_stone.png',
  red_bricks: 'blocs/decor/red_bricks.png',
  rune_stone: 'blocs/decor/rune_stone.png',
  rusted_metal: 'blocs/decor/rusted_metal.png',
  dune_sand: 'blocs/decor/dune_sand.png',
  sandstone: 'blocs/decor/sandstone.png',
  sandstone_bricks: 'blocs/decor/sandstone_bricks.png',
  slate_roof: 'blocs/decor/slate_roof.png',
  stained_glass: 'blocs/decor/stained_glass.png',
  stone_bricks: 'blocs/decor/stone_bricks.png',
  swamp_mud: 'blocs/decor/swamp_mud.png',
  terracotta_roof: 'blocs/decor/terracotta_roof.png',
  thatch: 'blocs/decor/thatch.png',
  verdigris_copper: 'blocs/decor/verdigris_copper.png',
  wicker_weave: 'blocs/decor/wicker_weave.png',
  wood_parquet: 'blocs/decor/wood_parquet.png',
  bricks_beige: 'blocs/decor/bricks_beige.png',
  bricks_white: 'blocs/decor/bricks_white.png',
  bricks_light_blue: 'blocs/decor/bricks_light_blue.png',
  bricks_blue: 'blocs/decor/bricks_blue.png',
  bricks_maroon: 'blocs/decor/bricks_maroon.png',
  bricks_cyan: 'blocs/decor/bricks_cyan.png',
  bricks_light_gray: 'blocs/decor/bricks_light_gray.png',
  bricks_gray: 'blocs/decor/bricks_gray.png',
  bricks_yellow: 'blocs/decor/bricks_yellow.png',
  bricks_magenta: 'blocs/decor/bricks_magenta.png',
  bricks_navy: 'blocs/decor/bricks_navy.png',
  bricks_brown: 'blocs/decor/bricks_brown.png',
  bricks_black: 'blocs/decor/bricks_black.png',
  bricks_orange: 'blocs/decor/bricks_orange.png',
  bricks_pink: 'blocs/decor/bricks_pink.png',
  bricks_bright_red: 'blocs/decor/bricks_bright_red.png',
  bricks_turquoise: 'blocs/decor/bricks_turquoise.png',
  bricks_lime: 'blocs/decor/bricks_lime.png',
  bricks_green: 'blocs/decor/bricks_green.png',
  bricks_purple: 'blocs/decor/bricks_purple.png',
  slate: 'blocs/decor/slate.png',
  concrete: 'blocs/decor/concrete.png',
  cut_sandstone: 'blocs/decor/cut_sandstone.png',
  pavers: 'blocs/decor/pavers.png',
  clay_tiles: 'blocs/decor/clay_tiles.png',
  asphalt: 'blocs/decor/asphalt.png',
  grass_top: 'blocs/grass_top.png',
  dirt: 'blocs/dirt.png',
  stone: 'blocs/stone.png',
  bedrock: 'blocs/bedrock.png',
  sand: 'blocs/sand.png',
  oak_log: 'blocs/oak_log.png',
  oak_log_top: 'blocs/oak_log_top.png',
  oak_leaves: 'blocs/oak_leaves.png',
  oak_planks: 'blocs/oak_planks.png',
  chestnut_log: 'blocs/chestnut_log.png',
  chestnut_log_top: 'blocs/chestnut_log_top.png',
  chestnut_leaves: 'blocs/chestnut_leaves.png',
  chestnut_planks: 'blocs/chestnut_planks.png',
  linden_log: 'blocs/linden_log.png',
  linden_log_top: 'blocs/linden_log_top.png',
  linden_leaves: 'blocs/linden_leaves.png',
  linden_planks: 'blocs/linden_planks.png',
  cobblestone: 'blocs/cobblestone.png',
  mossy_cobblestone: 'blocs/mossy_cobblestone.png',
  coal_ore: 'blocs/coal_ore.png',
  crafting_table_top: 'blocs/crafting_table_top.png',
  crafting_table_side: 'blocs/crafting_table_side.png',
  crafting_table_front: 'blocs/crafting_table_front.png',
  water: 'blocs/water.png', // icône seulement : l'eau est dessinée par un shader
  ice_water: 'blocs/neige/ice_water.png', // (facultatif : sinon l'eau, éclaircie)
  tnt_side: 'blocs/tnt/tnt_side.png',
  tnt_top: 'blocs/tnt/tnt_top.png',
  tnt_bottom: 'blocs/tnt/tnt_bottom.png',
  big_tnt_side: 'blocs/big_tnt/big_tnt_side.png',
  big_tnt_top: 'blocs/big_tnt/big_tnt_top.png',
  big_tnt_bottom: 'blocs/big_tnt/big_tnt_bottom.png',
  rail: 'rails/rail.png',
  powered_rail: 'rails/powered_rail.png',          // rail de propulsion éteint
  powered_rail_on: 'rails/powered_rail_on.png',    // rail de propulsion allumé
  powered_rail_on_diamond: 'rails/diamond_rail_on.png', // booster en diamant allumé
  powered_rail_bleu_diamond: 'rails/diamond_rail.png',  // booster en diamant éteint
  train_rail: 'rails/train_rail.png',
  // la gare (voir trains.js) : 6 côtés, le dessus, le dessous
  gare_mur: 'blocs/gare/gare_cote1_mur_hex.png',
  gare_fenetre: 'blocs/gare/gare_cote2_fenetre_hex.png',
  gare_porte: 'blocs/gare/gare_cote3_porte_hex.png',
  gare_panneau: 'blocs/gare/gare_cote4_panneau_hex.png',
  gare_horloge: 'blocs/gare/gare_cote5_horloge_hex.png',
  gare_lampe: 'blocs/gare/gare_cote6_lampe_hex.png',
  gare_dessus: 'blocs/gare/gare_dessus_hex.png',
  gare_dessous: 'blocs/gare/gare_dessous_hex.png',              // rail de train (voir trains.js)
  torch: 'torches/torch.png',
  redstone_torch: 'torches/energy_torch.png',      // torche d'énergie
  redstone_torch_off: 'torches/energy_torch_off.png',
  grass_side: 'blocs/grass_side.png', // optionnel : composé avec la terre et l'herbe s'il manque
  snow: 'blocs/neige/snow.png',
  snow_side: 'blocs/neige/snow_side.png', // optionnel : composé avec la terre et la neige s'il manque
  cactus_side: 'blocs/desert/cactus_side.png',
  cactus_top: 'blocs/desert/cactus_top.png',
  snowy_leaves: 'blocs/neige/snowy_leaves.png', // optionnel : feuilles de chêne blanchies s'il manque
  glass: 'blocs/verre/glass.png',
  furnace_front: 'blocs/four/furnace_front.png',
  furnace_front_on: 'blocs/four/furnace_front_on.png', // four allumé
  furnace_side: 'blocs/four/furnace_side.png',
  furnace_top: 'blocs/four/furnace_top.png',
  tnt_200_side: 'blocs/tnt_200/tnt_200_side.png',
  tnt_200_top: 'blocs/tnt_200/tnt_200_top.png',
  tnt_200_bottom: 'blocs/tnt_200/tnt_200_bottom.png',
  tnt_1000_side: 'blocs/tnt_1000/tnt_1000_side.png',
  tnt_1000_top: 'blocs/tnt_1000/tnt_1000_top.png',
  tnt_1000_bottom: 'blocs/tnt_1000/tnt_1000_bottom.png',
  gravitron_side: 'blocs/gravitron/gravitron_side.png',
  gravitron_top: 'blocs/gravitron/gravitron_top.png',
  structure_block: 'blocs/structure/structure_block.png',
  // coffre : une seule planche, découpée façon Minecraft (couvercle, corps, loquet ; voir chestPart)
  chest_top: 'blocs/coffre/chest.png',
  chest_bottom: 'blocs/coffre/chest.png',
  chest_front: 'blocs/coffre/chest.png',
  chest_side: 'blocs/coffre/chest.png',
  // le coffre redessiné (outils/textures-coffres.cjs ; le grand coffre : l'avant et l'arrière du pont)
  ...Object.fromEntries(['coffre_dessus', 'coffre_dessous', 'coffre_cote', 'coffre_face', 'coffre_double_face', 'coffre_double_dos'].map((n) => [n, 'blocs/coffre/' + n + '.png'])),
  iron_ore: 'blocs/fer/iron_ore.png',
  iron_block: 'blocs/fer/iron_block.png',
  voltite_ore: 'blocs/voltite/voltite_ore.png',
  voltite_block: 'blocs/voltite/voltite_block.png',
  // fil de voltite : un tronçon (bande) et le point du milieu, éteints / allumés
  wire_off: 'blocs/voltite/wire_off.png',
  wire_on: 'blocs/voltite/wire_on.png',
  wire_dot_off: 'blocs/voltite/wire_dot_off.png',
  wire_dot_on: 'blocs/voltite/wire_dot_on.png',
  // voltite impure : minerai et fil bleu (mêmes formes que le fil de voltite)
  impure_voltite_ore: 'blocs/voltite/impure_voltite_ore.png',
  impure_wire_off: 'blocs/voltite/impure_wire_off.png',
  impure_wire_on: 'blocs/voltite/impure_wire_on.png',
  impure_wire_dot_off: 'blocs/voltite/impure_wire_dot_off.png',
  impure_wire_dot_on: 'blocs/voltite/impure_wire_dot_on.png',
  platinum_ore: 'blocs/platine/platinum_ore.png',
  platinum_block: 'blocs/platine/platinum_block.png',
  tungsten_ore: 'blocs/tungstene/tungsten_ore.png',
  tungsten_block: 'blocs/tungstene/tungsten_block.png',
  fluorite_ore: 'blocs/fluorite/fluorite_ore.png',
  fluorite_block: 'blocs/fluorite/fluorite_block.png',
  crimsonite_ore: 'blocs/cramoisite/crimsonite_ore.png',
  crimsonite_block: 'blocs/cramoisite/crimsonite_block.png',
  physics_top: 'blocs/physique/physics_top.png',
  physics_side: 'blocs/physique/physics_side.png',
  physics_top_on: 'blocs/physique/physics_top_on.png',
  physics_side_on: 'blocs/physique/physics_side_on.png',
  basalt: 'blocs/volcan/basalt.png',
  ash: 'blocs/volcan/ash.png',
  sulfur: 'blocs/volcan/sulfur.png',
  tuff: 'blocs/volcan/tuff.png',
  lava: 'blocs/volcan/lava.png',
  magma: 'blocs/volcan/magma.png',
  obsidian: 'blocs/volcan/obsidian.png',
  oak_sapling: 'plantes/oak_sapling.png',
  big_oak_sapling: 'plantes/big_oak_sapling.png',
  chestnut_sapling: 'plantes/chestnut_sapling.png',
  linden_sapling: 'plantes/linden_sapling.png',
  tall_grass: 'plantes/herbe_haute.png',
  wool_white: 'blocs/laine_blanche.png',
  wool_grey: 'blocs/laine_grise.png',
  propeller_top: 'blocs/helice/propeller_top.png',
  propeller_side: 'blocs/helice/propeller_side.png',
  propeller_bottom: 'blocs/helice/propeller_bottom.png',
  propeller_top_on: 'blocs/helice/propeller_top_on.png',
  propeller_side_on: 'blocs/helice/propeller_side_on.png',
  propeller_bottom_on: 'blocs/helice/propeller_bottom_on.png',
  stabilizer_top: 'blocs/stabilisateur/stabilizer_top.png',
  stabilizer_top_on: 'blocs/stabilisateur/stabilizer_top_on.png',
  stabilizer_side: 'blocs/stabilisateur/stabilizer_side.png',
  stabilizer_side_on: 'blocs/stabilisateur/stabilizer_side_on.png',
  stabilizer_bottom: 'blocs/stabilisateur/stabilizer_bottom.png',
  target_top: 'blocs/cible/target_top.png',
  gravel: 'blocs/gravier/gravel.png',
  steel: 'blocs/acier/steel.png',
  dark_steel: 'blocs/acier/dark_steel.png',
  old_steel: 'blocs/acier/old_steel.png',
  target_side: 'blocs/cible/target_side.png',
  target_bottom: 'blocs/cible/target_bottom.png',
  lamp_off: 'blocs/lampe/lamp_off.png',
  lamp_on: 'blocs/lampe/lamp_on.png',
  // répéteurs : le dessus (plaque de pierre et ses deux plots), allumé ; la version
  // éteinte en est tirée (couleurs assombries, voir repeaterOff)
  repeater_red: 'blocs/repeteur/repeater_red.png',
  repeater_blue: 'blocs/repeteur/repeater_blue.png',
  birch_log: 'blocs/bouleau/birch_log.png',
  birch_log_top: 'blocs/bouleau/birch_log_top.png',
  birch_leaves: 'blocs/bouleau/birch_leaves.png',
  birch_planks: 'blocs/bouleau/birch_planks.png',
  birch_sapling: 'plantes/birch_sapling.png',
  diorite: 'blocs/diorite/diorite.png',
  polished_diorite: 'blocs/diorite/polished_diorite.png',
  diorite_bricks: 'blocs/diorite/diorite_bricks.png',
  industrial_iron: 'blocs/fer_industriel/industrial_iron.png',
  industrial_iron_copper: 'blocs/fer_industriel/industrial_iron_copper.png',
  industrial_iron_rusty: 'blocs/fer_industriel/industrial_iron_rusty.png',
  // piston : côté avec la tête (rentré), côté sans la tête (sorti), tige, dessus, dessous
  // (les côtés du piston tourné vers le bas en sont tirés, retournés : voir flipV)
  piston_side: 'blocs/piston/piston_side.png',
  piston_side_head: 'blocs/piston/piston_side_head.png',
  piston_rod: 'blocs/piston/piston_rod.png',
  piston_face: 'blocs/piston/piston_face.png',
  piston_bottom: 'blocs/piston/piston_bottom.png',
  // ordinateur : une face par côté
  computer_top: 'blocs/ordinateur/computer_top.png',
  computer_bottom: 'blocs/ordinateur/computer_bottom.png',
  computer_screen: 'blocs/ordinateur/computer_screen.png',
  computer_ports: 'blocs/ordinateur/computer_ports.png',
  computer_vent: 'blocs/ordinateur/computer_vent.png',
  computer_bays: 'blocs/ordinateur/computer_bays.png',
  computer_circuits: 'blocs/ordinateur/computer_circuits.png',
  computer_reactor: 'blocs/ordinateur/computer_reactor.png',
  // serveur : une façade par côté
  server_top: 'blocs/serveur/server_top.png',
  server_bottom: 'blocs/serveur/server_bottom.png',
  server_side_1: 'blocs/serveur/server_side_1.png',
  server_side_2: 'blocs/serveur/server_side_2.png',
  server_side_3: 'blocs/serveur/server_side_3.png',
  server_side_4: 'blocs/serveur/server_side_4.png',
  server_side_5: 'blocs/serveur/server_side_5.png',
  server_side_6: 'blocs/serveur/server_side_6.png',
  // blé : 14 stades de pousse (fond transparent)
  ...Object.fromEntries(Array.from({ length: 14 }, (_, k) => ['wheat_' + k, 'plantes/ble/wheat_' + k + '.png'])),
  ...Object.fromEntries(Array.from({ length: 8 }, (_, k) => ['potato_' + k, 'plantes/pomme_de_terre/potato_' + k + '.png'])),
  // carottes (21 stades) et tomates (4 stades)
  ...Object.fromEntries(Array.from({ length: 21 }, (_, k) => ['carrots_' + k, 'plantes/carotte/carrots_' + k + '.png'])),
  ...Object.fromEntries(Array.from({ length: 4 }, (_, k) => ['tomatoes_' + k, 'plantes/tomate/tomatoes_' + k + '.png'])),
  // plantes extraterrestres (4 stades chacune, voir alienflora.js ; dessinées par outils/textures-flore.cjs)
  ...Object.fromEntries(['alien_moss', 'alien_crystal', 'alien_ember', 'alien_bulb'].flatMap((n) => Array.from({ length: 4 }, (_, k) => [n + '_' + k, 'plantes/alien/' + n + '_' + k + '.png']))),
  crystal_lantern: 'blocs/planetes/crystal_lantern.png', moss_carpet: 'blocs/planetes/moss_carpet.png',
  farmland: 'blocs/farmland.png', // (facultatif : sinon la terre, assombrie et creusée de sillons)
  farmland_wet: 'blocs/farmland_wet.png', // (terre labourée humide)
  // machines et réseau électrique (dessinées par outils/textures-industrie.cjs)
  ...Object.fromEntries(['boiler_side', 'boiler_side_on', 'boiler_top', 'dynamo_side', 'dynamo_top', 'wind_side', 'wind_top', 'water_wheel_side', 'water_wheel_top',
    'cable', 'transformer_side', 'transformer_top', 'battery_side', 'battery_top', 'battery_hc_side', 'battery_hc_top', 'battery_thc_side', 'battery_thc_top', 'lab_side', 'lab_top', 'geo_top', 'geo_side', 'geo_bottom', 'nuclear_top', 'nuclear_side', 'wind_mk2_top', 'wind_mk2_side', 'sorter_top', 'sorter_side', 'automate_top', 'automate_side', 'automate_side_on', 'drone_port_top', 'drone_port_side', 'screen_top', 'screen_side', 'nuclear_top_hot', 'nuclear_side_hot', 'central_top', 'central_side', 'iradio_side', 'iradio_tx_top', 'iradio_rx_top', 'iradio_rx_top_on', 'air_purifier_top', 'air_purifier_side', 'water_purifier_top', 'water_purifier_side', 'maint_top', 'maint_side', 'fuel_cell_top', 'fuel_cell_side', 'crusher_side', 'crusher_top', 'machine_bottom', 'firebrick', 'blast_side', 'blast_side_on',
    'mill_side', 'mill_top', 'drill_top', 'drill_side', 'drill_bottom', 'loader_top', 'unloader_top', 'loader_side', 'filter_side', 'filter_top', 'chimney_side', 'chimney_top',
    'corrugated', 'belt_top', 'belt_side', 'conveyor', 'shaft', 'arm_side', 'arm_top', 'arm_front', 'arm_back',
    'funnel_side', 'funnel_mouth', 'funnel_in_top', 'funnel_out_top', 'fan_front', 'fan_back', 'fan_side', 'press_side', 'press_top', 'press_bottom',
    'saw_side', 'saw_top', 'saw_bottom', 'assembler_top', 'assembler_side', 'assembler_front', 'splitter_top', 'splitter_side'].map((n) => [n, 'blocs/industrie/' + n + '.png'])),
  // blocs venus des idées des joueurs (dessinés par outils/textures-suggestions.cjs)
  ...Object.fromEntries(['cake_side', 'cake_top', 'cake_bottom', 'spring_top', 'spring_side', 'spring_bottom', 'sticky_face', 'radio_tx_top', 'radio_rx_top', 'radio_rx_top_on',
    'radio_side', 'cart_asm_top', 'cart_asm_side'].map((n) => [n, 'blocs/suggestions/' + n + '.png'])),
  // blocs de commande (dessinés par outils/textures-commandes.cjs)
  ...Object.fromEntries(["cmd_imp_front","cmd_imp_back","cmd_imp_plain","cmd_imp_side","cmd_imp_side_c","cmd_rep_front","cmd_rep_back","cmd_rep_plain","cmd_rep_side","cmd_rep_side_c","cmd_chn_front","cmd_chn_back","cmd_chn_plain","cmd_chn_side","cmd_chn_side_c"].map((n) => [n, 'blocs/commandes/' + n + '.png'])),
  // voitures : roue, volant, pilote de route (dessinées par outils/textures-vehicules.cjs)
  ...Object.fromEntries(['wheel_tire', 'wheel_hub', 'car_seat_top', 'car_seat_side', 'car_seat_front', 'route_pilot_top', 'route_pilot_side', 'route_pilot_front'].map((n) => [n, 'blocs/vehicules/' + n + '.png'])),
  // épave du Traveler-98 (dessinées par outils/textures-traveler.cjs)
  ...Object.fromEntries(['traveler_hull', 'traveler_console', 'traveler_console_top', 'nedrolytium'].map((n) => [n, 'blocs/traveler/' + n + '.png'])),
  // liquides, carburant primaire (dessinées par outils/textures-espace.cjs)
  ...Object.fromEntries(['pipe', 'tank_side', 'tank_top', 'pump_side', 'pump_top', 'refinery_side', 'refinery_top', 'crucible_side', 'crucible_top', 'fuel_block', 'fuel_block_top',
    'reactor_side', 'reactor_top', 'reactor_hd_side', 'reactor_hd_top', 'reactor_nv_side', 'reactor_nv_top', 'engine7_side', 'engine7_top', 'forge7_side', 'forge7_top', 'nozzle_side', 'nozzle_top', 'nozzle_bottom', 'rocket_tank_side', 'rocket_tank_top', 'rocket_tank_adv_side', 'rocket_tank_adv_top', 'heat_shield_side', 'heat_shield_top', 'parachute_side', 'parachute_top', 'airbrake_side', 'airbrake_top', 'balloon_side', 'balloon_top', 'engine_side', 'engine_top', 'engine_bottom',
    'scoop_side', 'scoop_top', 'fusion_side', 'fusion_top', 'anvil_side', 'anvil_top', 'regoven_side', 'regoven_top', 'terra_side', 'terra_top',
    'station_core_top', 'station_core_side', 'oxygen_top', 'oxygen_side', 'gravity_top', 'gravity_side', 'solar_top', 'solar_side', 'solar_mk2_top', 'solar_mk2_side', 'solar_mk3_top', 'solar_mk3_side', 'dock_port_top', 'dock_port_side', 'orbital_store_top', 'orbital_store_side', 'launcher_top', 'launcher_side', 'flight_computer_top', 'flight_computer_side', 'drone_bay_top', 'drone_bay_side', 'cockpit_side', 'cockpit_top', 'leg_side', 'leg_top', 'seat_side', 'seat_top', 'beacon_side', 'beacon_top']
    .map((n) => [n, 'blocs/espace/' + n + '.png'])),
  // meubles (dessinés par outils/textures-meubles.cjs, voir furniture.js)
  ...Object.fromEntries(FURN_TEXTURES.map((n) => [n, 'blocs/meubles/' + n + '.png'])),
  // station de recharge des robots (dessinée par outils/textures-robots.cjs)
  robot_dock_top: 'blocs/robot/robot_dock_top.png', robot_dock_side: 'blocs/robot/robot_dock_side.png',
  // chargeur de chunks des rebelles (dessiné par outils/textures-rebelles.cjs)
  rebel_loader_top: 'blocs/rebelles/rebel_loader_top.png', rebel_loader_side: 'blocs/rebelles/rebel_loader_side.png',
  // roches, sables et glaces des autres planètes (dessinées par outils/textures-planetes.cjs)
  ...Object.fromEntries(['regolith', 'moon_rock', 'ochre_sand', 'red_rock', 'ice', 'blue_ice', 'nitrogen_ice', 'tholin', 'salt', 'io_sulfur', 'permafrost', 'layered_rock', 'ash_rock', 'crack_ice',
    'eldra_lichen', 'eldra_lichen_side', 'eldra_moss', 'mat_orange', 'mat_green', 'pink_nitrogen',
    'slag', 'glow_crust', 'graphite', 'raw_diamond', 'crystal_plant', 'black_glass', 'reef', 'radio_soil', 'radio_soil_side', 'crystal_sand', 'quartz', 'black_dust', 'glow_ice'].map((n) => [n, 'blocs/planetes/' + n + '.png'])),
};
// (les contenus ajoutés avec l'atelier des contenus : voir contenus-reg.js)
Object.assign(FILES, textureFiles());
// textures à trous voulus (entre les traverses, autour d'une torche) : gardées telles quelles
// les nouveaux minerais, leurs blocs, et les nouveaux matériaux (voir metals.js)
for (const m of METALS) {
  FILES[oreTex(m)] = 'blocs/minerais/' + oreTex(m) + '.png';
  FILES[blockTex(m)] = 'blocs/materiaux/' + blockTex(m) + '.png';
}
addSampled(METALS.flatMap((m) => [oreTex(m), blockTex(m)])); // (textures continues d'un bloc à l'autre, voir decortex.js)
for (const n of ['beton_arme', 'ceramique', 'verre_renforce']) FILES[n] = 'blocs/materiaux/' + n + '.png';
// lot liquides, machines, propulsion (voir liquids.js) : textures du zip, préfixées l4_
for (const [dir, list] of Object.entries({
  machines: ['carter_machine', 'condenseur', 'chambre_de_reaction', 'electrolyseur', 'melangeur', 'four_complexe', 'presse', 'refroidisseur', 'marteau_pilon', 'bloc_de_cables'],
  tuyaux: ['tuyau_renforce', 'reservoir_cuivre', 'reservoir_renforce'],
  etancheite: ['sas', 'porte_etanche_bas', 'porte_etanche_haut', 'porte_electrique', 'porte_holographique', 'porte_hydraulique_tuyaux'],
  mecanique: ['charniere', 'rotor', 'servomoteur', 'rail_de_translation', 'accentueur_inertiel', 'nullifieur_inertiel', 'train_d_atterrissage'],
  propulsion: ['reacteur_chimique', 'propulseur_ionique', 'reacteur_plasma', 'tuyere_stellaire', 'flotteur'],
})) for (const n of list) FILES['l4_' + n] = 'blocs/' + dir + '/' + n + '.png';
// lot armes et boucliers (voir weapons.js), préfixées l5_
for (const [dir, list] of Object.entries({
  armes: ['canon_automatique', 'lance_roquettes', 'lance_missiles', 'lance_torpilles', 'bobine_magnetique', 'canon_gustave', 'canon_artillerie', 'chambre_de_chargement', 'accumulateur_electrique', 'tourelle_balles', 'tourelle_missiles', 'tourelle_laser'],
  boucliers: ['emetteur_bouclier', 'deflecteur', 'projecteur_bouclier_thermique', 'generateur_bouclier_stellaire'],
})) for (const n of list) FILES['l5_' + n] = 'blocs/' + dir + '/' + n + '.png';
// les blocs des nouveaux biomes (voir biomes.js)
for (const n of ENV_TEXTURES) FILES[n] = 'blocs/environnement/' + n + '.png';
// les nouveaux bois et les sols de leurs biomes (voir woods.js)
Object.assign(FILES, woodFiles());
addSampled(['dry_grass', 'leaf_litter']);

const KEEP_ALPHA = new Set([...Array.from({ length: 14 }, (_, k) => 'wheat_' + k), ...Array.from({ length: 8 }, (_, k) => 'potato_' + k), 'oak_sapling', 'big_oak_sapling', 'chestnut_sapling', 'linden_sapling', 'birch_sapling', 'tall_grass', 'rail', 'powered_rail', 'powered_rail_on', 'powered_rail_on_diamond', 'powered_rail_bleu_diamond', 'train_rail', 'torch', 'redstone_torch', 'redstone_torch_off']);

// Couleurs de secours si une texture est absente.
const FALLBACK = {
  bone: '#e6e0cc', carpet_red: '#a8282e', checker_floor: '#8a8a8a', clay: '#a4a8b4', cobble_street: '#6e6a66', cracked_earth: '#9a6e44', cracked_stone_bricks: '#7a7a7a', crystal: '#9ad8f0', dragon_scales: '#3a6a4a', embers: '#c0401a', flagstone: '#8a8478', glow_fungus: '#3ac8a0', half_timber: '#d8ccb0', hay_bale: '#d0a838', honeycomb: '#e0a020', iron_plate: '#a0a4aa', lichen_rock: '#7a8a6a', marble: '#e8e6e2', moss: '#4a7a2c', mossy_stone_bricks: '#6a7a5e', mud_brick: '#9a7452', mushroom_block: '#b83a2e', polished_stone: '#9a9a9a', red_bricks: '#9a4434', rune_stone: '#5a5e7a', rusted_metal: '#8a4a2a', dune_sand: '#d4c08a', sandstone: '#d8c898', sandstone_bricks: '#d0bc88', slate_roof: '#3e4450', stained_glass: '#8a5ab0', stone_bricks: '#848484', swamp_mud: '#4a4430', terracotta_roof: '#b0583a', thatch: '#c0a050', verdigris_copper: '#5aa08a', wicker_weave: '#a87a44', wood_parquet: '#a8743e',
  bricks_beige: '#cdb892', bricks_white: '#ecebe7', bricks_light_blue: '#76aae0', bricks_blue: '#4a6fb8', bricks_maroon: '#924553', bricks_cyan: '#52b3cb', bricks_light_gray: '#c4c6c9', bricks_gray: '#86898d', bricks_yellow: '#d9b84a', bricks_magenta: '#ba55a4', bricks_navy: '#384f83', bricks_brown: '#8f6344', bricks_black: '#44464b', bricks_orange: '#c9743a', bricks_pink: '#e196b2', bricks_bright_red: '#a84a3f', bricks_turquoise: '#3f9f95', bricks_lime: '#b2ce63', bricks_green: '#69a458', bricks_purple: '#906ec4', slate: '#5d6570', asphalt: '#38393d', concrete: '#84878b', cut_sandstone: '#d8c490', pavers: '#8a8680', clay_tiles: '#a24d3e',
  grass_top: '#5fa83a', dirt: '#8a5a36', stone: '#8a8a8a', bedrock: '#3a3a3a', oak_log: '#6b5132', oak_log_top: '#a8864f', oak_leaves: '#3f7d2c', sand: '#d8c890', water: '#2f6fb0', ice_water: '#9ad6f2', rail: '#8a7a60', powered_rail: '#8a6a40', powered_rail_on: '#b08a30', powered_rail_on_diamond: '#4aa8ff', powered_rail_bleu_diamond: '#2a5a9a', train_rail: '#3a3e48', torch: '#e0a030', redstone_torch: '#e02020', redstone_torch_off: '#602020', oak_planks: '#a8864f', tnt_side: '#d03020', tnt_top: '#c03020', tnt_bottom: '#b02818', big_tnt_side: '#e0b020', big_tnt_top: '#d0a018', big_tnt_bottom: '#b08010', cobblestone: '#7a7a7a', mossy_cobblestone: '#6a7a5a', coal_ore: '#707070', crafting_table_top: '#9a6a3a', crafting_table_side: '#8a5a30', crafting_table_front: '#8a5a30', grass_side: '#8a5a36', snow: '#eef6f8', snow_side: '#8a5a36', cactus_side: '#4f8a2c', cactus_top: '#5a9a34', snowy_leaves: '#dfe9ec', glass: '#cfe8ec', furnace_front: '#555555', furnace_front_on: '#7a5a30', furnace_side: '#6a6a6a', furnace_top: '#777777', tnt_200_side: '#2aa830', tnt_200_top: '#239a2a', tnt_200_bottom: '#1f8a26', tnt_1000_side: '#0058b0', tnt_1000_top: '#0050a8', tnt_1000_bottom: '#003a78', gravitron_side: '#1a2030', gravitron_top: '#3cdcff', structure_block: '#2a1218', chest_top: '#a8742a', chest_bottom: '#8a5e22', chest_front: '#9a6a26', chest_side: '#9a6a26', iron_ore: '#8a8a8a', iron_block: '#d8d8d8', voltite_ore: '#8a6a6a', voltite_block: '#c02020', wire_off: '#601010', wire_on: '#ff3a2a', wire_dot_off: '#601010', wire_dot_on: '#ff3a2a', impure_voltite_ore: '#7a8090', impure_wire_off: '#18306a', impure_wire_on: '#7ab4ff', impure_wire_dot_off: '#18306a', impure_wire_dot_on: '#7ab4ff', platinum_ore: '#8a8a8a', platinum_block: '#9ab0bc', tungsten_ore: '#7a7a7a', tungsten_block: '#24252d', fluorite_ore: '#7e8a8e', fluorite_block: '#a8e4d8', crimsonite_ore: '#7a6a6e', crimsonite_block: '#b02a44', physics_top: '#7a5a3a', physics_side: '#7a5a3a', physics_top_on: '#7a5a3a', physics_side_on: '#7a5a3a', basalt: '#3a3a3e', ash: '#a8a8a8', sulfur: '#e0c818', tuff: '#d0c8bc', lava: '#ff6a10', magma: '#4a2414', obsidian: '#1e1630', oak_sapling: '#3f8a2c', big_oak_sapling: '#2f7a24', lamp_off: '#5a4630', lamp_on: '#f0b840', chestnut_log: '#5a4a3a', chestnut_log_top: '#a87a44', chestnut_leaves: '#3a6a28', chestnut_planks: '#b07a44', chestnut_sapling: '#3f7a2c', linden_log: '#6e6252', linden_log_top: '#d8c098', linden_leaves: '#62a03c', linden_planks: '#dcc69c', linden_sapling: '#62a03c', repeater_red: '#8a8a8a', repeater_blue: '#8a8a8a', tall_grass: '#4f9a34', farmland: '#7a5236', farmland_wet: '#4a3022', ...Object.fromEntries(Array.from({ length: 14 }, (_, k) => ['wheat_' + k, k > 9 ? '#c8a848' : '#3a9a2a'])), ...Object.fromEntries(Array.from({ length: 8 }, (_, k) => ['potato_' + k, '#3f8a2c'])), wool_white: '#ecece8', wool_grey: '#8a8a88', propeller_top: '#3a3d45', propeller_side: '#3a3d45', propeller_bottom: '#3a3d45', propeller_top_on: '#c8a040', propeller_side_on: '#c8a040', propeller_bottom_on: '#5a606a', stabilizer_top: '#2a2c33', stabilizer_top_on: '#2a2c33', stabilizer_side: '#5a606a', stabilizer_side_on: '#3a8a50', stabilizer_bottom: '#5a606a', target_top: '#d83a30', target_side: '#e8e6e0', target_bottom: '#e8e6e0', gravel: '#8a8784', steel: '#8c8c8c', dark_steel: '#2e3038', old_steel: '#4a4e58',
  birch_log: '#e8e4dc', birch_log_top: '#d8c08a', birch_leaves: '#7ea84a', birch_planks: '#dcc48e', birch_sapling: '#7ea84a', diorite: '#d4d2d0', polished_diorite: '#dcdad8', diorite_bricks: '#c8c6c4',
  industrial_iron: '#55575c', industrial_iron_copper: '#a8603a', industrial_iron_rusty: '#6a5040',
  cake_side: '#b07840', cake_top: '#d0383e', cake_bottom: '#6a3a1e', spring_top: '#3c7a4a', spring_side: '#8a9098', spring_bottom: '#8a9098', sticky_face: '#5ab03a',
  cmd_imp_front: '#e8b020', cmd_imp_back: '#e8b020', cmd_imp_plain: '#e8b020', cmd_imp_side: '#e8b020', cmd_imp_side_c: '#e8b020', cmd_rep_front: '#8a4ad0', cmd_rep_back: '#8a4ad0', cmd_rep_plain: '#8a4ad0', cmd_rep_side: '#8a4ad0', cmd_rep_side_c: '#8a4ad0', cmd_chn_front: '#d0303a', cmd_chn_back: '#d0303a', cmd_chn_plain: '#d0303a', cmd_chn_side: '#d0303a', cmd_chn_side_c: '#d0303a',
  radio_tx_top: '#3a3e46', radio_rx_top: '#3a3e46', radio_rx_top_on: '#ff3a2a', radio_side: '#8a9098', cart_asm_top: '#3a3e46', cart_asm_side: '#e0b020',
  traveler_hull: '#5a6270', traveler_console: '#2e3440', traveler_console_top: '#2a6a8a', nedrolytium: '#1e1a48',
  wheel_tire: '#24262a', wheel_hub: '#8a9098', car_seat_top: '#a8282e', car_seat_side: '#3a3e46', car_seat_front: '#3a3e46', route_pilot_top: '#14303a', route_pilot_side: '#8a9098', route_pilot_front: '#3a3e46',
  regolith: '#77777a', moon_rock: '#b4b2ae', ochre_sand: '#b46034', red_rock: '#86402a', ice: '#c0e4f4', blue_ice: '#5294cc', nitrogen_ice: '#e8e0d4', tholin: '#522f22', salt: '#e8e6dc', io_sulfur: '#e4a82a', permafrost: '#927262', layered_rock: '#b8925a', ash_rock: '#3e3a36', crack_ice: '#b8c8d0',
  pipe: '#4e6e66', tank_side: '#8a9098', tank_top: '#8a9098', pump_side: '#2e5a8a', pump_top: '#2e5a8a', refinery_side: '#6a5a3a', refinery_top: '#6a5a3a',
  crucible_side: '#9a5a3a', crucible_top: '#9a5a3a', fuel_block: '#2a2a30', fuel_block_top: '#e0b020',
  reactor_side: '#3a3e46', reactor_top: '#3a3e46', reactor_hd_side: '#2a2d33', reactor_hd_top: '#2a2d33', reactor_nv_side: '#2a2448', reactor_nv_top: '#2a2448', engine7_side: '#1a1030', engine7_top: '#1a1030', forge7_side: '#24203a', forge7_top: '#24203a', nozzle_side: '#8a90a0', nozzle_top: '#8a9098', nozzle_bottom: '#1a1a1e', rocket_tank_side: '#e4e2da', rocket_tank_top: '#e4e2da',
  station_core_top: '#3a2266', station_core_side: '#3a3e46', oxygen_top: '#7ad0f0', oxygen_side: '#d8e4ec', gravity_top: '#8a4ae0', gravity_side: '#2a2c33', solar_top: '#1a3a7a', solar_side: '#8a9098', solar_mk2_top: '#1a70b0', solar_mk2_side: '#8a9098', solar_mk3_top: '#3a1a6a', solar_mk3_side: '#2a2c33', battery_hc_top: '#262a34', battery_hc_side: '#2a7ad0', battery_thc_top: '#1e1a2a', battery_thc_side: '#8040d8', lab_top: '#22252b', lab_side: '#dfe6ea', geo_top: '#5a3020', geo_side: '#6a4a3a', geo_bottom: '#e0601a', nuclear_top: '#2a2d33', nuclear_side: '#d8c020', wind_mk2_top: '#d8e4ec', wind_mk2_side: '#5a8ac8', sorter_top: '#3a6a8a', sorter_side: '#4a5058', automate_top: '#2a2d33', automate_side: '#1a3a2a', automate_side_on: '#2a6a3a', drone_port_top: '#e0a020', drone_port_side: '#5a6068', screen_top: '#2a2d33', screen_side: '#1a3050', nuclear_top_hot: '#ff4a20', nuclear_side_hot: '#a84838', central_top: '#3a3e46', central_side: '#1a3a2a', iradio_side: '#5a3a7a', iradio_tx_top: '#8a5ab0', iradio_rx_top: '#5a3a7a', iradio_rx_top_on: '#d090ff', air_purifier_top: '#cfd8de', air_purifier_side: '#e8eaec', water_purifier_top: '#3a8ac8', water_purifier_side: '#6a7a8a', maint_top: '#d06a1a', maint_side: '#d06a1a', fuel_cell_top: '#cfd8de', fuel_cell_side: '#8ab8e0', dock_port_top: '#e0b020', dock_port_side: '#8a9098',
  orbital_store_top: '#5a6068', orbital_store_side: '#5a6068', launcher_top: '#c84a30', launcher_side: '#6a6e76', flight_computer_top: '#2a5a7a', flight_computer_side: '#d8dce2', drone_bay_top: '#2a2d33', drone_bay_side: '#b0883a',
  rocket_tank_adv_side: '#2c3440', rocket_tank_adv_top: '#2c3440', engine_side: '#6a4a34', engine_top: '#6a4a34', engine_bottom: '#1a1a1e',
  beacon_side: '#2a2e3a', beacon_top: '#5ac8ff',
  rebel_loader_top: '#b3242c', rebel_loader_side: '#2a2228',
  cockpit_side: '#d8dce2', cockpit_top: '#6aa0c8', heat_shield_side: '#16171b', heat_shield_top: '#1c1d22', parachute_side: '#f07020', parachute_top: '#f07020', airbrake_side: '#c8ccd2', airbrake_top: '#b8bcc4', balloon_side: '#b0302a', balloon_top: '#b0302a', leg_side: '#8a9098', leg_top: '#8a9098', seat_side: '#d8dce2', seat_top: '#2a5a8a',
  piston_side: '#4a4c52', piston_side_head: '#4a4c52', piston_rod: '#8a8c90', piston_face: '#6a6c72', piston_bottom: '#3a3c42',
  computer_top: '#8a90a0', computer_bottom: '#5a6070', computer_screen: '#2a5a7a', computer_ports: '#8a90a0', computer_vent: '#8a90a0', computer_bays: '#5a6070', computer_circuits: '#1a5a5a', computer_reactor: '#5a6070',
  server_top: '#3a3a3e', server_bottom: '#3a3a3e', server_side_1: '#3a3a3e', server_side_2: '#3a3a3e', server_side_3: '#3a3a3e', server_side_4: '#3a3a3e', server_side_5: '#3a3a3e', server_side_6: '#3a3a3e',
};

function loadImage(src) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function makeCanvas() {
  const c = document.createElement('canvas');
  c.width = c.height = TILE;
  return c;
}

function fromImage(img, name) {
  if (name.startsWith('chest_')) return chestPart(img, name);
  if (name.startsWith('wire_') || name.startsWith('impure_wire_')) return cropOpaque(img);
  if (img.width > 64 && KEEP_ALPHA.has(name)) {
    const c = document.createElement('canvas');
    c.width = c.height = HI;
    const ctx = c.getContext('2d');
    ctx.imageSmoothingQuality = 'high';
    // rails : on garde seulement la hauteur où la voie est pleine (sans la marge vide ni
    // les pointes des hexagones en haut et en bas), sinon il reste un trou entre deux rails
    const [y0, y1] = RAILS.has(name) ? railRows(img) : [0, img.height - 1];
    ctx.drawImage(img, 0, y0, img.width, y1 - y0 + 1, 0, 0, HI, HI);
    c.hexArt = true;
    if (TORCHES.has(name)) c.parts = torchParts(c);
    return c;
  }
  if (img.width > 64) return fromHexArt(img, HOLES.has(name));
  const c = makeCanvas();
  const ctx = c.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(img, 0, 0, TILE, TILE);
  return c;
}

const TORCHES = new Set(['torch', 'redstone_torch', 'redstone_torch_off']);
const RAILS = new Set(['rail', 'powered_rail', 'powered_rail_on', 'powered_rail_on_diamond', 'powered_rail_bleu_diamond', 'train_rail']);

// Rangées de l'image où la voie est pleine : la première et la dernière rangée dessinées
// sont les pointes des hexagones ; on part de là jusqu'à retrouver (presque) autant de
// pixels qu'un peu plus loin, là où les deux rails sont entiers.
function railRows(img) {
  const probe = document.createElement('canvas');
  probe.width = img.width; probe.height = img.height;
  const pctx = probe.getContext('2d', { willReadFrequently: true });
  pctx.drawImage(img, 0, 0);
  const d = pctx.getImageData(0, 0, img.width, img.height).data;
  const rows = new Array(img.height).fill(0);
  for (let y = 0; y < img.height; y++) {
    for (let x = 0; x < img.width; x++) if (d[(y * img.width + x) * 4 + 3] >= 128) rows[y]++;
  }
  let a = rows.findIndex((n) => n > 0), b = rows.length - 1;
  while (b > 0 && !rows[b]) b--;
  if (a < 0 || b - a < 80) return [0, img.height - 1];
  const reach = Math.round((b - a) * 0.04); // (environ une demi-hauteur d'hexagone)
  const top = rows[a + reach], bottom = rows[b - reach];
  while (a < b && rows[a] < top * 0.9) a++;
  while (b > a && rows[b] < bottom * 0.9) b--;
  return [a, b];
}

// Torche : sépare le bâton (étroit, en bas) de la flamme (plus large, en haut), pour le
// modèle 3D (voir drawTorch dans mesher.js). Renvoie { stick, flame } : [x0, y0, x1, y1]
// entre 0 et 1 (y vers le bas). Les deux rectangles sont ensuite bouchés : les bords en
// zigzag des hexagones laisseraient voir à travers la torche.
function torchParts(c) {
  const W = c.width, H = c.height, ctx = c.getContext('2d');
  const img = ctx.getImageData(0, 0, W, H), d = img.data;
  const rx0 = new Int32Array(H).fill(-1), rx1 = new Int32Array(H).fill(-1);
  let y0 = H, y1 = -1;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (d[(y * W + x) * 4 + 3] < 128) continue;
    if (rx0[y] < 0) rx0[y] = x;
    rx1[y] = x;
    if (y < y0) y0 = y; if (y > y1) y1 = y;
  }
  if (y1 < 0) return null;
  // largeur du bâton : le bas de l'image (40 %)
  let sx0 = W, sx1 = -1;
  for (let y = Math.round(y1 - (y1 - y0) * 0.4); y <= y1; y++) {
    if (rx0[y] < 0) continue;
    sx0 = Math.min(sx0, rx0[y]); sx1 = Math.max(sx1, rx1[y]);
  }
  // en remontant : la flamme commence là où une ligne déborde du bâton
  const tol = Math.max(2, (sx1 - sx0) * 0.1);
  let split = y0;
  for (let y = y1; y >= y0; y--) {
    if (rx0[y] >= 0 && (rx0[y] < sx0 - tol || rx1[y] > sx1 + tol)) { split = y + 1; break; }
  }
  let fx0 = W, fx1 = -1;
  for (let y = y0; y < split; y++) {
    if (rx0[y] < 0) continue;
    fx0 = Math.min(fx0, rx0[y]); fx1 = Math.max(fx1, rx1[y]);
  }
  if (fx1 < 0 || split - y0 < 3) split = Math.round(y0 + (y1 - y0) * 0.3), fx0 = sx0, fx1 = sx1;

  // Bouche chaque rectangle : un pixel transparent prend la couleur du plus proche pixel
  // plein de sa ligne (ou, sur une ligne vide, de la ligne d'au-dessous / d'au-dessus).
  const fill = (ax, ay, bx, by) => {
    const rows = [];
    for (let y = ay; y <= by; y++) {
      const full = [];
      for (let x = ax; x <= bx; x++) if (d[(y * W + x) * 4 + 3] >= 128) full.push(x);
      rows.push(full);
    }
    for (let y = ay; y <= by; y++) {
      let src = y, full = rows[y - ay];
      for (let k = 1; !full.length && k <= by - ay; k++) {
        if (y + k <= by && rows[y + k - ay].length) { src = y + k; full = rows[src - ay]; }
        else if (y - k >= ay && rows[y - k - ay].length) { src = y - k; full = rows[src - ay]; }
      }
      if (!full.length) continue;
      let j = 0;
      for (let x = ax; x <= bx; x++) {
        while (j + 1 < full.length && Math.abs(full[j + 1] - x) <= Math.abs(full[j] - x)) j++;
        const o = (y * W + x) * 4;
        if (src === y && d[o + 3] >= 128) continue;
        const s = (src * W + full[j]) * 4;
        d[o] = d[s]; d[o + 1] = d[s + 1]; d[o + 2] = d[s + 2]; d[o + 3] = 255;
      }
    }
  };
  fill(sx0, split, sx1, y1);
  fill(fx0, y0, fx1, split - 1);
  ctx.putImageData(img, 0, 0);
  return {
    stick: [sx0 / W, split / H, (sx1 + 1) / W, (y1 + 1) / H],
    flame: [fx0 / W, y0 / H, (fx1 + 1) / W, split / H],
  };
}

// Fil de voltite : seule la partie dessinée de l'image (bande ou point), étirée sur la case
function cropOpaque(img) {
  const probe = document.createElement('canvas');
  probe.width = img.width; probe.height = img.height;
  const pctx = probe.getContext('2d', { willReadFrequently: true });
  pctx.drawImage(img, 0, 0);
  const d = pctx.getImageData(0, 0, img.width, img.height).data;
  let x0 = img.width, y0 = img.height, x1 = -1, y1 = -1;
  for (let y = 0; y < img.height; y++) for (let x = 0; x < img.width; x++) {
    if (d[(y * img.width + x) * 4 + 3] < 128) continue;
    if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
  }
  const c = document.createElement('canvas');
  c.width = c.height = HI;
  const ctx = c.getContext('2d');
  ctx.imageSmoothingQuality = 'high';
  if (x1 < 0) return c;
  // (les bords en zigzag des hexagones restent transparents : découpés au rendu)
  ctx.drawImage(img, x0, y0, x1 - x0 + 1, y1 - y0 + 1, 0, 0, HI, HI);
  c.hexArt = true;
  return c;
}

// Textures hexagonales dont les trous sont voulus (le verre) : bords en zigzag coupés,
// mais l'intérieur reste transparent
const HOLES = new Set(['glass']);

// Coffre : la planche suit le patron d'un coffre de Minecraft (64 unités de large).
// Couvercle : dessus (28, 0), côtés (0..56, 14) sur 5 de haut ; corps : dessous (14, 19),
// côtés (0..56, 33) sur 10 de haut ; loquet en (0, 0). Les côtés du bloc montrent le
// couvercle au-dessus du corps (la face avant porte le loquet).
function chestPart(img, name) {
  const k = img.width / 64;
  const c = document.createElement('canvas');
  c.width = c.height = HI;
  const ctx = c.getContext('2d');
  ctx.imageSmoothingQuality = 'high';
  ctx.fillStyle = '#3a2a1a'; // les joints sombres entre les planches (bords transparents)
  ctx.fillRect(0, 0, HI, HI);
  // rectangle (u, v, w, h) de la planche, un peu rentré pour éviter les bords en zigzag
  const cut = (u, v, w, h, dx, dy, dw, dh) => {
    const m = 0.35;
    ctx.drawImage(img, (u + m) * k, (v + m) * k, (w - 2 * m) * k, (h - 2 * m) * k, dx, dy, dw, dh);
  };
  if (name === 'chest_top') cut(28, 0, 14, 14, 0, 0, HI, HI);
  else if (name === 'chest_bottom') cut(14, 19, 14, 14, 0, 0, HI, HI);
  else {
    const u = name === 'chest_front' ? 14 : 0;
    const lid = Math.round(HI * 5 / 15);
    cut(u, 14, 14, 5, 0, 0, HI, lid);
    cut(u, 33, 14, 10, 0, lid, HI, HI - lid);
    if (name === 'chest_front') {
      // loquet, à cheval entre le couvercle et le corps
      const w = HI * 0.2, h = HI * 0.26;
      ctx.drawImage(img, 0, 0, 6.5 * k, 4.6 * k, (HI - w) / 2, lid - h * 0.45, w, h);
    }
  }
  c.hexArt = true;
  return c;
}

// Grande texture dessinée en "pixels hexagonaux" (887 x 765) : on retrouve sa grille
// d'hexagones pour couper les bords en zigzag (il ne reste qu'un rectangle plein), on
// bouche les trous (feuilles) avec une teinte sombre de la texture, et on la réduit à une
// case de l'atlas. La grille, ramenée dans la case, sert à composer le côté de l'herbe.
// Plus grand rectangle plein (opaque) d'une image hexagonale : [x, y, largeur, hauteur], ou null
function opaqueRect(img) {
  const W = img.width, H = img.height, c = document.createElement('canvas');
  c.width = W; c.height = H;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(img, 0, 0);
  const d = ctx.getImageData(0, 0, W, H).data, on = (x, y) => d[(y * W + x) * 4 + 3] > 200;
  const L = new Int32Array(H).fill(-1), R = new Int32Array(H).fill(-1);
  let widest = 0;
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) if (on(x, y)) { if (L[y] < 0) L[y] = x; R[y] = x; }
    if (L[y] >= 0) widest = Math.max(widest, R[y] - L[y]);
  }
  // les rangées presque aussi larges que la plus large (pas les pointes du haut et du bas)
  let top = 0, bottom = H - 1;
  while (top < H && !(L[top] >= 0 && R[top] - L[top] >= widest * 0.97)) top++;
  while (bottom > top && !(L[bottom] >= 0 && R[bottom] - L[bottom] >= widest * 0.97)) bottom--;
  let left = 0, right = W - 1;
  for (let y = top; y <= bottom; y++) { left = Math.max(left, L[y]); right = Math.min(right, R[y]); }
  // et les colonnes : sous le premier pixel plein, au-dessus du dernier
  for (let x = left; x <= right; x++) {
    let t = top; while (t < bottom && !on(x, t)) t++;
    let b = bottom; while (b > t && !on(x, b)) b--;
    top = Math.max(top, t); bottom = Math.min(bottom, b);
  }
  const w = right - left - 1, h = bottom - top - 1;
  return w > W * 0.5 && h > H * 0.5 ? [left + 1, top + 1, w, h] : null;
}
// La partie à garder d'une image dessinée en hexagones [sx, sy, sw, sh], et si sa grille a été
// reconnue. Retrouver la grille est long (des milliers d'essais par image) : le résultat est gardé
// d'un lancement à l'autre, avec une empreinte de l'image (une texture changée est refaite)
const RECT_KEY = 'hexacraft.texrects.1';
let rectCache = null, rectDirty = false;
const gridOf = new WeakMap(); // (grille trouvée pendant ce lancement : pas cherchée deux fois)
function fingerprint(img) {
  const c = document.createElement('canvas');
  c.width = c.height = 16;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(img, 0, 0, 16, 16);
  const d = ctx.getImageData(0, 0, 16, 16).data;
  let h = 0x811c9dc5;
  for (let i = 0; i < d.length; i++) h = Math.imul(h ^ d[i], 16777619);
  return (h >>> 0).toString(36);
}
function hexArtRect(img) {
  if (!rectCache) { try { rectCache = JSON.parse(localStorage.getItem(RECT_KEY)) || {}; } catch { rectCache = {}; } }
  const src = img.src || '', at = src.indexOf('/texture/');
  const key = (at >= 0 ? src.slice(at + 9) : src) + '|' + img.width + 'x' + img.height + '|' + fingerprint(img);
  const hit = rectCache[key];
  if (hit) return hit;
  const grid = findHexGrid(img);
  gridOf.set(img, grid);
  let sx = 0, sy = 0, sw = img.width, sh = img.height;
  if (grid) {
    const R = grid.w / Math.sqrt(3);
    let minE = Infinity, minO = Infinity, maxE = -Infinity, maxO = -Infinity, minY = Infinity, maxY = -Infinity;
    for (const c of grid.cells) {
      if (c.row & 1) { minO = Math.min(minO, c.x); maxO = Math.max(maxO, c.x); }
      else { minE = Math.min(minE, c.x); maxE = Math.max(maxE, c.x); }
      minY = Math.min(minY, c.y); maxY = Math.max(maxY, c.y);
    }
    const left = Math.max(minE, minO) - grid.w / 2, right = Math.min(maxE, maxO) + grid.w / 2;
    const top = minY - R / 2, bottom = maxY + R / 2;
    if (right - left > grid.w * 3 && bottom - top > grid.w * 3) {
      sx = Math.ceil(left) + 1; sy = Math.ceil(top) + 1;
      sw = Math.floor(right) - 1 - sx; sh = Math.floor(bottom) - 1 - sy;
    }
  } else {
    // grille pas reconnue (hexagones très nuancés, comme la diorite) : on garde le plus grand
    // rectangle plein de l'image, sans ses bords en dents de scie (sinon les côtés des blocs
    // montrent ces bords, bouchés en sombre)
    const r = opaqueRect(img);
    if (r) [sx, sy, sw, sh] = r;
  }
  rectCache[key] = { r: [sx, sy, sw, sh], g: grid ? 1 : 0 };
  rectDirty = true;
  return rectCache[key];
}
// (à la fin du démarrage : les découpes trouvées, pour la prochaine fois)
function saveRects() {
  if (!rectDirty) return;
  rectDirty = false;
  try { localStorage.setItem(RECT_KEY, JSON.stringify(rectCache)); } catch { /* plein : tant pis */ }
}
function fromHexArt(img, keepHoles = false) {
  const { r: [sx, sy, sw, sh], g: hasGrid } = hexArtRect(img);
  // teinte des trous : la couleur moyenne, assombrie
  const probe = document.createElement('canvas');
  probe.width = probe.height = 32;
  const pctx = probe.getContext('2d', { willReadFrequently: true });
  pctx.drawImage(img, sx, sy, sw, sh, 0, 0, 32, 32);
  const d = pctx.getImageData(0, 0, 32, 32).data;
  let r = 0, g = 0, b = 0, n = 0;
  for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 128) { r += d[i]; g += d[i + 1]; b += d[i + 2]; n++; }
  n ||= 1;
  const c = document.createElement('canvas');
  c.width = c.height = HI;
  const ctx = c.getContext('2d');
  if (!keepHoles) {
    ctx.fillStyle = `rgb(${(r / n) * 0.42 | 0},${(g / n) * 0.42 | 0},${(b / n) * 0.42 | 0})`;
    ctx.fillRect(0, 0, HI, HI);
  }
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, sx, sy, sw, sh, 0, 0, HI, HI);
  c.hexArt = true;
  // un côté de bloc fait 1/√3 de large pour 1 de haut : on n'y montre que la largeur
  // correspondante de la texture, pour que les hexagones gardent leur forme
  c.sideSpan = Math.min(1, sh / (sw * Math.sqrt(3)));
  // la grille, ramenée à la texture : seulement quand on s'en sert (le côté de l'herbe), elle
  // n'est alors cherchée que pour cette image
  if (hasGrid) {
    Object.defineProperty(c, 'hex', {
      configurable: true, enumerable: true,
      get() {
        const grid = gridOf.has(img) ? gridOf.get(img) : findHexGrid(img);
        const kx = HI / sw, ky = HI / sh;
        const hex = grid ? {
          w: grid.w * kx, R: (grid.w / Math.sqrt(3)) * ky,
          cells: grid.cells.map((cell) => ({ col: cell.col, row: cell.row, x: (cell.x - sx) * kx, y: (cell.y - sy) * ky })),
        } : undefined;
        Object.defineProperty(c, 'hex', { value: hex, writable: true, configurable: true, enumerable: true });
        return hex;
      },
    });
  }
  return c;
}

// Côté de l'herbe pour les textures hexagonales : la terre, et en haut une frange d'herbe
// découpée suivant les hexagones (2 ou 3 rangées selon la colonne)
function composeHexGrassSide(dirt, grass) {
  const c = document.createElement('canvas');
  c.width = c.height = HI;
  const ctx = c.getContext('2d');
  ctx.drawImage(dirt, 0, 0, HI, HI);
  const { w, R, cells } = dirt.hex;
  const r0 = Math.min(...cells.map((cell) => cell.row));
  ctx.save();
  ctx.beginPath();
  for (const cell of cells) {
    const depth = 2 + (((cell.col * 7 + 3) % 5) < 2 ? 1 : 0);
    if (cell.row - r0 >= depth) continue;
    for (let i = 0; i < 6; i++) {
      const a = (Math.PI / 180) * (90 + 60 * i);
      const x = cell.x + Math.cos(a) * (w / Math.sqrt(3)) * 1.02, y = cell.y - Math.sin(a) * R * 1.02;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.closePath();
  }
  ctx.rect(0, -HI, HI, HI); // au-dessus du bord : de l'herbe aussi
  ctx.clip();
  ctx.drawImage(grass, 0, 0, HI, HI);
  ctx.restore();
  c.hexArt = true;
  c.sideSpan = dirt.sideSpan;
  return c;
}

// Feuilles enneigées : les feuilles de chêne blanchies (on garde les nuances de chaque
// hexagone, avec une teinte un peu froide, comme de la neige sur le feuillage)
function snowyLeaves(leaves) {
  const c = document.createElement('canvas');
  c.width = leaves.width; c.height = leaves.height;
  const ctx = c.getContext('2d');
  ctx.drawImage(leaves, 0, 0);
  const img = ctx.getImageData(0, 0, c.width, c.height), d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const lum = 0.3 * d[i] + 0.59 * d[i + 1] + 0.11 * d[i + 2];
    const v = Math.min(255, 208 + lum * 0.42); // presque aussi clair que la neige
    d[i] = v * 0.95; d[i + 1] = v * 0.98; d[i + 2] = v;
  }
  ctx.putImageData(img, 0, 0);
  Object.assign(c, { hexArt: leaves.hexArt, hex: leaves.hex, sideSpan: leaves.sideSpan });
  return c;
}

// Inverseur : le dessus du répéteur, sa pierre grise assombrie et bleutée (comme le basalte)
function slateTile(src) {
  const c = document.createElement('canvas');
  c.width = src.width; c.height = src.height;
  const ctx = c.getContext('2d');
  ctx.drawImage(src, 0, 0);
  const img = ctx.getImageData(0, 0, c.width, c.height), d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const mx = Math.max(d[i], d[i + 1], d[i + 2]), mn = Math.min(d[i], d[i + 1], d[i + 2]);
    const lum = 0.3 * d[i] + 0.59 * d[i + 1] + 0.11 * d[i + 2];
    if (mx - mn >= 40 || lum <= 70 || lum >= 200) continue;
    d[i] *= 0.55; d[i + 1] *= 0.55; d[i + 2] = Math.min(255, d[i + 2] * 0.55 + 18);
  }
  ctx.putImageData(img, 0, 0);
  Object.assign(c, { hexArt: src.hexArt, hex: src.hex, sideSpan: src.sideSpan });
  return c;
}

// Répéteur éteint : le dessus allumé, avec ses couleurs (le courant, les plots) assombries ;
// la pierre (grise) ne change pas
function repeaterOff(on) {
  const c = document.createElement('canvas');
  c.width = on.width; c.height = on.height;
  const ctx = c.getContext('2d');
  ctx.drawImage(on, 0, 0);
  const img = ctx.getImageData(0, 0, c.width, c.height), d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const mx = Math.max(d[i], d[i + 1], d[i + 2]), mn = Math.min(d[i], d[i + 1], d[i + 2]);
    const lum = 0.3 * d[i] + 0.59 * d[i + 1] + 0.11 * d[i + 2];
    if (mx - mn < 40 && lum < 185) continue;
    d[i] *= 0.42; d[i + 1] *= 0.42; d[i + 2] *= 0.42;
  }
  ctx.putImageData(img, 0, 0);
  Object.assign(c, { hexArt: on.hexArt, hex: on.hex, sideSpan: on.sideSpan });
  return c;
}

// Image retournée de haut en bas (côtés du piston tourné vers le bas)
// Tournée d'un quart de tour (dir 1 : le haut passe à droite ; -1 : à gauche)
function rot90(src, dir) {
  const c = document.createElement('canvas');
  c.width = src.width; c.height = src.height;
  const ctx = c.getContext('2d');
  ctx.translate(c.width / 2, c.height / 2);
  ctx.rotate(dir * Math.PI / 2);
  ctx.scale(c.height / c.width, c.width / c.height);
  ctx.drawImage(src, -c.width / 2, -c.height / 2);
  Object.assign(c, { hexArt: src.hexArt, sideSpan: src.sideSpan });
  return c;
}
function flipV(src) {
  const c = document.createElement('canvas');
  c.width = src.width; c.height = src.height;
  const ctx = c.getContext('2d');
  ctx.translate(0, c.height);
  ctx.scale(1, -1);
  ctx.drawImage(src, 0, 0);
  Object.assign(c, { hexArt: src.hexArt, sideSpan: src.sideSpan });
  return c;
}

// Terre labourée : la terre assombrie (humide), avec des sillons plus sombres
function farmland(dirt) {
  const c = document.createElement('canvas');
  c.width = dirt.width; c.height = dirt.height;
  const ctx = c.getContext('2d');
  ctx.drawImage(dirt, 0, 0);
  const img = ctx.getImageData(0, 0, c.width, c.height), d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const y = Math.floor(i / 4 / c.width), furrow = Math.floor((y / c.height) * 6) % 2 === 0 ? 0.62 : 0.8;
    d[i] *= furrow * 0.95; d[i + 1] *= furrow * 0.9; d[i + 2] *= furrow * 0.85;
  }
  ctx.putImageData(img, 0, 0);
  Object.assign(c, { hexArt: dirt.hexArt, hex: dirt.hex, sideSpan: dirt.sideSpan });
  return c;
}

// Eau glaciale : l'eau en bleu ciel
function iceWater(water) {
  const c = document.createElement('canvas');
  c.width = water.width; c.height = water.height;
  const ctx = c.getContext('2d');
  ctx.drawImage(water, 0, 0);
  const img = ctx.getImageData(0, 0, c.width, c.height), d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const lum = 0.3 * d[i] + 0.59 * d[i + 1] + 0.11 * d[i + 2];
    const v = Math.min(255, 120 + lum * 0.8);
    d[i] = v * 0.62; d[i + 1] = v * 0.88; d[i + 2] = v;
  }
  ctx.putImageData(img, 0, 0);
  Object.assign(c, { hexArt: water.hexArt, hex: water.hex, sideSpan: water.sideSpan });
  return c;
}

function noiseTile(color) {
  const c = makeCanvas();
  const ctx = c.getContext('2d');
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, TILE, TILE);
  for (let i = 0; i < 60; i++) {
    ctx.fillStyle = Math.random() < 0.5 ? 'rgba(0,0,0,0.15)' : 'rgba(255,255,255,0.1)';
    ctx.fillRect((Math.random() * TILE) | 0, (Math.random() * TILE) | 0, 1, 1);
  }
  return c;
}

// Côté d'herbe : la terre avec une frange d'herbe irrégulière en haut.
function composeGrassSide(dirt, grass) {
  const c = makeCanvas();
  const ctx = c.getContext('2d');
  ctx.drawImage(dirt, 0, 0);
  const fringe = [3, 2, 3, 4, 3, 2, 2, 3, 4, 3, 3, 2, 3, 4, 2, 3];
  for (let x = 0; x < TILE; x++) {
    ctx.drawImage(grass, x, 0, 1, fringe[x], x, 0, 1, fringe[x]);
  }
  return c;
}

// Transforme une texture carrée en texture hexagonale (hexagone pointe en haut,
// inscrit dans la case) : chaque anneau carré de la source devient un anneau
// hexagonal. Les cernes d'un tronc suivent ainsi la forme du bloc.
// planar = true : simple découpe à plat (planches : les lattes restent droites).
// (les nouveaux bois : voir woods.js ; leurs couleurs de secours aussi, et leurs pousses gardent
// leur transparence)
Object.assign(FALLBACK, woodFallback());
for (const w of WOODS) KEEP_ALPHA.add(w.key + '_sapling');
// carottes et tomates : transparentes aussi, et leur couleur de secours
for (let k = 0; k < 21; k++) { KEEP_ALPHA.add('carrots_' + k); FALLBACK['carrots_' + k] = '#3f8a2c'; }
for (let k = 0; k < 4; k++) { KEEP_ALPHA.add('tomatoes_' + k); FALLBACK['tomatoes_' + k] = k === 3 ? '#c84030' : '#3f8a2c'; }
const PLANAR_CAPS = new Set(['oak_planks', 'chestnut_planks', 'linden_planks', 'birch_planks', ...WOODS.map((w) => w.key + '_planks')]);
// textures hexagonales dont les anneaux doivent suivre le bord du bloc
const RING_CAPS = new Set(['oak_log_top', 'chestnut_log_top', 'linden_log_top', 'birch_log_top', 'crafting_table_top', ...WOODS.map((w) => w.key + '_log_top')]);
const FULL_SIDES = new Set(['crafting_table_front', 'crafting_table_side', 'tnt_side', 'big_tnt_side', 'tnt_200_side', 'tnt_1000_side',
  'furnace_front', 'furnace_front_on', 'furnace_side', 'chest_front', 'chest_side', 'coffre_cote', 'coffre_face', 'coffre_double_face', 'coffre_double_dos', 'mb_caisse', 'mb_bibliotheque', 'mb_commode_face', 'mb_commode_cote', 'glass', 'physics_side', 'physics_side_on', 'propeller_side', 'propeller_side_on', 'stabilizer_side', 'stabilizer_side_on', 'target_side',
  // (faces dessinées en entier : cadres, façades, la tige du piston au milieu)
  'industrial_iron', 'industrial_iron_copper', 'industrial_iron_rusty',
  'piston_side', 'piston_side_head', 'piston_side_down', 'piston_side_head_down', 'piston_rod', 'piston_side_l', 'piston_side_r', 'piston_side_head_l', 'piston_side_head_r',
  'computer_screen', 'computer_ports', 'computer_vent', 'computer_bays', 'computer_circuits', 'computer_reactor',
  'server_side_1', 'server_side_2', 'server_side_3', 'server_side_4', 'server_side_5', 'server_side_6',
  'gare_mur', 'gare_fenetre', 'gare_porte', 'gare_panneau', 'gare_horloge', 'gare_lampe']);

// Pour chaque point du dessus hexagonal (CAP x CAP, sur-échantillonné SS x SS), le pixel de la
// source qu'il montre : ne dépend que de la taille de la source, calculé une fois par taille
// (avant, refait pour chacune des milliers de textures au démarrage)
const CAP_SS = 3; // sur-échantillonnage SSxSS par pixel : bords des anneaux lisses
const capMaps = new Map();
function capMap(S, planar) {
  const key = S + (planar ? 'p' : 'r');
  let map = capMaps.get(key);
  if (map) return map;
  const SS = CAP_SS;
  const apothem = Math.sqrt(3) / 4; // hexagone de rayon 0.5 (coin) dans une case de côté 1
  const normals = Array.from({ length: 6 }, (_, k) => [Math.cos((Math.PI / 3) * k), Math.sin((Math.PI / 3) * k)]);
  // index (en pixels) de la source correspondant au point (x, y) de l'hexagone
  const at = (x, y) => {
    if (planar) return Math.min(S - 1, Math.floor((0.5 + y) * S)) * S + Math.min(S - 1, Math.floor((0.5 + x) * S));
    // "rayon hexagonal" : 0 au centre, 1 sur le bord de l'hexagone
    let hr = 0;
    for (const [nx, ny] of normals) hr = Math.max(hr, (x * nx + y * ny) / apothem);
    // même "rayon carré" dans la source, dans la même direction
    const m = Math.max(Math.abs(x), Math.abs(y)) || 1;
    const k = (Math.min(hr, 1) * 0.5) / m;
    const sx = Math.min(S - 1, Math.max(0, Math.floor((0.5 + x * k) * S)));
    const sy = Math.min(S - 1, Math.max(0, Math.floor((0.5 + y * k) * S)));
    return sy * S + sx;
  };
  map = new Int32Array(CAP * CAP * SS * SS);
  let n = 0;
  for (let j = 0; j < CAP; j++) for (let i = 0; i < CAP; i++) {
    for (let sj = 0; sj < SS; sj++) for (let si = 0; si < SS; si++) map[n++] = at((i + (si + 0.5) / SS) / CAP - 0.5, (j + (sj + 0.5) / SS) / CAP - 0.5);
  }
  capMaps.set(key, map);
  return map;
}
function hexCap(src, planar = false) {
  const S = src.width;
  const srcData = src.getContext('2d').getImageData(0, 0, S, S).data;
  const c = document.createElement('canvas');
  c.width = c.height = CAP;
  const ctx = c.getContext('2d');
  const out = ctx.createImageData(CAP, CAP);
  const map = capMap(S, planar), K = CAP_SS * CAP_SS, d = out.data;
  for (let p = 0, n = 0; p < CAP * CAP; p++) {
    let r = 0, g = 0, b = 0, a = 0;
    for (let k = 0; k < K; k++) { const si = map[n++] * 4; r += srcData[si]; g += srcData[si + 1]; b += srcData[si + 2]; a += srcData[si + 3]; }
    const di = p * 4;
    d[di] = r / K; d[di + 1] = g / K; d[di + 2] = b / K; d[di + 3] = a / K;
  }
  ctx.putImageData(out, 0, 0);
  return c;
}

// Masque des saisons (voir seasons.js), aligné sur l'atlas, SEASON_PX points par case : rouge,
// un point de feuillage (vert, sur l'herbe ou les feuilles) ; vert, feuilles d'arbre à feuilles
// caduques ; bleu, un nombre au hasard par point (couleurs d'automne, feuilles qui tombent)
const SEASON_PX = 32;
const GRASSY = new Set(['grass_top', 'grass_side', 'tall_grass']);
const DECIDUOUS = new Set(['oak_leaves', 'chestnut_leaves', 'linden_leaves', 'birch_leaves', ...WOODS.filter((w) => !w.evergreen).map((w) => w.key + '_leaves')]);
function seasonMask(atlas, all, cols, rows) {
  const M = SEASON_PX, step = SLOT / M, w = M * cols;
  const data = new Uint8Array(w * M * rows * 4);
  const ctx = atlas.getContext('2d');
  let seed = 12345;
  const rnd = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) >>> 24);
  all.forEach((name, i) => {
    const base = name.replace(/_cap$/, ''), leaf = DECIDUOUS.has(base);
    if (!leaf && !GRASSY.has(base)) return;
    const c = i % cols, r = Math.floor(i / cols), px = ctx.getImageData(c * SLOT, r * SLOT, SLOT, SLOT).data;
    for (let y = 0; y < M; y++) for (let x = 0; x < M; x++) {
      // (le masque couvre toute la case, bordure comprise : comme l'atlas)
      const k = (Math.floor(y * step + step / 2) * SLOT + Math.floor(x * step + step / 2)) * 4;
      // (la texture est retournée : la rangée 0 de l'atlas est en haut de l'image, en bas de la texture)
      const o = (((rows - 1 - r) * M + (M - 1 - y)) * w + c * M + x) * 4;
      const green = px[k + 3] > 20 && px[k + 1] > px[k] * 1.04 && px[k + 1] > px[k + 2] * 1.04;
      data[o] = green ? 255 : 0;
      data[o + 1] = leaf ? 255 : 0;
      data[o + 2] = rnd();
      data[o + 3] = 255;
    }
  });
  const t = new THREE.DataTexture(data, w, M * rows, THREE.RGBAFormat);
  t.magFilter = t.minFilter = THREE.NearestFilter; // (sans mipmaps : les nombres au hasard se mélangeraient)
  t.needsUpdate = true;
  return t;
}

// onStep(f, texte) : où en est la fabrication (f de 0 à 1), pour la barre de chargement. Le
// travail est long (des milliers de textures) : on rend la main de temps en temps, sinon l'écran
// reste figé et la barre ne bouge pas
export async function buildAtlas(onStep = () => {}) {
  let since = performance.now();
  const breathe = async (f, text) => {
    if (performance.now() - since < 80) return;
    onStep(f, text);
    await new Promise((r) => setTimeout(r, 0));
    since = performance.now();
  };
  const names = Object.keys(FILES);
  let loaded = 0;
  const images = await Promise.all(names.map((n) => loadImage(FILES[n].startsWith('data:') ? FILES[n] : 'texture/' + FILES[n]).then((im) => { loaded++; if (performance.now() - since > 80) { since = performance.now(); onStep(0.1 * loaded / names.length, 'Lecture des textures'); } return im; })));
  const tiles = {};
  for (let i = 0; i < names.length; i++) {
    if (images[i]) tiles[names[i]] = fromImage(images[i], names[i]);
    await breathe(0.1 + 0.3 * i / names.length, 'Préparation des textures');
  }
  for (const n of names) {
    if (tiles[n]) continue;
    if (n === 'grass_side' && tiles.dirt?.hex && tiles.grass_top?.hexArt) tiles[n] = composeHexGrassSide(tiles.dirt, tiles.grass_top);
    else if (n === 'grass_side' && tiles.dirt && tiles.grass_top) tiles[n] = composeGrassSide(tiles.dirt, tiles.grass_top);
    // côté de l'herbe enneigée : la terre avec une frange de neige
    else if (n === 'snow_side' && tiles.dirt?.hex && tiles.snow?.hexArt) tiles[n] = composeHexGrassSide(tiles.dirt, tiles.snow);
    else if (n === 'snow_side' && tiles.dirt && tiles.snow) tiles[n] = composeGrassSide(tiles.dirt, tiles.snow);
    else if (n === 'snowy_leaves' && tiles.oak_leaves) tiles[n] = snowyLeaves(tiles.oak_leaves);
    else if (n === 'ice_water' && tiles.water) tiles[n] = iceWater(tiles.water);
    else if ((n === 'farmland' || n === 'farmland_wet') && tiles.dirt) tiles[n] = farmland(tiles.dirt);
    else tiles[n] = noiseTile(FALLBACK[n]);
  }

  // répéteurs éteints (tirés des allumés) ; inverseurs : les mêmes sur une pierre sombre
  for (const color of ['red', 'blue']) {
    tiles['repeater_' + color + '_off'] = repeaterOff(tiles['repeater_' + color]);
    tiles['inverter_' + color] = slateTile(tiles['repeater_' + color]);
    tiles['inverter_' + color + '_off'] = repeaterOff(tiles['inverter_' + color]);
    names.push('repeater_' + color + '_off', 'inverter_' + color, 'inverter_' + color + '_off');
  }

  // piston tourné vers le bas : ses côtés à l'envers (la tête en bas)
  // (et les flèches des blocs de commande : vers le bas, couchées)
  for (const n of ['piston_side', 'piston_side_head', 'cmd_imp_side', 'cmd_imp_side_c', 'cmd_rep_side', 'cmd_rep_side_c', 'cmd_chn_side', 'cmd_chn_side_c']) {
    tiles[n + '_down'] = flipV(tiles[n]);
    // (piston couché : la tête à gauche ou à droite)
    tiles[n + '_l'] = rot90(tiles[n], -1);
    tiles[n + '_r'] = rot90(tiles[n], 1);
    names.push(n + '_down', n + '_l', n + '_r');
  }

  // Version hexagonale de chaque texture, pour le dessus et le dessous des blocs.
  // (les cernes des troncs suivent l'hexagone ; les planches sont découpées à plat ; les
  // textures déjà dessinées en hexagones aussi, sauf les cernes et le dessus de la table)
  for (let i = 0; i < names.length; i++) {
    const n = names[i];
    const planar = PLANAR_CAPS.has(n) || (tiles[n].hexArt && !RING_CAPS.has(n));
    tiles[n + '_cap'] = hexCap(tiles[n], planar);
    await breathe(0.4 + 0.3 * i / names.length, 'Dessus hexagonaux des blocs');
  }
  // blocs de décoration : redessinés sans raccord d'un bloc à l'autre (voir decortex.js)
  for (let i = 0; i < names.length; i++) {
    const n = names[i];
    if (!isDecorTexture(n) || !images[i]) continue;
    try { const t = decorTextures(n, images[i]); tiles[n] = t.side; tiles[n + '_cap'] = t.cap; } catch (e) { console.warn('texture', n, e); }
    await breathe(0.7 + 0.1 * i / names.length, 'Blocs de décoration');
  }
  // côtés de l'herbe et de la neige (s'ils ne sont pas dessinés) : la terre continue, et sa frange
  const img = (n) => images[names.indexOf(n)];
  for (const [n, top] of [['grass_side', 'grass_top'], ['snow_side', 'snow'], ['dry_grass_side', 'dry_grass'], ['leaf_litter_side', 'leaf_litter']]) {
    if (img(n) || !img('dirt') || !img(top) || !isDecorTexture('dirt')) continue;
    try { tiles[n] = fringeSide(img('dirt'), img(top)); } catch (e) { console.warn('texture', n, e); }
  }

  // Atlas : une case de CELL px par texture (les côtés 16 px sont agrandis sans flou), en
  // grille à peu près carrée (une seule rangée dépasserait la taille maximale d'une texture).
  const all = Object.keys(tiles);
  const cols = Math.ceil(Math.sqrt(all.length)), rows = Math.ceil(all.length / cols);
  const atlas = document.createElement('canvas');
  atlas.width = SLOT * cols;
  atlas.height = SLOT * rows;
  // (en mémoire ordinaire : il est relu plus bas (saisons), et une image aussi grande gardée par la
  // carte graphique la faisait lâcher au démarrage sur les cartes intégrées)
  const ctx = atlas.getContext('2d', { willReadFrequently: true });
  ctx.imageSmoothingEnabled = false;
  // (chaque case est préparée à part avec sa bordure, puis posée : copier l'atlas sur lui-même
  // recopiait à chaque fois toute la grande image)
  const one = document.createElement('canvas');
  one.width = one.height = SLOT;
  const c1 = one.getContext('2d', { willReadFrequently: true });
  c1.imageSmoothingEnabled = false;
  for (let i = 0; i < all.length; i++) {
    const n = all[i];
    await breathe(0.8 + 0.15 * i / all.length, 'Assemblage des textures');
    c1.clearRect(0, 0, SLOT, SLOT);
    c1.drawImage(tiles[n], PAD, PAD, CELL, CELL);
    // la bordure : la première et la dernière colonne, puis rangée, étirées (coins compris)
    c1.drawImage(one, PAD, PAD, 1, CELL, 0, PAD, PAD, CELL);
    c1.drawImage(one, PAD + CELL - 1, PAD, 1, CELL, PAD + CELL, PAD, PAD, CELL);
    c1.drawImage(one, 0, PAD, SLOT, 1, 0, 0, SLOT, PAD);
    c1.drawImage(one, 0, PAD + CELL - 1, SLOT, 1, 0, PAD + CELL, SLOT, PAD);
    ctx.drawImage(one, (i % cols) * SLOT, Math.floor(i / cols) * SLOT);
  }
  saveRects();
  onStep(0.95, 'Couleurs des saisons');
  await new Promise((r) => setTimeout(r, 0));

  const texture = new THREE.CanvasTexture(atlas);
  texture.magFilter = THREE.NearestFilter;
  // Mipmaps : évite le scintillement du sol au loin
  texture.minFilter = THREE.NearestMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.colorSpace = THREE.SRGBColorSpace;

  const W = SLOT * cols, H = SLOT * rows, e = 0.5; // (retrait d'un demi-pixel : on reste dans la texture)
  const ranges = {};
  all.forEach((name, i) => {
    const x0 = (i % cols) * SLOT + PAD, y0 = Math.floor(i / cols) * SLOT + PAD;
    // (v : 0 = bas de l'image, la rangée 0 est en haut)
    ranges[name] = [(x0 + e) / W, (x0 + CELL - e) / W, 1 - (y0 + CELL - e) / H, 1 - (y0 + e) / H];
  });

  return {
    texture,
    tiles,
    seasonMask: seasonMask(atlas, all, cols, rows),
    // largeur de la texture montrée sur un côté de bloc (1 = toute la texture). Les faces
    // de la table de craft sont dessinées comme des faces entières : on les montre en entier.
    sideSpan(name) {
      return FULL_SIDES.has(name) ? 1 : tiles[name]?.sideSpan || 1;
    },
    // (u, v) dans [0,1] de la tuile -> coordonnées dans l'atlas
    uv(name, u, v) {
      const [u0, u1, v0, v1] = ranges[name];
      return [u0 + (u1 - u0) * u, v0 + (v1 - v0) * v];
    },
  };
}
