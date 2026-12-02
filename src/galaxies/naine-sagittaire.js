// Une vraie galaxie, à sa vraie place vue de la Terre (voir galaxie.js, galaxyCenter) :
//  position : { l, b : longitude et latitude galactiques (degrés), distance : années-lumière depuis la Terre }
//  magnitude : sa magnitude absolue (l'éclat réel : plus c'est négatif, plus elle brille ; Andromède : -21,5)
export default {
  id: "naine-sagittaire",
  nom: "Naine du Sagittaire",
  actif: true,
  description: "La galaxie la plus proche de la Terre, à 70 000 années-lumière, de l'autre côté du centre de la Voie lactée, qui est en train de la déchirer et de l'avaler. Ses étoiles arrachées font une longue traînée autour du ciel.",
  position: {
    l: 5.6,
    b: -14.2,
    distance: 70000
  },
  reelle: true,
  magnitude: -13.5,
  type: "elliptique",
  rayon: 5000,
  etoiles: 800,
  epaisseur: 2500,
  bulbe: 1,
  inclinaison: 0,
  orientation: 20,
  trouNoir: false,
  graine: 201
};
