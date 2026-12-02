// Une vraie galaxie, à sa vraie place vue de la Terre (voir galaxie.js, galaxyCenter) :
//  position : { l, b : longitude et latitude galactiques (degrés), distance : années-lumière depuis la Terre }
//  magnitude : sa magnitude absolue (l'éclat réel : plus c'est négatif, plus elle brille ; Andromède : -21,5)
export default {
  id: "ngc-300",
  nom: "NGC 300",
  actif: true,
  description: "Une spirale du groupe du Sculpteur, à 6,1 millions d'années-lumière de la Terre, très semblable à la galaxie du Triangle.",
  position: {
    l: 299.2,
    b: -79.4,
    distance: 6100000
  },
  reelle: true,
  magnitude: -18.6,
  type: "spirale",
  rayon: 30000,
  etoiles: 1500,
  bras: 2,
  enroulement: 14,
  epaisseur: 900,
  bulbe: 0.2,
  inclinaison: 40,
  orientation: 148,
  trouNoir: true,
  graine: 217
};
