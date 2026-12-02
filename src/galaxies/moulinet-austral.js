// Une vraie galaxie, à sa vraie place vue de la Terre (voir galaxie.js, galaxyCenter) :
//  position : { l, b : longitude et latitude galactiques (degrés), distance : années-lumière depuis la Terre }
//  magnitude : sa magnitude absolue (l'éclat réel : plus c'est négatif, plus elle brille ; Andromède : -21,5)
export default {
  id: "moulinet-austral",
  nom: "Moulinet austral",
  actif: true,
  description: "M83, à 15,2 millions d'années-lumière de la Terre : une spirale barrée vue de face, où l'on a vu exploser six supernovae en un siècle.",
  position: {
    l: 314.58,
    b: 31.97,
    distance: 15200000
  },
  reelle: true,
  magnitude: -20.9,
  type: "barree",
  rayon: 27000,
  etoiles: 2500,
  bras: 2,
  enroulement: 18,
  epaisseur: 810,
  bulbe: 0.2,
  inclinaison: 25,
  orientation: 159,
  trouNoir: true,
  graine: 224
};
