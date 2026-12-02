// Une vraie galaxie, à sa vraie place vue de la Terre (voir galaxie.js, galaxyCenter) :
//  position : { l, b : longitude et latitude galactiques (degrés), distance : années-lumière depuis la Terre }
//  magnitude : sa magnitude absolue (l'éclat réel : plus c'est négatif, plus elle brille ; Andromède : -21,5)
export default {
  id: "naine-fourneau",
  nom: "Naine du Fourneau",
  actif: true,
  description: "Une galaxie naine sphéroïdale, satellite de la Voie lactée : quelques millions de vieilles étoiles, presque sans gaz. À 460 000 années-lumière de la Terre, la plus brillante d'entre elles, avec six amas globulaires.",
  position: {
    l: 237.1,
    b: -65.65,
    distance: 460000
  },
  reelle: true,
  magnitude: -13.4,
  type: "elliptique",
  rayon: 3000,
  etoiles: 600,
  epaisseur: 1500,
  bulbe: 1,
  inclinaison: 0,
  orientation: 338,
  trouNoir: false,
  graine: 207
};
