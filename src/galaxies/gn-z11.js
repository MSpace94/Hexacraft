// Une vraie galaxie, à sa vraie place vue de la Terre (voir galaxie.js, galaxyCenter) :
//  position : { l, b : longitude et latitude galactiques (degrés), distance : années-lumière depuis la Terre }
//  magnitude : sa magnitude absolue (l'éclat réel : plus c'est négatif, plus elle brille ; Andromède : -21,5)
// Très loin : distance, c'est le temps qu'a mis sa lumière pour arriver (on la voit telle qu'elle était,
// jeune) ; sa couleur rougit avec la distance (le décalage vers le rouge, voir galaxie.js, redshiftAt).
// etoilesTrouNoir : des étoiles trou noir au cœur (un « petit point rouge » du télescope James Webb).
export default {
  id: "gn-z11",
  nom: "GN-z11",
  actif: true,
  description: "Une galaxie de l'univers tout jeune, à 13,4 milliards d'années-lumière (z = 10,6), 430 millions d'années après le Big Bang : petite (25 fois moins grande que la Voie lactée) mais déjà pleine d'étoiles neuves, avec un trou noir de 1,6 million de soleils qui avale du gaz en son cœur. Sa lumière n'arrive plus qu'en infrarouge : un point rouge sombre.",
  position: { l: 125.9, b: 54.8, distance: 13400000000 },
  reelle: true,
  magnitude: -21.6,
  type: "irreguliere",
  rayon: 2000,
  etoiles: 800,
  epaisseur: 900,
  bulbe: 0.3,
  inclinaison: 35,
  orientation: 120,
  trouNoir: true,
  graine: 1106
};
