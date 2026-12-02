// Une vraie galaxie, à sa vraie place vue de la Terre (voir galaxie.js, galaxyCenter) :
//  position : { l, b : longitude et latitude galactiques (degrés), distance : années-lumière depuis la Terre }
//  magnitude : sa magnitude absolue (l'éclat réel : plus c'est négatif, plus elle brille ; Andromède : -21,5)
export default {
  id: "petit-nuage-magellan",
  nom: "Petit Nuage de Magellan",
  actif: true,
  description: "La petite sœur du Grand Nuage, à 200 000 années-lumière de la Terre : une galaxie naine, déchirée peu à peu par la Voie lactée.",
  position: {
    l: 302.81,
    b: -44.33,
    distance: 200000
  },
  reelle: true,
  magnitude: -16.8,
  type: "irreguliere",
  rayon: 3500,
  etoiles: 1500,
  epaisseur: 105,
  bulbe: 0.05,
  inclinaison: 60,
  orientation: 47,
  trouNoir: false,
  graine: 102
};
