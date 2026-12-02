// Une vraie galaxie, à sa vraie place vue de la Terre (voir galaxie.js, galaxyCenter) :
//  position : { l, b : longitude et latitude galactiques (degrés), distance : années-lumière depuis la Terre }
//  magnitude : sa magnitude absolue (l'éclat réel : plus c'est négatif, plus elle brille ; Andromède : -21,5)
export default {
  id: "naine-sextant",
  nom: "Naine du Sextant",
  actif: true,
  description: "Une galaxie naine sphéroïdale, satellite de la Voie lactée : quelques millions de vieilles étoiles, presque sans gaz. À 280 000 années-lumière de la Terre, très étalée et très pâle.",
  position: {
    l: 243.5,
    b: 42.27,
    distance: 280000
  },
  reelle: true,
  magnitude: -9.3,
  type: "elliptique",
  rayon: 3000,
  etoiles: 200,
  epaisseur: 1500,
  bulbe: 1,
  inclinaison: 0,
  orientation: 232,
  trouNoir: false,
  graine: 205
};
