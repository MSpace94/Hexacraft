// Une vraie galaxie, à sa vraie place vue de la Terre (voir galaxie.js, galaxyCenter) :
//  position : { l, b : longitude et latitude galactiques (degrés), distance : années-lumière depuis la Terre }
//  magnitude : sa magnitude absolue (l'éclat réel : plus c'est négatif, plus elle brille ; Andromède : -21,5)
export default {
  id: "sextant-a",
  nom: "Sextant A",
  actif: true,
  description: "Une petite galaxie carrée, à 4,3 millions d'années-lumière de la Terre, juste au-delà du Groupe local.",
  position: {
    l: 246.15,
    b: 39.88,
    distance: 4300000
  },
  reelle: true,
  magnitude: -14.3,
  type: "irreguliere",
  rayon: 3000,
  etoiles: 400,
  epaisseur: 90,
  bulbe: 0.05,
  inclinaison: 20,
  orientation: 42,
  trouNoir: false,
  graine: 215
};
