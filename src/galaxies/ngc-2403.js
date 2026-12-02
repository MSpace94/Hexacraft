// Une vraie galaxie, à sa vraie place vue de la Terre (voir galaxie.js, galaxyCenter) :
//  position : { l, b : longitude et latitude galactiques (degrés), distance : années-lumière depuis la Terre }
//  magnitude : sa magnitude absolue (l'éclat réel : plus c'est négatif, plus elle brille ; Andromède : -21,5)
export default {
  id: "ngc-2403",
  nom: "NGC 2403",
  actif: true,
  description: "Une spirale à 10,4 millions d'années-lumière de la Terre, dans la Girafe, un peu à l'écart du groupe de M81.",
  position: {
    l: 150.57,
    b: 29.19,
    distance: 10400000
  },
  reelle: true,
  magnitude: -19.5,
  type: "spirale",
  rayon: 25000,
  etoiles: 1500,
  bras: 4,
  enroulement: 14,
  epaisseur: 750,
  bulbe: 0.2,
  inclinaison: 60,
  orientation: 0,
  trouNoir: true,
  graine: 221
};
