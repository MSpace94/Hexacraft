// Une vraie galaxie, à sa vraie place vue de la Terre (voir galaxie.js, galaxyCenter) :
//  position : { l, b : longitude et latitude galactiques (degrés), distance : années-lumière depuis la Terre }
//  magnitude : sa magnitude absolue (l'éclat réel : plus c'est négatif, plus elle brille ; Andromède : -21,5)
export default {
  id: "ngc-55",
  nom: "NGC 55",
  actif: true,
  description: "Une galaxie barrée vue par la tranche, à 6,5 millions d'années-lumière de la Terre, dans le groupe du Sculpteur.",
  position: {
    l: 332.7,
    b: -75.7,
    distance: 6500000
  },
  reelle: true,
  magnitude: -18.5,
  type: "barree",
  rayon: 35000,
  etoiles: 1500,
  bras: 2,
  enroulement: 18,
  epaisseur: 1050,
  bulbe: 0.2,
  inclinaison: 82,
  orientation: 201,
  trouNoir: true,
  graine: 218
};
