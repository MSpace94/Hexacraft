// Une vraie galaxie, à sa vraie place vue de la Terre (voir galaxie.js, galaxyCenter) :
//  position : { l, b : longitude et latitude galactiques (degrés), distance : années-lumière depuis la Terre }
//  magnitude : sa magnitude absolue (l'éclat réel : plus c'est négatif, plus elle brille ; Andromède : -21,5)
export default {
  id: "barnard",
  nom: "Galaxie de Barnard",
  actif: true,
  description: "NGC 6822, une galaxie naine du Groupe local, à 1,63 million d'années-lumière de la Terre, pleine de nuages roses où naissent des étoiles.",
  position: {
    l: 25.34,
    b: -18.4,
    distance: 1630000
  },
  reelle: true,
  magnitude: -15.2,
  type: "irreguliere",
  rayon: 3500,
  etoiles: 600,
  epaisseur: 105,
  bulbe: 0.05,
  inclinaison: 30,
  orientation: 141,
  trouNoir: false,
  graine: 104
};
