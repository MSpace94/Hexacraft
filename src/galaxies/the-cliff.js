// Une vraie galaxie, à sa vraie place vue de la Terre (voir galaxie.js, galaxyCenter) :
//  position : { l, b : longitude et latitude galactiques (degrés), distance : années-lumière depuis la Terre }
//  magnitude : sa magnitude absolue (l'éclat réel : plus c'est négatif, plus elle brille ; Andromède : -21,5)
// Très loin : distance, c'est le temps qu'a mis sa lumière pour arriver (on la voit telle qu'elle était,
// jeune) ; sa couleur rougit avec la distance (le décalage vers le rouge, voir galaxie.js, redshiftAt).
// etoilesTrouNoir : des étoiles trou noir au cœur (un « petit point rouge » du télescope James Webb).
export default {
  id: "the-cliff",
  nom: "The Cliff",
  actif: true,
  description: "Un « petit point rouge » vu par le télescope James Webb, à 11,9 milliards d'années-lumière (z = 3,5) : presque toute sa lumière vient d'une étoile trou noir, un trou noir géant caché dans une enveloppe de gaz si épaisse qu'elle brille comme une étoile. C'est lui qui a fait comprendre ce qu'étaient les petits points rouges (2025). On le voit tel qu'il était moins de deux milliards d'années après le Big Bang.",
  position: { l: 169.9, b: -59.9, distance: 11900000000 },
  reelle: true,
  magnitude: -21.5,
  type: "elliptique",
  rayon: 600,
  etoiles: 300,
  epaisseur: 400,
  bulbe: 1,
  inclinaison: 0,
  orientation: 0,
  trouNoir: false,
  etoilesTrouNoir: 1,
  graine: 3548
};
