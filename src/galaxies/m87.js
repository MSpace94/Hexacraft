// Une vraie galaxie, à sa vraie place vue de la Terre (voir galaxie.js, galaxyCenter) :
//  position : { l, b : longitude et latitude galactiques (degrés), distance : années-lumière depuis la Terre }
//  magnitude : sa magnitude absolue (l'éclat réel : plus c'est négatif, plus elle brille ; Andromède : -21,5)
export default {
  id: "m87",
  nom: "M87 (Virgo A)",
  actif: true,
  description: "La géante du cœur de l'amas de la Vierge, à 53,5 millions d'années-lumière de la Terre : des milliers de milliards d'étoiles en boule. Son trou noir central (6,5 milliards de soleils) est le premier jamais photographié (2019). Un jet de matière en sort, long de 5 000 années-lumière.",
  position: {
    l: 283.78,
    b: 74.49,
    distance: 53500000
  },
  reelle: true,
  magnitude: -22.6,
  type: "elliptique",
  rayon: 60000,
  etoiles: 3000,
  epaisseur: 30000,
  bulbe: 1,
  inclinaison: 0,
  orientation: 110,
  trouNoir: true,
  graine: 111
};
