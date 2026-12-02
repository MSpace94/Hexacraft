// Une vraie galaxie, à sa vraie place vue de la Terre (voir galaxie.js, galaxyCenter) :
//  position : { l, b : longitude et latitude galactiques (degrés), distance : années-lumière depuis la Terre }
//  magnitude : sa magnitude absolue (l'éclat réel : plus c'est négatif, plus elle brille ; Andromède : -21,5)
export default {
  id: "triangle",
  nom: "Galaxie du Triangle",
  actif: true,
  description: "M33, la troisième grande galaxie du Groupe local (après Andromède et la Voie lactée), à 2,73 millions d'années-lumière de la Terre. L'objet le plus lointain qu'on voie à l'œil nu, par une nuit très noire.",
  position: {
    l: 133.61,
    b: -31.33,
    distance: 2730000
  },
  reelle: true,
  magnitude: -18.9,
  type: "spirale",
  rayon: 30000,
  etoiles: 4000,
  bras: 2,
  enroulement: 14,
  epaisseur: 900,
  bulbe: 0.2,
  inclinaison: 55,
  orientation: 94,
  trouNoir: true,
  graine: 103
};
