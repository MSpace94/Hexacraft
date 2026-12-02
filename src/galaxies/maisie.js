// Une vraie galaxie, à sa vraie place vue de la Terre (voir galaxie.js, galaxyCenter) :
//  position : { l, b : longitude et latitude galactiques (degrés), distance : années-lumière depuis la Terre }
//  magnitude : sa magnitude absolue (l'éclat réel : plus c'est négatif, plus elle brille ; Andromède : -21,5)
// Très loin : distance, c'est le temps qu'a mis sa lumière pour arriver (on la voit telle qu'elle était,
// jeune) ; sa couleur rougit avec la distance (le décalage vers le rouge, voir galaxie.js, redshiftAt).
// etoilesTrouNoir : des étoiles trou noir au cœur (un « petit point rouge » du télescope James Webb).
export default {
  id: "maisie",
  nom: "Galaxie de Maisie",
  actif: true,
  description: "Une des premières galaxies trouvées par le télescope James Webb (2022), à 13,4 milliards d'années-lumière (z = 11,4) : une petite galaxie de jeunes étoiles bleues, 390 millions d'années après le Big Bang. Sa lumière, partie bleue et ultraviolette, arrive si étirée qu'elle n'est plus qu'infrarouge : à l'œil, elle n'est qu'une lueur rouge sombre.",
  position: { l: 96.4, b: 60, distance: 13400000000 },
  reelle: true,
  magnitude: -20.3,
  type: "irreguliere",
  rayon: 1500,
  etoiles: 500,
  epaisseur: 800,
  bulbe: 0.3,
  inclinaison: 20,
  orientation: 60,
  trouNoir: false,
  graine: 114
};
