# Prise en main de ForgeTrack

Ce guide décrit le fonctionnement actuel de l'application, avec les limites connues. ForgeTrack est local-first : les données restent dans le navigateur et sur l'appareil où tu utilises l'application.

## 1. Démarrer l'application

Depuis le dossier du dépôt :

```bash
npm install
npm run typecheck
npm test
npm run build
npm run dev
```

Ouvre l'URL locale indiquée par Vite. Garde le même navigateur et le même appareil pour retrouver tes données. Exporte régulièrement une sauvegarde JSON.

## 2. Comprendre les rubriques

### Accueil
Accès rapide à la séance du jour, à l'état de ton activité et à la sauvegarde complète.

### Séance
Choisis la séance à effectuer, saisis les répétitions, charges et RIR, valide les séries, puis enregistre la séance. Un brouillon actif est sauvegardé automatiquement. Pour un WOD, renseigne autant que possible le contenu, les groupes musculaires, l'intensité, la fatigue, les courbatures et tout signal de douleur.

Une séance n'apparaît dans l'historique et le calendrier comme réalisée qu'après son enregistrement.

### Calendrier
- Les séances terminées sont affichées à leur date réelle d'enregistrement.
- Les séances futures sont des projections du programme hebdomadaire actuel.
- Les jours passés sans séance enregistrée restent vides : ForgeTrack ne suppose pas qu'une séance a été faite.
- Le bouton « Préparer cette séance » ouvre l'entraînement immédiatement. Il ne réserve pas un créneau futur ; la séance sera datée lorsqu'elle sera réellement enregistrée.
- Le déplacement d'une occurrence isolée, le saut d'une séance et les séances exceptionnelles ne sont pas encore pris en charge.

### Programme
C'est le modèle hebdomadaire récurrent, pas le journal des séances réalisées. Tu peux déplacer les jours, modifier leur type et leur orientation, et ajouter, retirer ou ajuster les exercices. Les dix dernières versions sont conservées ; la version précédente peut être restaurée.

Un changement de programme n'écrit jamais dans les séances déjà enregistrées. Si un brouillon est en cours, il conserve également ses exercices.

### Progression, Historique et Bilan
- Progression : saisis les performances de référence et consulte les estimations.
- Historique : relis les séances enregistrées et les détails.
- Bilan : saisis ton poids et tes mensurations à intervalles réguliers.

### Coach
1. Choisis une période, idéalement 14 jours après avoir suffisamment renseigné tes séances.
2. Exporte le JSON et joins-le à ta conversation ChatGPT de suivi.
3. Demande une analyse argumentée de la progression, du volume, des WOD, de la fatigue et du programme actuel.
4. Demande une proposition au format `forgetrack-program-proposal` décrit dans [coach-proposal-format.md](coach-proposal-format.md).
5. Enregistre le JSON brut de la proposition, importe-le dans ForgeTrack et vérifie chaque journée.
6. Décoche les changements que tu refuses, puis applique uniquement ceux que tu valides.

Aucun échange avec ChatGPT n'est automatique. Aucun changement de programme n'est appliqué par l'import sans action explicite.

## 3. Routine de suivi recommandée

Pour obtenir un bilan utile :
- Enregistre chaque séance de musculation, même si elle est écourtée.
- Enregistre les deux WOD, en particulier leurs groupes musculaires et ton ressenti.
- Ajoute ton poids une fois par semaine et tes mensurations à une fréquence régulière.
- Ajoute une note lorsqu'une séance est inhabituelle (fatigue, manque de sommeil, gêne, changement d'exercice).
- Exporte une sauvegarde complète avant toute restauration ou mise à jour importante.

Après deux semaines d'utilisation régulière, exporte le rapport sur 14 jours. Ce premier bilan permettra de vérifier la qualité des données, la cohérence du calendrier, les exercices réellement utilisés et les adaptations pertinentes avant d'affiner les règles.

## 4. Limites actuelles à connaître

- Le calendrier projette le programme récurrent ; il ne gère pas encore les exceptions datées.
- Les propositions ChatGPT modifient les journées du programme récurrent, pas des dates individuelles ni des règles de progression avancées.
- Les recommandations locales sont déterministes et explicables ; elles ne constituent pas un diagnostic médical.
- Les données ne se synchronisent pas automatiquement entre appareils ou navigateurs.
