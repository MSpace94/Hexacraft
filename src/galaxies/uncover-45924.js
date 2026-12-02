// Une vraie galaxie, à sa vraie place vue de la Terre (voir galaxie.js, galaxyCenter) :
//  position : { l, b : longitude et latitude galactiques (degrés), distance : années-lumière depuis la Terre }
//  magnitude : sa magnitude absolue (l'éclat réel : plus c'est négatif, plus elle brille ; Andromède : -21,5)
// Très loin : distance, c'est le temps qu'a mis sa lumière pour arriver (on la voit telle qu'elle était,
// jeune) ; sa couleur rougit avec la distance (le décalage vers le rouge, voir galaxie.js, redshiftAt).
// etoilesTrouNoir : des étoiles trou noir au cœur (un « petit point rouge » du télescope James Webb).
export default {
  id: "uncover-45924",
  nom: "UNCOVER-45924",
  actif: true,
  description: "Le plus brillant des « petits points rouges » connus, à 12,3 milliards d'années-lumière (z = 4,5), derrière l'amas de galaxies Abell 2744 : une étoile trou noir au cœur d'une toute petite galaxie, bien plus brillante que toutes ses étoiles. On la voit telle qu'elle était 1,4 milliard d'années après le Big Bang.",
  position: { l: 9, b: -81.2, distance: 12300000000 },
  reelle: true,
  magnitude: -22.3,
  type: "elliptique",
  rayon: 500,
  etoiles: 300,
  epaisseur: 350,
  bulbe: 1,
  inclinaison: 0,
  orientation: 0,
  trouNoir: false,
  etoilesTrouNoir: 1,
  graine: 45924
};
