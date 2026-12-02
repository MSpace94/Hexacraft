// Une vraie galaxie, à sa vraie place vue de la Terre (voir galaxie.js, galaxyCenter) :
//  position : { l, b : longitude et latitude galactiques (degrés), distance : années-lumière depuis la Terre }
//  magnitude : sa magnitude absolue (l'éclat réel : plus c'est négatif, plus elle brille ; Andromède : -21,5)
export default {
  id: "m100",
  nom: "M100",
  actif: true,
  description: "Une grande spirale vue de face dans l'amas de la Vierge, à 55 millions d'années-lumière de la Terre.",
  position: {
    l: 271.14,
    b: 76.9,
    distance: 55000000
  },
  reelle: true,
  magnitude: -22.1,
  type: "spirale",
  rayon: 53000,
  etoiles: 2500,
  bras: 2,
  enroulement: 14,
  epaisseur: 1590,
  bulbe: 0.2,
  inclinaison: 30,
  orientation: 223,
  trouNoir: true,
  graine: 232
};
