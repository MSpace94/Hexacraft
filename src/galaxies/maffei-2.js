// Une vraie galaxie, à sa vraie place vue de la Terre (voir galaxie.js, galaxyCenter) :
//  position : { l, b : longitude et latitude galactiques (degrés), distance : années-lumière depuis la Terre }
//  magnitude : sa magnitude absolue (l'éclat réel : plus c'est négatif, plus elle brille ; Andromède : -21,5)
export default {
  id: "maffei-2",
  nom: "Maffei 2",
  actif: true,
  description: "Une spirale barrée voisine de Maffei 1, elle aussi cachée derrière la poussière de la Voie lactée.",
  position: {
    l: 136.5,
    b: -0.33,
    distance: 9800000
  },
  reelle: true,
  magnitude: -20.2,
  type: "barree",
  rayon: 30000,
  etoiles: 1500,
  bras: 2,
  enroulement: 18,
  epaisseur: 900,
  bulbe: 0.2,
  inclinaison: 70,
  orientation: 307,
  trouNoir: true,
  graine: 220
};
