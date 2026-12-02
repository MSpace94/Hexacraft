// Une vraie galaxie, à sa vraie place vue de la Terre (voir galaxie.js, galaxyCenter) :
//  position : { l, b : longitude et latitude galactiques (degrés), distance : années-lumière depuis la Terre }
//  magnitude : sa magnitude absolue (l'éclat réel : plus c'est négatif, plus elle brille ; Andromède : -21,5)
export default {
  id: "ngc-147",
  nom: "NGC 147",
  actif: true,
  description: "Une galaxie naine, satellite d'Andromède, à 2,53 millions d'années-lumière de la Terre : la voisine de NGC 185 dans le ciel.",
  position: {
    l: 119.82,
    b: -14.25,
    distance: 2530000
  },
  reelle: true,
  magnitude: -15.1,
  type: "elliptique",
  rayon: 5000,
  etoiles: 600,
  epaisseur: 2500,
  bulbe: 1,
  inclinaison: 0,
  orientation: 190,
  trouNoir: false,
  graine: 211
};
