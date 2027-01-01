# Épisode 4 · « Le Système »

80 secondes, vue subjective, un seul plan, 9:16, filmé à 30 images par seconde.
Reprend la dernière image de l’épisode 3, dans la réserve du commerce.

- Page interactive : `episode-4.html`. Navigation entre épisodes sous l’image.
- Film : `npm run dev`, puis
  `IPS=30 node tools/video/filmer-episode.mjs artifacts/episode-4.mp4 4`.

| Plan | Temps   | Ce qui se passe                                       |
| ---- | ------- | ----------------------------------------------------- |
| D01  | 0–5 s   | Le corps, un carton qui tombe, la main qui tremble    |
| D02  | 5–12 s  | « Statut. »                                           |
| D03  | 12–21 s | La fiche : +1 partout, trois points                   |
| D04  | 21–30 s | Force ? La barre, puis l’infecté                      |
| D05  | 30–39 s | Agilité, Perception, la porte                         |
| D06  | 39–49 s | Perception +2, Agilité +1, confirmation               |
| D07  | 49–59 s | L’impulsion, puis néon, goutte, papier, étagère, main |
| D08  | 59–69 s | Le sac, la fermeture, la bouteille                    |
| D09  | 69–75 s | Un frottement, un tintement                           |
| D10  | 75–80 s | Deux infectés à la vitrine, deux coups, noir à 78,9 s |

## Où modifier quoi

- Valeurs d’Adam, effets des caractéristiques, choix : `src/rpg/character.js`.
- Textes, voix et minutage : `src/ep4/cues.js`. Ouverture de la fiche : `src/ep4/menu.js`.
- Regard, déplacement, mains : `src/ep4/timeline.js`. Objets : `src/ep4/props.js`.
- Les deux visiteurs : `src/ep4/people.js`. Son : `src/ep4/sound.js`.

## Réutilisable

- `src/pov/sheet.js` : fiche de personnage dans l’espace, pilotée par les données.
- `src/pov/gaze.js` : regard sans saut ni vitesse constante.
- `src/environments/backpack.js` : sac (souple, fermeture, balancement) et bouteille.
- `src/environments/staff-corner.js` : patère, fuite d’eau, papier, petit carton.

Tout est modélisé par code : aucun modèle, texture ou son externe ajouté. Les
17 répliques sont produites avec le même outil et la même référence de voix que
les épisodes précédents.

## La Perception (version hybride validée)

Une impulsion brève, puis une image un peu plus nette. L’essentiel passe par le
mixage : les mêmes sources existent avant et après, mais elles sortent une à une
du fond sonore. Ni radar, ni silhouette, ni son inventé pour l’occasion.

## Décisions

- Les six caractéristiques sont celles de la bible : Force, Agilité, Vitalité,
  Intelligence, Perception, Volonté (et non l’Endurance proposée dans le script).
  Volonté : 5 au niveau 1, 6 au niveau 2. Son effet affiché est à valider.

## À savoir

- Les épisodes 1 à 3 sont à 24 images par seconde, celui-ci à 30.

## Limites connues

- Pendant la fermeture du sac, l’avant-bras cache en partie la tirette.
- La bouteille traverse l’air du sac sans simulation : sa chute est calculée.
- Les visages à la vitrine restent partiellement couverts par les cheveux.
- Le corps sous l’étagère touche toujours deux cartons, comme à la fin de l’épisode 3.
