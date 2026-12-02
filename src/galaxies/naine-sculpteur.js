// Une vraie galaxie, à sa vraie place vue de la Terre (voir galaxie.js, galaxyCenter) :
//  position : { l, b : longitude et latitude galactiques (degrés), distance : années-lumière depuis la Terre }
//  magnitude : sa magnitude absolue (l'éclat réel : plus c'est négatif, plus elle brille ; Andromède : -21,5)
export default {
  id: "naine-sculpteur",
  nom: "Naine du Sculpteur",
  actif: true,
  description: "Une galaxie naine sphéroïdale, satellite de la Voie lactée : quelques millions de vieilles étoiles, presque sans gaz. À 290 000 années-lumière de la Terre, la première découverte (Shapley, 1937).",
  position: {
    l: 287.53,
    b: -83.16,
    distance: 290000
  },
  reelle: true,
  magnitude: -11.1,
  type: "elliptique",
  rayon: 2000,
  etoiles: 300,
  epaisseur: 1000,
  bulbe: 1,
  inclinaison: 0,
  orientation: 179,
  trouNoir: false,
  graine: 204
};
