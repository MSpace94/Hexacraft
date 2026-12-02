// Une vraie galaxie, à sa vraie place vue de la Terre (voir galaxie.js, galaxyCenter) :
//  position : { l, b : longitude et latitude galactiques (degrés), distance : années-lumière depuis la Terre }
//  magnitude : sa magnitude absolue (l'éclat réel : plus c'est négatif, plus elle brille ; Andromède : -21,5)
export default {
  id: "moulinet",
  nom: "Galaxie du Moulinet",
  actif: true,
  description: "M101, à 20,9 millions d'années-lumière de la Terre : une immense spirale vue de face, presque deux fois plus large que la Voie lactée.",
  position: {
    l: 102.04,
    b: 59.77,
    distance: 20900000
  },
  reelle: true,
  magnitude: -21.6,
  type: "spirale",
  rayon: 85000,
  etoiles: 3000,
  bras: 4,
  enroulement: 14,
  epaisseur: 2550,
  bulbe: 0.2,
  inclinaison: 18,
  orientation: 16,
  trouNoir: true,
  graine: 109
};
