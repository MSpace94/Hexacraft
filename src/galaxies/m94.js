// Une vraie galaxie, à sa vraie place vue de la Terre (voir galaxie.js, galaxyCenter) :
//  position : { l, b : longitude et latitude galactiques (degrés), distance : années-lumière depuis la Terre }
//  magnitude : sa magnitude absolue (l'éclat réel : plus c'est négatif, plus elle brille ; Andromède : -21,5)
export default {
  id: "m94",
  nom: "M94",
  actif: true,
  description: "Une spirale à 16 millions d'années-lumière de la Terre, avec un anneau d'étoiles naissantes autour de son cœur brillant.",
  position: {
    l: 123.36,
    b: 76.01,
    distance: 16000000
  },
  reelle: true,
  magnitude: -20.4,
  type: "spirale",
  rayon: 25000,
  etoiles: 1500,
  bras: 2,
  enroulement: 14,
  epaisseur: 750,
  bulbe: 0.2,
  inclinaison: 35,
  orientation: 212,
  trouNoir: true,
  graine: 225
};
