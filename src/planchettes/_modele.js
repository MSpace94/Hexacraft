// =====================================================================================================
//  MODÈLE D'UNE PLANCHETTE FUTURISTE (une fiche du lore, lue en clic droit dans le jeu)
//  Le plus simple : lancer-atelier.bat, onglet « Planchettes », puis « + Nouvelle » : le texte s'écrit
//  avec l'aperçu tel qu'il sera dans le jeu, et l'atelier tient la liste (index.js) à jour.
//  À la main : copie ce fichier dans src/planchettes/ (ex. : 10-journal-de-zarvin.js), puis ajoute-le
//  dans src/planchettes/index.js (import + dans la liste PLANCHETTES).
// =====================================================================================================
export default {
  num: 10,                   // (OBLIGATOIRE) 1 à 63, unique ; ne plus le changer une fois dans un monde
  actif: true,               // false : un brouillon (seulement dans l'atelier)
  titre: 'Journal de Zarvin', // l'objet s'appelle « Planchette futuriste — <titre> »

  // Où on la trouve (tout est facultatif ; sans rien : seulement en créatif ou avec /give) :
  //   epave : dans le coffre de l'épave du Traveler-98 qui garde la planchette de ce numéro (1 à 9 ;
  //           -1 : le coffre à la planchette corrompue), en plus de celle-ci ;
  //   mines : la chance (0 à 1) d'être dans un coffre de mine abandonnée (0.05 : un sur vingt).
  trouver: { epave: 5, mines: 0 },

  // Le texte, en Markdown simple : # titre, ## sous-titre, ### petit titre, **gras**, *italique*,
  // - liste, 1. liste numérotée, | tableau | à | colonnes |, --- (un trait). Une ligne vide : un
  // nouveau paragraphe ; deux espaces en fin de ligne n'y changent rien (un retour à la ligne suffit).
  texte: `# JOURNAL DE ZARVIN HAIZEN

**Jour 1** — Le sas tient encore.

---

- un point
- un autre point`,
};
