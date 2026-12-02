// Une vraie galaxie, à sa vraie place vue de la Terre (voir galaxie.js, galaxyCenter) :
//  position : { l, b : longitude et latitude galactiques (degrés), distance : années-lumière depuis la Terre }
//  magnitude : sa magnitude absolue (l'éclat réel : plus c'est négatif, plus elle brille ; Andromède : -21,5)
export default {
  id: "ic-342",
  nom: "IC 342",
  actif: true,
  description: "La « galaxie cachée », à 10,7 millions d'années-lumière de la Terre : une grande spirale vue de face, mais voilée par la poussière de la Voie lactée.",
  position: {
    l: 138.17,
    b: 10.58,
    distance: 10700000
  },
  reelle: true,
  magnitude: -21,
  type: "spirale",
  rayon: 40000,
  etoiles: 2000,
  bras: 4,
  enroulement: 14,
  epaisseur: 1200,
  bulbe: 0.2,
  inclinaison: 30,
  orientation: 53,
  trouNoir: true,
  graine: 222
};
