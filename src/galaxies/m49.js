// Une vraie galaxie, à sa vraie place vue de la Terre (voir galaxie.js, galaxyCenter) :
//  position : { l, b : longitude et latitude galactiques (degrés), distance : années-lumière depuis la Terre }
//  magnitude : sa magnitude absolue (l'éclat réel : plus c'est négatif, plus elle brille ; Andromède : -21,5)
export default {
  id: "m49",
  nom: "M49",
  actif: true,
  description: "La galaxie la plus brillante de l'amas de la Vierge, à 56 millions d'années-lumière de la Terre : une géante elliptique.",
  position: {
    l: 286.92,
    b: 70.2,
    distance: 56000000
  },
  reelle: true,
  magnitude: -22.9,
  type: "elliptique",
  rayon: 80000,
  etoiles: 2500,
  epaisseur: 40000,
  bulbe: 1,
  inclinaison: 0,
  orientation: 276,
  trouNoir: true,
  graine: 233
};
