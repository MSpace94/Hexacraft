// Une vraie galaxie, à sa vraie place vue de la Terre (voir galaxie.js, galaxyCenter) :
//  position : { l, b : longitude et latitude galactiques (degrés), distance : années-lumière depuis la Terre }
//  magnitude : sa magnitude absolue (l'éclat réel : plus c'est négatif, plus elle brille ; Andromède : -21,5)
export default {
  id: "sculpteur",
  nom: "Galaxie du Sculpteur",
  actif: true,
  description: "NGC 253, à 11,4 millions d'années-lumière de la Terre, près du pôle sud de la Voie lactée : une spirale poussiéreuse vue de biais, qui fabrique des étoiles à toute vitesse.",
  position: {
    l: 97.37,
    b: -87.96,
    distance: 11400000
  },
  reelle: true,
  magnitude: -21.2,
  type: "barree",
  rayon: 45000,
  etoiles: 2500,
  bras: 2,
  enroulement: 18,
  epaisseur: 1350,
  bulbe: 0.2,
  inclinaison: 76,
  orientation: 204,
  trouNoir: true,
  graine: 113
};
