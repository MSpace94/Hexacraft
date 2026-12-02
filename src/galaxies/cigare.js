// Une vraie galaxie, à sa vraie place vue de la Terre (voir galaxie.js, galaxyCenter) :
//  position : { l, b : longitude et latitude galactiques (degrés), distance : années-lumière depuis la Terre }
//  magnitude : sa magnitude absolue (l'éclat réel : plus c'est négatif, plus elle brille ; Andromède : -21,5)
export default {
  id: "cigare",
  nom: "Galaxie du Cigare",
  actif: true,
  description: "M82, à 11,5 millions d'années-lumière de la Terre : une galaxie à flambée d'étoiles. Secouée par M81, elle fabrique des étoiles dix fois plus vite que la Voie lactée, et souffle du gaz rouge par ses pôles.",
  position: {
    l: 141.41,
    b: 40.57,
    distance: 11500000
  },
  reelle: true,
  magnitude: -19.6,
  type: "irreguliere",
  rayon: 18500,
  etoiles: 1500,
  epaisseur: 555,
  bulbe: 0.05,
  inclinaison: 80,
  orientation: 282,
  trouNoir: false,
  graine: 107
};
