// Une vraie galaxie, à sa vraie place vue de la Terre (voir galaxie.js, galaxyCenter) :
//  position : { l, b : longitude et latitude galactiques (degrés), distance : années-lumière depuis la Terre }
//  magnitude : sa magnitude absolue (l'éclat réel : plus c'est négatif, plus elle brille ; Andromède : -21,5)
export default {
  id: "naine-dragon",
  nom: "Naine du Dragon",
  actif: true,
  description: "Une galaxie naine sphéroïdale, satellite de la Voie lactée : quelques millions de vieilles étoiles, presque sans gaz. À 260 000 années-lumière de la Terre. Une des galaxies les plus riches en matière noire qu'on connaisse.",
  position: {
    l: 86.37,
    b: 34.72,
    distance: 260000
  },
  reelle: true,
  magnitude: -8.8,
  type: "elliptique",
  rayon: 1500,
  etoiles: 200,
  epaisseur: 750,
  bulbe: 1,
  inclinaison: 0,
  orientation: 126,
  trouNoir: false,
  graine: 203
};
