// Une vraie galaxie, à sa vraie place vue de la Terre (voir galaxie.js, galaxyCenter) :
//  position : { l, b : longitude et latitude galactiques (degrés), distance : années-lumière depuis la Terre }
//  magnitude : sa magnitude absolue (l'éclat réel : plus c'est négatif, plus elle brille ; Andromède : -21,5)
export default {
  id: "m66",
  nom: "M66",
  actif: true,
  description: "Une spirale du Triplet du Lion, à 36 millions d'années-lumière de la Terre, tordue par ses deux voisines.",
  position: {
    l: 241.98,
    b: 64.42,
    distance: 36000000
  },
  reelle: true,
  magnitude: -21.5,
  type: "barree",
  rayon: 47000,
  etoiles: 2000,
  bras: 2,
  enroulement: 18,
  epaisseur: 1410,
  bulbe: 0.2,
  inclinaison: 65,
  orientation: 117,
  trouNoir: true,
  graine: 230
};
