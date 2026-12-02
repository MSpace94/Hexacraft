// Une vraie galaxie, à sa vraie place vue de la Terre (voir galaxie.js, galaxyCenter) :
//  position : { l, b : longitude et latitude galactiques (degrés), distance : années-lumière depuis la Terre }
//  magnitude : sa magnitude absolue (l'éclat réel : plus c'est négatif, plus elle brille ; Andromède : -21,5)
export default {
  id: "ngc-4945",
  nom: "NGC 4945",
  actif: true,
  description: "Une spirale barrée vue par la tranche, à 12,3 millions d'années-lumière de la Terre, voisine de Centaurus A. Un trou noir actif en son cœur.",
  position: {
    l: 305.27,
    b: 13.34,
    distance: 12300000
  },
  reelle: true,
  magnitude: -20.5,
  type: "barree",
  rayon: 40000,
  etoiles: 1500,
  bras: 2,
  enroulement: 18,
  epaisseur: 1200,
  bulbe: 0.2,
  inclinaison: 85,
  orientation: 106,
  trouNoir: true,
  graine: 223
};
