// Une vraie galaxie, à sa vraie place vue de la Terre (voir galaxie.js, galaxyCenter) :
//  position : { l, b : longitude et latitude galactiques (degrés), distance : années-lumière depuis la Terre }
//  magnitude : sa magnitude absolue (l'éclat réel : plus c'est négatif, plus elle brille ; Andromède : -21,5)
export default {
  id: "bode",
  nom: "Galaxie de Bode",
  actif: true,
  description: "M81, une belle spirale à 11,8 millions d'années-lumière de la Terre, dans la Grande Ourse. Elle tire sur sa voisine, la galaxie du Cigare.",
  position: {
    l: 142.09,
    b: 40.9,
    distance: 11800000
  },
  reelle: true,
  magnitude: -21.1,
  type: "spirale",
  rayon: 45000,
  etoiles: 3000,
  bras: 2,
  enroulement: 14,
  epaisseur: 1350,
  bulbe: 0.2,
  inclinaison: 59,
  orientation: 235,
  trouNoir: true,
  graine: 106
};
