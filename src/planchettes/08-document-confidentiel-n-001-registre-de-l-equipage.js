// Planchette futuriste (fiche du lore) : voir src/planchettes/_modele.js, ou l'atelier (lancer-atelier.bat)
export default {
  num: 8, // ne plus le changer (les mondes gardent ce numéro)
  actif: true,
  titre: "Document confidentiel n° 001 — Registre de l'équipage",
  // où on la trouve : dans le coffre de l'épave du Traveler-98 qui porte ce numéro (voir gen.js)
  trouver: { epave: 8 },
  texte: `# ARCHIVES SPATIALES — DOCUMENT CONFIDENTIEL N° 001

**Date :** 3 juillet 2760
**Mission :** TRAVELER-98
**Rédactrice :** Leila Space — Créatrice et cheffe de mission
**Classification :** CONFIDENTIEL — DOSSIER MÉDICAL ET PERSONNEL
**Objet :** Identité, âge et suivi biologique des membres d'équipage

## 1. OBJET DU DOCUMENT

Ce registre rassemble les informations personnelles des cinq membres affectés à la mission TRAVELER-98, dont le départ est prévu en 2764.

La durée estimée de l'expédition pouvant atteindre plusieurs décennies, chaque membre sera placé en cryostase durant les phases prolongées du voyage. Ce procédé permet de ralentir considérablement les processus biologiques et de limiter le vieillissement pendant la période de suspension.

Il est donc nécessaire de distinguer l'âge civil, calculé à partir de la date de naissance, de l'âge biologique estimé, qui tient compte des périodes passées en cryostase.

## 2. REGISTRE DES MEMBRES

### Bryan Space

- **Date de naissance :** 18 avril 2730
- **Âge civil au départ :** 30 ans
- **Fonction :** Scientifique et ingénieur
- **Spécialités :** Propulsion, systèmes énergétiques et réparations complexes
- **État biologique au départ :** Conforme aux exigences médicales

### Ethan Bismarck

- **Date de naissance :** 11 février 2726
- **Âge civil au départ :** 34 ans
- **Fonction :** Militaire, scientifique et mécanicien
- **Spécialités :** Sécurité, mécanique et procédures d'urgence
- **État biologique au départ :** Conforme aux exigences médicales

### Zarvin Haizen

- **Date de naissance :** 9 mars 2735
- **Âge civil au départ :** 25 ans
- **Fonction :** Explorateur et archéologue
- **Spécialités :** Exploration, observation de terrain et étude des civilisations
- **État biologique au départ :** Conforme aux exigences médicales

### Souaï Orion

- **Date de naissance :** 15 mars 2732
- **Âge civil au départ :** 28 ans
- **Fonction :** Explorateur et médecin
- **Spécialités :** Médecine, premiers secours et analyse biologique
- **État biologique au départ :** Conforme aux exigences médicales

### Akhena Pink

- **Date de naissance :** 30 mai 2737
- **Âge civil au départ :** 23 ans
- **Fonction :** Communications et rédaction des rapports
- **Spécialités :** Télécommunications, archivage et transmission des données
- **État biologique au départ :** Conforme aux exigences médicales

## 3. PROTOCOLE DE CRYOSTASE

Les cinq membres disposent d'une capsule individuelle équipée d'un système de surveillance biologique et d'un dispositif de réveil contrôlé.

Les capsules sont programmées pour maintenir les fonctions biologiques à un niveau extrêmement réduit. Le vieillissement est ainsi fortement ralenti, sans être considéré comme absolument nul.

Les périodes d'éveil seront limitées aux opérations nécessitant une intervention humaine : maintenance, corrections techniques, vérifications médicales et situations exceptionnelles.

Le temps passé en cryostase ne doit pas être confondu avec le temps réellement vécu par un membre d'équipage.

## 4. CONCLUSION

L'âge civil des membres continuera d'augmenter au fil des années calendaires, même lorsque leur âge biologique évoluera très peu.

En cas de réveil après plusieurs décennies, un membre pourra donc être officiellement âgé de plusieurs dizaines d'années supplémentaires tout en conservant une apparence proche de celle qu'il avait au départ.

Le respect du protocole de cryostase est indispensable à la réussite de TRAVELER-98.

**Signé : Leila Space**
Créatrice et cheffe de la mission TRAVELER-98

*Fin du document — Toute diffusion non autorisée est interdite.*`,
};
