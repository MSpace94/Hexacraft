// Planchette futuriste (fiche du lore) : voir src/planchettes/_modele.js, ou l'atelier (lancer-atelier.bat)
export default {
  num: 6, // ne plus le changer (les mondes gardent ce numéro)
  actif: true,
  titre: "Rapport technique n° 004 — Propulsion",
  // où on la trouve : dans le coffre de l'épave du Traveler-98 qui porte ce numéro (voir gen.js)
  trouver: { epave: 6 },
  texte: `# ARCHIVES SPATIALES — RAPPORT TECHNIQUE N° 004

**Classification :** Technique — Accès équipage
**Date :** 17 septembre 2789
**Vaisseau :** Destiny-InterSpace
**Mission :** TRAVELER-98
**Objet :** État général du système de propulsion
**Rédigé par :** Bryan Space — Scientifique et ingénieur de bord

---

## 1. OBJET DU RAPPORT

Le présent document a pour objectif de consigner l'état du système de propulsion du *Destiny-InterSpace*, ainsi que les observations effectuées au cours des dernières opérations de maintenance.

Le système fonctionne actuellement dans les limites prévues par le constructeur. Plusieurs composants présentent néanmoins une usure supérieure aux estimations initiales, probablement due à la durée exceptionnelle de la mission.

## 2. DESCRIPTION DU MOTEUR

Le *Destiny-InterSpace* est équipé d'un moteur à propulsion au nédrolytium, conçu pour permettre les voyages spatiaux de longue durée sans dépendre des carburants conventionnels.

Le système utilise un cœur de conversion énergétique associé à plusieurs chambres de stabilisation. Le nédrolytium permet d'alimenter le processus de propulsion, tandis que les stabilisateurs régulent la puissance produite afin de limiter les contraintes exercées sur la structure du vaisseau.

Le moteur est conçu pour fonctionner pendant plusieurs décennies, à condition que les opérations de maintenance soient effectuées régulièrement.

## 3. ÉTAT DES COMPOSANTS

**Cœur de conversion :** fonctionnement nominal. Aucun défaut critique détecté.

**Chambres de stabilisation :** rendement légèrement inférieur aux valeurs enregistrées au départ. Une recalibration est recommandée lors du prochain arrêt technique.

**Circuit de refroidissement :** présence de fluctuations thermiques pendant les phases de poussée prolongée. Le problème reste maîtrisable, mais doit être surveillé.

**Système de contrôle :** fonctionnement stable. Quelques erreurs mineures ont été enregistrées dans les journaux automatiques, sans conséquence directe sur la navigation.

**Réserves énergétiques :** suffisantes pour poursuivre la mission selon le plan de vol actuel, sous réserve de maintenir les paramètres de propulsion dans les limites recommandées.

## 4. ANOMALIE OBSERVÉE

Lors du dernier essai de poussée, une variation inhabituelle a été détectée dans la fréquence de résonance du cœur de conversion.

L'anomalie n'a duré que 0,8 seconde. Elle s'est produite sans variation notable de température ni perte de puissance mesurable.

Une seconde vérification n'a pas permis de reproduire le phénomène.

À ce stade, aucune défaillance n'est confirmée. L'origine de cette variation reste inconnue. Une inspection complémentaire est prévue lors de la prochaine maintenance complète.

## 5. RECOMMANDATIONS

- Réduire les phases de poussée maximale aux seules manœuvres nécessaires.
- Contrôler les chambres de stabilisation tous les 180 jours.
- Conserver une réserve énergétique suffisante pour les corrections de trajectoire imprévues.
- Archiver toute nouvelle variation de fréquence du cœur de conversion.
- Ne pas procéder à une ouverture du cœur sans immobilisation complète du système.

## 6. CONCLUSION

Le moteur du *Destiny-InterSpace* reste opérationnel et ne présente actuellement aucun signe de défaillance imminente.

Compte tenu de la durée de la mission TRAVELER-98, une dégradation progressive de certains composants était prévisible. Les anomalies relevées ne justifient pas, pour le moment, une modification du plan de vol.

**Note personnelle — Bryan Space :**

« Un moteur peut fonctionner parfaitement pendant des années et commencer à montrer ses limites sans prévenir. Je préfère consigner une anomalie insignifiante plutôt que d'avoir à expliquer plus tard pourquoi nous l'avons ignorée. »

**Fin du rapport.**
*Document enregistré dans les archives techniques du Destiny-InterSpace.*`,
};
