// Une vraie galaxie, à sa vraie place vue de la Terre (voir galaxie.js, galaxyCenter) :
//  position : { l, b : longitude et latitude galactiques (degrés), distance : années-lumière depuis la Terre }
//  magnitude : sa magnitude absolue (l'éclat réel : plus c'est négatif, plus elle brille ; Andromède : -21,5)
export default {
  id: "sombrero",
  nom: "Galaxie du Sombrero",
  actif: true,
  description: "M104, à 31 millions d'années-lumière de la Terre, vue presque par la tranche : un gros bulbe lumineux coupé par une bande de poussière, comme un chapeau. Un trou noir d'un milliard de soleils en son centre.",
  position: {
    l: 298.46,
    b: 28.97,
    distance: 31100000
  },
  reelle: true,
  magnitude: -22.2,
  type: "lenticulaire",
  rayon: 25000,
  etoiles: 2500,
  epaisseur: 750,
  bulbe: 0.55,
  inclinaison: 84,
  orientation: 63,
  trouNoir: true,
  graine: 110
};
