// Une vraie galaxie, à sa vraie place vue de la Terre (voir galaxie.js, galaxyCenter) :
//  position : { l, b : longitude et latitude galactiques (degrés), distance : années-lumière depuis la Terre }
//  magnitude : sa magnitude absolue (l'éclat réel : plus c'est négatif, plus elle brille ; Andromède : -21,5)
export default {
  id: "wlm",
  nom: "Wolf-Lundmark-Melotte",
  actif: true,
  description: "WLM, une galaxie naine isolée au bord du Groupe local, à 3,04 millions d'années-lumière de la Terre : elle n'a jamais croisé personne.",
  position: {
    l: 75.86,
    b: -73.62,
    distance: 3040000
  },
  reelle: true,
  magnitude: -14.2,
  type: "irreguliere",
  rayon: 4000,
  etoiles: 500,
  epaisseur: 120,
  bulbe: 0.05,
  inclinaison: 70,
  orientation: 349,
  trouNoir: false,
  graine: 214
};
