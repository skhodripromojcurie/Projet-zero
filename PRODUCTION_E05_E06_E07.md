# Production des épisodes 5, 6 et 7

Journal de la nuit du 1er au 2 janvier 2027. Le script complet est dans
`docs/script-episodes-5-a-7.md`. Ce fichier dit où reprendre.

## Décisions appliquées

- Les six caractéristiques gardent **Volonté** (décision du projet). Le script écrit
  « Endurance » : Volonté prend ses valeurs, 6 au niveau 2 et 7 au niveau 3.
- Adam a **29 ans**, comme décidé, et non 25 à 28.
- Vue subjective, 80 s, 30 images par seconde, aucune musique.
- Les épisodes 1 à 4 ne changent pas, hors retouches des mains déjà demandées.

## État

| Lot         | Contenu                                     | État                        |
| ----------- | ------------------------------------------- | --------------------------- |
| Préparation | Script enregistré, branche dédiée           | fait                        |
| Voix        | 27 répliques d’Adam (adam-36 à adam-62)     | fait                        |
| A           | Épisode 5 : sources, son, tests, contrôles  | filmé, exporté, contrôlé    |
| B           | Épisode 6 : sources, son, tests             | fait, tournage en cours     |
| C           | Épisode 7 : sources, son, tests, collisions | fait, tournage après le 6   |
| D           | Contrôles de continuité                     | `tests/ep5` à `ep7` passent |
| E           | Exports définitifs                          | après chaque tournage       |

## Reprendre

1. `npm ci`, puis `npm run dev` : le studio est sur le port 5173.
2. `npm test`, puis les contrôles de `docs/avant-tournage.md`.
3. Tournage, qui reprend là où il s’est arrêté :
   `REPRISE=1 IPS=30 ADRESSE="http://127.0.0.1:5173/Projet-zero/episode-5.html?qualite=film" node tools/video/filmer-episode.mjs artifacts/Projet-Zero-E05-La-sortie-de-secours.mp4`
