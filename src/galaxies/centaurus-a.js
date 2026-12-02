// Une vraie galaxie, à sa vraie place vue de la Terre (voir galaxie.js, galaxyCenter) :
//  position : { l, b : longitude et latitude galactiques (degrés), distance : années-lumière depuis la Terre }
//  magnitude : sa magnitude absolue (l'éclat réel : plus c'est négatif, plus elle brille ; Andromède : -21,5)
export default {
  id: "centaurus-a",
  nom: "Centaurus A",
  actif: true,
  description: "NGC 5128, à 12,4 millions d'années-lumière de la Terre : une galaxie elliptique qui a avalé une spirale (sa bande de poussière). Une des sources radio les plus fortes du ciel.",
  position: {
    l: 309.52,
    b: 19.42,
    distance: 12400000
  },
  reelle: true,
  magnitude: -21,
  type: "elliptique",
  rayon: 30000,
  etoiles: 2000,
  epaisseur: 15000,
  bulbe: 1,
  inclinaison: 0,
  orientation: 157,
  trouNoir: true,
  graine: 112
};
