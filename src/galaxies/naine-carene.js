// Une vraie galaxie, à sa vraie place vue de la Terre (voir galaxie.js, galaxyCenter) :
//  position : { l, b : longitude et latitude galactiques (degrés), distance : années-lumière depuis la Terre }
//  magnitude : sa magnitude absolue (l'éclat réel : plus c'est négatif, plus elle brille ; Andromède : -21,5)
export default {
  id: "naine-carene",
  nom: "Naine de la Carène",
  actif: true,
  description: "Une galaxie naine sphéroïdale, satellite de la Voie lactée : quelques millions de vieilles étoiles, presque sans gaz. À 330 000 années-lumière de la Terre : ses étoiles sont nées en plusieurs vagues.",
  position: {
    l: 260.11,
    b: -22.22,
    distance: 330000
  },
  reelle: true,
  magnitude: -9.1,
  type: "elliptique",
  rayon: 1500,
  etoiles: 200,
  epaisseur: 750,
  bulbe: 1,
  inclinaison: 0,
  orientation: 285,
  trouNoir: false,
  graine: 206
};
