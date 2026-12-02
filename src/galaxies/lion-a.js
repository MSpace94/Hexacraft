// Une vraie galaxie, à sa vraie place vue de la Terre (voir galaxie.js, galaxyCenter) :
//  position : { l, b : longitude et latitude galactiques (degrés), distance : années-lumière depuis la Terre }
//  magnitude : sa magnitude absolue (l'éclat réel : plus c'est négatif, plus elle brille ; Andromède : -21,5)
export default {
  id: "lion-a",
  nom: "Lion A",
  actif: true,
  description: "Une petite galaxie à 2,6 millions d'années-lumière de la Terre, faite d'étoiles presque toutes jeunes.",
  position: {
    l: 196.9,
    b: 52.4,
    distance: 2600000
  },
  reelle: true,
  magnitude: -12.1,
  type: "irreguliere",
  rayon: 2000,
  etoiles: 300,
  epaisseur: 60,
  bulbe: 0.05,
  inclinaison: 40,
  orientation: 296,
  trouNoir: false,
  graine: 213
};
