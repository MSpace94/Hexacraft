// Les planchettes futuristes (les fiches du lore) : un fichier par planchette dans ce dossier. Cette
// liste est tenue à jour par l'atelier (lancer-atelier.bat, onglet Planchettes).
// À la main : copie _modele.js, puis ajoute-le ci-dessous (import + dans la liste PLANCHETTES).
//
// actif: false : elle n'apparaît que dans l'atelier (un brouillon), pas dans le jeu.
// Une fois une planchette trouvée dans un monde, ne change plus son numéro (num).
import p_01_rapport_de_mission_traveler_98 from './01-rapport-de-mission-traveler-98.js?v=1.2.0-mx5oyu98';
import p_02_fiche_scientifique_nedrolytium from './02-fiche-scientifique-nedrolytium.js?v=1.2.0-mx5oyu98';
import p_03_rapport_de_lancement_traveler_98 from './03-rapport-de-lancement-traveler-98.js?v=1.2.0-mx5oyu98';
import p_04_rapport_de_situation_traveler_98 from './04-rapport-de-situation-traveler-98.js?v=1.2.0-mx5oyu98';
import p_05_enregistrement_audio_n_01_premier_contact from './05-enregistrement-audio-n-01-premier-contact.js?v=1.2.0-mx5oyu98';
import p_06_rapport_technique_n_004_propulsion from './06-rapport-technique-n-004-propulsion.js?v=1.2.0-mx5oyu98';
import p_07_rapport_quotidien_n_012_fabricateur_de_nourriture from './07-rapport-quotidien-n-012-fabricateur-de-nourriture.js?v=1.2.0-mx5oyu98';
import p_08_document_confidentiel_n_001_registre_de_l_equipage from './08-document-confidentiel-n-001-registre-de-l-equipage.js?v=1.2.0-mx5oyu98';
import p_09_dossier_personnel_n_002_bryan_space from './09-dossier-personnel-n-002-bryan-space.js?v=1.2.0-mx5oyu98';

export const PLANCHETTES = [
  p_01_rapport_de_mission_traveler_98,
  p_02_fiche_scientifique_nedrolytium,
  p_03_rapport_de_lancement_traveler_98,
  p_04_rapport_de_situation_traveler_98,
  p_05_enregistrement_audio_n_01_premier_contact,
  p_06_rapport_technique_n_004_propulsion,
  p_07_rapport_quotidien_n_012_fabricateur_de_nourriture,
  p_08_document_confidentiel_n_001_registre_de_l_equipage,
  p_09_dossier_personnel_n_002_bryan_space,
];
