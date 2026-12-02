// Une vraie galaxie, à sa vraie place vue de la Terre (voir galaxie.js, galaxyCenter) :
//  position : { l, b : longitude et latitude galactiques (degrés), distance : années-lumière depuis la Terre }
//  magnitude : sa magnitude absolue (l'éclat réel : plus c'est négatif, plus elle brille ; Andromède : -21,5)
// Très loin : distance, c'est le temps qu'a mis sa lumière pour arriver (on la voit telle qu'elle était,
// jeune) ; sa couleur rougit avec la distance (le décalage vers le rouge, voir galaxie.js, redshiftAt).
// etoilesTrouNoir : des étoiles trou noir au cœur (un « petit point rouge » du télescope James Webb).
export default {
  id: "3c-273",
  nom: "3C 273",
  actif: true,
  description: "Le premier quasar découvert (1963), à 2,4 milliards d'années-lumière : un trou noir de près d'un milliard de soleils qui avale du gaz au cœur d'une galaxie elliptique, et brille comme des milliers de galaxies. On le voit tel qu'il était il y a 2,4 milliards d'années ; sa lumière arrive un peu rougie (décalage vers le rouge z = 0,16).",
  position: { l: 289.95, b: 64.36, distance: 2400000000 },
  reelle: true,
  magnitude: -26.7,
  type: "elliptique",
  rayon: 60000,
  etoiles: 1500,
  epaisseur: 30000,
  bulbe: 1,
  inclinaison: 0,
  orientation: 40,
  trouNoir: true,
  graine: 273
};
