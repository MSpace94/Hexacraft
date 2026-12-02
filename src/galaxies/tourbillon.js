// Une vraie galaxie, à sa vraie place vue de la Terre (voir galaxie.js, galaxyCenter) :
//  position : { l, b : longitude et latitude galactiques (degrés), distance : années-lumière depuis la Terre }
//  magnitude : sa magnitude absolue (l'éclat réel : plus c'est négatif, plus elle brille ; Andromède : -21,5)
export default {
  id: "tourbillon",
  nom: "Galaxie du Tourbillon",
  actif: true,
  description: "M51, à 31 millions d'années-lumière de la Terre, vue de face : la première galaxie où l'on a vu des bras spiraux (Lord Rosse, 1845). Une petite galaxie, NGC 5195, s'accroche au bout d'un de ses bras.",
  position: {
    l: 104.85,
    b: 68.56,
    distance: 31000000
  },
  reelle: true,
  magnitude: -21.4,
  type: "spirale",
  rayon: 38000,
  etoiles: 2500,
  bras: 2,
  enroulement: 14,
  epaisseur: 1140,
  bulbe: 0.2,
  inclinaison: 20,
  orientation: 329,
  trouNoir: true,
  graine: 108
};
