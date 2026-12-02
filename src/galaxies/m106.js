// Une vraie galaxie, à sa vraie place vue de la Terre (voir galaxie.js, galaxyCenter) :
//  position : { l, b : longitude et latitude galactiques (degrés), distance : années-lumière depuis la Terre }
//  magnitude : sa magnitude absolue (l'éclat réel : plus c'est négatif, plus elle brille ; Andromède : -21,5)
export default {
  id: "m106",
  nom: "M106",
  actif: true,
  description: "NGC 4258, à 23,7 millions d'années-lumière de la Terre : le gaz qui tourne autour de son trou noir central a servi à mesurer très précisément sa distance.",
  position: {
    l: 138.32,
    b: 68.84,
    distance: 23700000
  },
  reelle: true,
  magnitude: -21.2,
  type: "spirale",
  rayon: 68000,
  etoiles: 2000,
  bras: 2,
  enroulement: 14,
  epaisseur: 2040,
  bulbe: 0.2,
  inclinaison: 70,
  orientation: 318,
  trouNoir: true,
  graine: 227
};
