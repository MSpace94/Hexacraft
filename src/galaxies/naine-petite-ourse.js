// Une vraie galaxie, à sa vraie place vue de la Terre (voir galaxie.js, galaxyCenter) :
//  position : { l, b : longitude et latitude galactiques (degrés), distance : années-lumière depuis la Terre }
//  magnitude : sa magnitude absolue (l'éclat réel : plus c'est négatif, plus elle brille ; Andromède : -21,5)
export default {
  id: "naine-petite-ourse",
  nom: "Naine de la Petite Ourse",
  actif: true,
  description: "Une galaxie naine sphéroïdale, satellite de la Voie lactée : quelques millions de vieilles étoiles, presque sans gaz. À 200 000 années-lumière de la Terre.",
  position: {
    l: 104.97,
    b: 44.8,
    distance: 200000
  },
  reelle: true,
  magnitude: -8.8,
  type: "elliptique",
  rayon: 1500,
  etoiles: 200,
  epaisseur: 750,
  bulbe: 1,
  inclinaison: 0,
  orientation: 73,
  trouNoir: false,
  graine: 202
};
