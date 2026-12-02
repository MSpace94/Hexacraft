// Une vraie galaxie, à sa vraie place vue de la Terre (voir galaxie.js, galaxyCenter) :
//  position : { l, b : longitude et latitude galactiques (degrés), distance : années-lumière depuis la Terre }
//  magnitude : sa magnitude absolue (l'éclat réel : plus c'est négatif, plus elle brille ; Andromède : -21,5)
// Très loin : distance, c'est le temps qu'a mis sa lumière pour arriver (on la voit telle qu'elle était,
// jeune) ; sa couleur rougit avec la distance (le décalage vers le rouge, voir galaxie.js, redshiftAt).
// etoilesTrouNoir : des étoiles trou noir au cœur (un « petit point rouge » du télescope James Webb).
export default {
  id: "jades-gs-z14-0",
  nom: "JADES-GS-z14-0",
  actif: true,
  description: "La galaxie la plus lointaine confirmée en 2024, à 13,5 milliards d'années-lumière (z = 14,3) : on la voit telle qu'elle était 290 millions d'années seulement après le Big Bang, déjà grande de 1 600 années-lumière et riche en oxygène. Sa lumière a voyagé presque tout l'âge de l'univers ; partie ultraviolette, elle arrive en infrarouge lointain.",
  position: { l: 223.6, b: -54.4, distance: 13500000000 },
  reelle: true,
  magnitude: -20.8,
  type: "irreguliere",
  rayon: 1600,
  etoiles: 500,
  epaisseur: 700,
  bulbe: 0.3,
  inclinaison: 50,
  orientation: 200,
  trouNoir: false,
  graine: 1432
};
