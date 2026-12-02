// Une vraie galaxie, à sa vraie place vue de la Terre (voir galaxie.js, galaxyCenter) :
//  position : { l, b : longitude et latitude galactiques (degrés), distance : années-lumière depuis la Terre }
//  magnitude : sa magnitude absolue (l'éclat réel : plus c'est négatif, plus elle brille ; Andromède : -21,5)
export default {
  id: "maffei-1",
  nom: "Maffei 1",
  actif: true,
  description: "Une grande elliptique à 9,8 millions d'années-lumière de la Terre, cachée derrière le disque de la Voie lactée : on ne l'a découverte qu'en 1968, dans l'infrarouge.",
  position: {
    l: 135.86,
    b: -0.55,
    distance: 9800000
  },
  reelle: true,
  magnitude: -20.8,
  type: "elliptique",
  rayon: 35000,
  etoiles: 1500,
  epaisseur: 17500,
  bulbe: 1,
  inclinaison: 0,
  orientation: 254,
  trouNoir: true,
  graine: 219
};
