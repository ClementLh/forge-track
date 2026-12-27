# Guide d'utilisation de ForgeTrack

Ce guide présente le parcours recommandé pour utiliser ForgeTrack au quotidien, principalement sur téléphone.

## 1. Comprendre le fonctionnement

ForgeTrack est une application locale : tes séances, performances, mensurations et ton programme sont enregistrés dans le navigateur de l'appareil utilisé. Il n'y a pas de compte ni de synchronisation automatique entre téléphone et ordinateur.

- Utilise de préférence toujours la même icône ForgeTrack sur ton téléphone.
- Une mise à jour de l'application ne doit pas effacer tes données locales.
- Fais une sauvegarde JSON régulièrement et avant toute restauration.
- Le fichier de sauvegarde contient des données personnelles : conserve-le dans un emplacement privé.

## 2. Première configuration

1. Depuis **Accueil**, ouvre **Premiers pas** pour retrouver les raccourcis utiles.
2. Va dans **Programme** et vérifie les sept journées : ordre, type (musculation, CrossFit ou repos), titre et exercices.
3. Pour chaque exercice de musculation, vérifie le nombre de séries, la plage de répétitions et le temps de repos.
4. Enregistre quelques références récentes dans **Progression**. Ne saisis que des performances réellement réalisées ; les charges cibles calculées restent indicatives.
5. Reviens à **Accueil** : la séance du jour doit correspondre au programme configuré.

Tu peux commencer à enregistrer tes séances même si tous tes maxs ne sont pas renseignés.

## 3. Pendant une séance de musculation

1. Depuis **Accueil**, appuie sur **Démarrer ma séance**. Tu peux aussi ouvrir **Séance** et choisir un jour avec les pastilles.
2. Pour chaque série, renseigne la charge et le nombre de répétitions réellement effectuées.
3. Ajoute le **RIR** si tu l'estimes : c'est le nombre de répétitions que tu aurais encore pu faire proprement. Exemple : RIR 2 signifie qu'il te restait environ deux répétitions. Ce champ est facultatif.
4. Coche la série lorsqu'elle est terminée. La barre et le compteur indiquent l'avancement.
5. Le rappel de la dernière performance et les conseils de progression sont des repères, pas des obligations. Ne force pas une augmentation si la technique ou le ressenti ne le permettent pas.
6. Appuie sur **Démarrer le repos** pour lancer le minuteur de l'exercice.
7. Ajoute une note si nécessaire, puis appuie sur **Terminer et enregistrer ma séance**.

Tu peux enregistrer une séance même si toutes les séries ne sont pas terminées. Un brouillon est sauvegardé automatiquement si tu quittes l'écran ou fermes l'application : reviens dans **Séance** ou utilise **Reprendre ma séance** sur l'accueil.

## 4. Enregistrer un WOD CrossFit

1. Ouvre la journée CrossFit dans **Séance**.
2. Décris le WOD et les mouvements ; ajoute la durée et le score si disponibles.
3. Renseigne l'intensité, la fatigue et les courbatures sur leurs échelles respectives.
4. Sélectionne les groupes musculaires réellement sollicités.
5. Signale séparément toute douleur ou gêne inhabituelle. Une douleur n'est pas assimilée à de la fatigue et l'application ne pose aucun diagnostic.
6. Ajoute une note utile, puis enregistre la séance.

Même une saisie courte est utile. Le contenu du WOD et les groupes musculaires permettent de mieux interpréter la récupération avant la prochaine séance.

## 5. À quoi servent les rubriques ?

- **Accueil** : séance du jour, brouillon à reprendre, résumé d'activité et sauvegarde complète.
- **Séance** : saisie des séries, WOD, notes et minuteur de repos.
- **Agenda** : calendrier mensuel. Les séances enregistrées sont affichées à leur date réelle ; les séances futures sont des projections du programme hebdomadaire.
- **Programme** : modèle hebdomadaire récurrent. Les modifications ne changent pas les séances déjà enregistrées.
- **Progression** : performances de référence et estimation de 1RM.
- **Historique** : séances réellement enregistrées et détails associés.
- **Bilan** : poids et mensurations corporelles.
- **Coach** : compte rendu exportable et import manuel d'une proposition de programme préparée avec ChatGPT.

Sur mobile, les quatre rubriques principales sont dans la barre du bas ; **Plus** ouvre Progression, Historique, Bilan et Coach.

### Important : Agenda ou Programme ?

**Programme** décrit ce qui est prévu chaque semaine. **Agenda** affiche les séances déjà réalisées et projette les prochaines séances à partir du programme actuel. Une séance future n'est pas un rendez-vous confirmé : elle sera considérée comme réalisée uniquement après son enregistrement.

## 6. Faire un point sur sa progression

- Enregistre une performance de référence lorsqu'un mouvement est testé dans de bonnes conditions.
- Pour les mouvements avec charge, saisis la charge et les répétitions ; pour les haltères, indique la charge par haltère.
- Ajoute ton poids environ une fois par semaine si tu souhaites suivre sa tendance.
- Les mensurations peuvent être relevées toutes les 3 à 4 semaines, dans des conditions comparables.
- Consulte l'Historique pour vérifier que les séances sont bien enregistrées et que les données sont cohérentes.

La régularité des saisies est plus utile qu'une précision artificielle. N'invente pas de RIR, de score ou de mesure si tu ne les connais pas.

## 7. Utiliser le Coach avec ChatGPT

1. Ouvre **Coach** et choisis une période, généralement 14 ou 30 jours.
2. Lis le résumé, puis exporte le JSON du bilan.
3. Joins ce fichier à ta conversation ChatGPT de suivi et demande une analyse de la progression, du volume, des WOD et de la récupération.
4. Si tu souhaites modifier ton programme, demande un JSON brut au format ForgeTrack `forgetrack-program-proposal`.
5. Dans ForgeTrack, choisis **Importer une proposition** et sélectionne le fichier JSON reçu.
6. Examine chaque journée et décoche les modifications que tu ne souhaites pas appliquer.
7. Valide uniquement les changements retenus, puis vérifie le résultat dans **Programme**.

L'import n'applique rien avant ta validation. Il modifie le programme hebdomadaire, pas l'historique des séances.

## 8. Sauvegarder et transférer ses données

Depuis **Accueil**, utilise **Exporter** pour télécharger une sauvegarde complète. Pour restaurer, utilise **Restaurer** et sélectionne le fichier JSON correspondant. La restauration remplace les données actuellement présentes sur cet appareil : vérifie le fichier avant de confirmer.

Pour transférer tes données du téléphone vers un ordinateur (ou inversement) :
1. Exporte la sauvegarde depuis l'appareil source.
2. Transfère le fichier de manière privée.
3. Ouvre ForgeTrack sur l'appareil cible.
4. Utilise **Restaurer** et sélectionne le fichier.

Ne confonds pas la sauvegarde complète de l'accueil avec le JSON de bilan du Coach : le premier sert à restaurer tes données, le second sert à partager un compte rendu.

## 9. Routine simple recommandée

- **À chaque entraînement** : enregistre la séance juste après l'effort.
- **Une fois par semaine** : vérifie l'Agenda et ajoute ton poids si tu le suis.
- **Toutes les 3 à 4 semaines** : mets à jour tes mensurations si nécessaire et consulte tes tendances.
- **Toutes les 2 à 4 semaines** : exporte le bilan Coach pour faire le point.
- **Régulièrement** : exporte une sauvegarde complète et garde-la en lieu sûr.

## 10. Limites à connaître

- Les données ne se synchronisent pas automatiquement entre appareils ou navigateurs.
- Le calendrier projette le programme récurrent ; il ne gère pas encore les exceptions datées, les reports ponctuels ou les séances sautées.
- Les recommandations de progression sont locales, déterministes et indicatives.
- Les alertes de récupération ne sont pas des diagnostics médicaux.
