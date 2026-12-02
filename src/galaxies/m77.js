// Une vraie galaxie, à sa vraie place vue de la Terre (voir galaxie.js, galaxyCenter) :
//  position : { l, b : longitude et latitude galactiques (degrés), distance : années-lumière depuis la Terre }
//  magnitude : sa magnitude absolue (l'éclat réel : plus c'est négatif, plus elle brille ; Andromède : -21,5)
export default {
  id: "m77",
  nom: "M77",
  actif: true,
  description: "NGC 1068, à 47 millions d'années-lumière de la Terre : une galaxie de Seyfert, au cœur très brillant nourri par un trou noir qui avale du gaz.",
  position: {
    l: 172.1,
    b: -51.93,
    distance: 47000000
  },
  reelle: true,
  magnitude: -21.8,
  type: "barree",
  rayon: 85000,
  etoiles: 2500,
  bras: 2,
  enroulement: 18,
  epaisseur: 2550,
  bulbe: 0.2,
  inclinaison: 30,
  orientation: 170,
  trouNoir: true,
  graine: 231
};
