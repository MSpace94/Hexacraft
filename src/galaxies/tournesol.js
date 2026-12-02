// Une vraie galaxie, à sa vraie place vue de la Terre (voir galaxie.js, galaxyCenter) :
//  position : { l, b : longitude et latitude galactiques (degrés), distance : années-lumière depuis la Terre }
//  magnitude : sa magnitude absolue (l'éclat réel : plus c'est négatif, plus elle brille ; Andromède : -21,5)
export default {
  id: "tournesol",
  nom: "Galaxie du Tournesol",
  actif: true,
  description: "M63, à 29,3 millions d'années-lumière de la Terre : une spirale aux bras courts et nombreux, comme les graines d'un tournesol.",
  position: {
    l: 105.98,
    b: 74.29,
    distance: 29300000
  },
  reelle: true,
  magnitude: -21,
  type: "spirale",
  rayon: 49000,
  etoiles: 2000,
  bras: 6,
  enroulement: 14,
  epaisseur: 1470,
  bulbe: 0.2,
  inclinaison: 55,
  orientation: 11,
  trouNoir: true,
  graine: 228
};
