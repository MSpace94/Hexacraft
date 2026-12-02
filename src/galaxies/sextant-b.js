// Une vraie galaxie, à sa vraie place vue de la Terre (voir galaxie.js, galaxyCenter) :
//  position : { l, b : longitude et latitude galactiques (degrés), distance : années-lumière depuis la Terre }
//  magnitude : sa magnitude absolue (l'éclat réel : plus c'est négatif, plus elle brille ; Andromède : -21,5)
export default {
  id: "sextant-b",
  nom: "Sextant B",
  actif: true,
  description: "Une petite galaxie irrégulière à 4,4 millions d'années-lumière de la Terre, la voisine de Sextant A.",
  position: {
    l: 233.2,
    b: 43.78,
    distance: 4400000
  },
  reelle: true,
  magnitude: -14,
  type: "irreguliere",
  rayon: 3000,
  etoiles: 400,
  epaisseur: 90,
  bulbe: 0.05,
  inclinaison: 50,
  orientation: 95,
  trouNoir: false,
  graine: 216
};
