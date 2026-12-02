// Une vraie galaxie, à sa vraie place vue de la Terre (voir galaxie.js, galaxyCenter) :
//  position : { l, b : longitude et latitude galactiques (degrés), distance : années-lumière depuis la Terre }
//  magnitude : sa magnitude absolue (l'éclat réel : plus c'est négatif, plus elle brille ; Andromède : -21,5)
export default {
  id: "grand-nuage-magellan",
  nom: "Grand Nuage de Magellan",
  actif: true,
  description: "Une petite galaxie qui tourne autour de la Voie lactée, à 163 000 années-lumière de la Terre. Vue de l'hémisphère sud de la Terre, une tache pâle à l'œil nu. En 1987, une de ses étoiles y a explosé : la supernova la plus proche observée depuis l'invention du télescope.",
  position: {
    l: 280.47,
    b: -32.89,
    distance: 163000
  },
  reelle: true,
  magnitude: -18.1,
  type: "irreguliere",
  rayon: 7000,
  etoiles: 3000,
  epaisseur: 210,
  bulbe: 0.05,
  inclinaison: 35,
  orientation: 0,
  trouNoir: false,
  graine: 101
};
