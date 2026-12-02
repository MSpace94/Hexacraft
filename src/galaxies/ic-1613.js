// Une vraie galaxie, à sa vraie place vue de la Terre (voir galaxie.js, galaxyCenter) :
//  position : { l, b : longitude et latitude galactiques (degrés), distance : années-lumière depuis la Terre }
//  magnitude : sa magnitude absolue (l'éclat réel : plus c'est négatif, plus elle brille ; Andromède : -21,5)
export default {
  id: "ic-1613",
  nom: "IC 1613",
  actif: true,
  description: "Une galaxie naine du Groupe local, à 2,38 millions d'années-lumière de la Terre : presque sans poussière, on y voit loin.",
  position: {
    l: 129.74,
    b: -60.58,
    distance: 2380000
  },
  reelle: true,
  magnitude: -15.2,
  type: "irreguliere",
  rayon: 5000,
  etoiles: 600,
  epaisseur: 150,
  bulbe: 0.05,
  inclinaison: 40,
  orientation: 188,
  trouNoir: false,
  graine: 105
};
