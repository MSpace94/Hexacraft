// Une vraie galaxie, à sa vraie place vue de la Terre (voir galaxie.js, galaxyCenter) :
//  position : { l, b : longitude et latitude galactiques (degrés), distance : années-lumière depuis la Terre }
//  magnitude : sa magnitude absolue (l'éclat réel : plus c'est négatif, plus elle brille ; Andromède : -21,5)
export default {
  id: "ic-10",
  nom: "IC 10",
  actif: true,
  description: "Une galaxie naine à 2,2 millions d'années-lumière de la Terre, cachée derrière la poussière de la Voie lactée : la seule galaxie à flambée d'étoiles du Groupe local.",
  position: {
    l: 118.97,
    b: -3.33,
    distance: 2200000
  },
  reelle: true,
  magnitude: -15.6,
  type: "irreguliere",
  rayon: 2500,
  etoiles: 600,
  epaisseur: 75,
  bulbe: 0.05,
  inclinaison: 30,
  orientation: 243,
  trouNoir: false,
  graine: 212
};
