// Une vraie galaxie, à sa vraie place vue de la Terre (voir galaxie.js, galaxyCenter) :
//  position : { l, b : longitude et latitude galactiques (degrés), distance : années-lumière depuis la Terre }
//  magnitude : sa magnitude absolue (l'éclat réel : plus c'est négatif, plus elle brille ; Andromède : -21,5)
export default {
  id: "lion-i",
  nom: "Lion I",
  actif: true,
  description: "Une galaxie naine à 820 000 années-lumière de la Terre, tout près de Régulus dans le ciel : la plus lointaine des naines qui tournent autour de la Voie lactée.",
  position: {
    l: 225.99,
    b: 49.11,
    distance: 820000
  },
  reelle: true,
  magnitude: -12,
  type: "elliptique",
  rayon: 2000,
  etoiles: 400,
  epaisseur: 1000,
  bulbe: 1,
  inclinaison: 0,
  orientation: 84,
  trouNoir: false,
  graine: 209
};
