// Une vraie galaxie, à sa vraie place vue de la Terre (voir galaxie.js, galaxyCenter) :
//  position : { l, b : longitude et latitude galactiques (degrés), distance : années-lumière depuis la Terre }
//  magnitude : sa magnitude absolue (l'éclat réel : plus c'est négatif, plus elle brille ; Andromède : -21,5)
export default {
  id: "oeil-noir",
  nom: "Galaxie de l'Œil noir",
  actif: true,
  description: "M64, à 17,3 millions d'années-lumière de la Terre : une bande de poussière sombre devant son centre, comme un œil au beurre noir. Son gaz extérieur tourne dans l'autre sens que ses étoiles.",
  position: {
    l: 315.68,
    b: 84.42,
    distance: 17300000
  },
  reelle: true,
  magnitude: -20.6,
  type: "spirale",
  rayon: 27000,
  etoiles: 1500,
  bras: 2,
  enroulement: 14,
  epaisseur: 810,
  bulbe: 0.2,
  inclinaison: 60,
  orientation: 265,
  trouNoir: true,
  graine: 226
};
