// Une vraie galaxie, à sa vraie place vue de la Terre (voir galaxie.js, galaxyCenter) :
//  position : { l, b : longitude et latitude galactiques (degrés), distance : années-lumière depuis la Terre }
//  magnitude : sa magnitude absolue (l'éclat réel : plus c'est négatif, plus elle brille ; Andromède : -21,5)
export default {
  id: "ngc-891",
  nom: "NGC 891",
  actif: true,
  description: "Une spirale vue exactement par la tranche, à 30 millions d'années-lumière de la Terre, coupée en deux par sa poussière : la Voie lactée vue de loin doit lui ressembler.",
  position: {
    l: 140.38,
    b: -17.42,
    distance: 30000000
  },
  reelle: true,
  magnitude: -20.9,
  type: "spirale",
  rayon: 50000,
  etoiles: 2000,
  bras: 2,
  enroulement: 14,
  epaisseur: 1500,
  bulbe: 0.2,
  inclinaison: 89,
  orientation: 64,
  trouNoir: true,
  graine: 229
};
