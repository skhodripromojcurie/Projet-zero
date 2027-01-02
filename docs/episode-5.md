# Épisode 5 · « La sortie de secours »

80 secondes, vue subjective, un seul plan, 9:16, 30 images par seconde.
Reprend la dernière image de l’épisode 4, devant la vitrine du commerce.

- Page interactive : `episode-5.html`.
- Film : `npm run dev`, puis
  `IPS=30 node tools/video/filmer-episode.mjs artifacts/Projet-Zero-E05-La-sortie-de-secours.mp4 5`.

## Découpage

| Plan | Temps     | Ce qui se passe       |
| ---- | --------- | --------------------- |
| E01  | 0–6 s     | La vitrine            |
| E02  | 6–14 s    | Le sac                |
| E03  | 14–24.5 s | Les premiers secours  |
| E04  | 24.5–34 s | Derniers objets       |
| E05  | 34–40 s   | La rupture            |
| E06  | 40–52 s   | La fuite              |
| E07  | 52–63 s   | Une silhouette au sol |
| E08  | 63–73 s   | La sortie de secours  |
| E09  | 73–80 s   | Dehors                |

## Répliques et sous-titres

Ce tableau vient de `src/ep5/cues.js`, qui fait foi.

| Début  | Fichier son | Texte                                             |
| ------ | ----------- | ------------------------------------------------- |
| 3.3 s  | adam-36     | Ça va pas tenir…                                  |
| 7.6 s  | adam-37     | De quoi tenir jusqu’à ce soir…                    |
| 20.0 s | adam-38     | C’est toujours ça.                                |
| 32.7 s | adam-39     | Bon. On se tire.                                  |
| 37.1 s | adam-40     | Putain !                                          |
| 42.9 s | adam-41     | Allez… allez…                                     |
| 56.7 s | adam-42     | Identification.                                   |
| 60.0 s | adam-43     | C’est tout ?                                      |
| 75.0 s | adam-44     | Maintenant… faut que je trouve où passer la nuit. |

## Où modifier quoi

- Textes, voix, minutage : `src/ep5/cues.js`.
- Regard, déplacement, mains : `src/ep5/timeline.js`. Objets : `src/ep5/props.js`.
- Infectés : `src/ep5/people.js`. Son : `src/ep5/sound.js`.
- Progression d’Adam : `src/rpg/progress.js`.

## Réutilisable

- `src/environments/survival-kit.js` : trousse, lampe torche, briquet, piles, barres.
- `src/environments/backpack.js` : le sac, maintenant porté.

## À savoir

- Le verre de la vitrine est une fissure dessinée puis des éclats calculés, pas une simulation.
- Les voix sont produites avec le même outil et la même référence que les épisodes précédents.
