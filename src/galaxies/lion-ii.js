// Une vraie galaxie, à sa vraie place vue de la Terre (voir galaxie.js, galaxyCenter) :
//  position : { l, b : longitude et latitude galactiques (degrés), distance : années-lumière depuis la Terre }
//  magnitude : sa magnitude absolue (l'éclat réel : plus c'est négatif, plus elle brille ; Andromède : -21,5)
export default {
  id: "lion-ii",
  nom: "Lion II",
  actif: true,
  description: "Une galaxie naine à 690 000 années-lumière de la Terre, dans la constellation du Lion.",
  position: {
    l: 220.17,
    b: 67.23,
    distance: 690000
  },
  reelle: true,
  magnitude: -9.8,
  type: "elliptique",
  rayon: 1000,
  etoiles: 200,
  epaisseur: 500,
  bulbe: 1,
  inclinaison: 0,
  orientation: 31,
  trouNoir: false,
  graine: 208
};
