# Épisode 2 · « Derrière la porte »

80 secondes, vertical 9:16, un seul plan par les yeux d'Adam. Il reprend à l'image
exacte où l'épisode 1 s'arrête : la pose de départ est lue dans `src/pov/timeline.js`,
elle n'est pas recopiée.

- Page interactive : `episode-2.html`. Navigation entre épisodes sous l'image.
- Modèles un par un, à faire tourner : `modeles.html`.
- Vidéo : `npm run dev -- --port 5173`, puis
  `node tools/video/filmer-episode.mjs artifacts/episode-2.mp4 2`.

## Découpage

| Plan | Temps     | Ce qu'il vit                                                                        |
| ---- | --------- | ----------------------------------------------------------------------------------- |
| B01  | 0 – 8 s   | La porte est poussée, la chaînette claque. « Adam ! Putain, ouvre-moi ! »           |
| B02  | 8 – 19 s  | Le voisin d'en face dans l'entrebâillement : il cherche son fils                    |
| B03  | 19 – 30 s | Un enfant crie dans l'escalier. Adam décroche la chaînette et ouvre                 |
| B04  | 30 – 45 s | L'enfant monte, quelqu'un le suit, trébuche, lève la tête. Identification : Infecté |
| B05  | 45 – 55 s | Le chariot du palier, poussé dans les marches ; l'infecté tombe                     |
| B06  | 55 – 62 s | « Merci ! » La porte d'en face se ferme, verrou, meuble traîné. Adam reste seul     |
| B07  | 62 – 71 s | Des coups à l'étage, une main sur la rampe, puis plusieurs silhouettes              |
| B08  | 71 – 80 s | Le premier se relève, les autres descendent, l'un d'eux se jette. Noir              |

Cinq infectés en tout, chacun avec son rythme. Personne n'est tué : ni expérience,
ni récompense. Le panneau ne montre que le mot « Infecté ».

## Fonctionnement

- `src/ep2/cues.js` : tous les instants et tous les textes.
- `src/ep2/timeline.js` : trajet, regard et mains d'Adam. `props.js` : portes, chaînette,
  chariot. `people.js` : voisin, enfant, infectés. Tout est fonction absolue du temps.
- `src/actors/` : marche et course avec pieds posés dans le monde (escaliers compris),
  regards, jeu des vivants et des infectés. Réutilisable pour les prochains épisodes.
- `src/environments/landing.js` et `stairs-plan.js` : palier et cage d'escalier.
- `src/pov/player.js`, `viewer.js`, `take.js`, `mixer.js` : ce que les épisodes partagent.
  L'épisode 1 a été comparé avant et après ce partage : mêmes images, même son.
- `tools/mpfb/construire_figurants.py` + `figurants.json` : les personnages, régénérables
  avec Blender et MPFB.
- `src/ep2/sound.js` : pas synchronisés sur les pieds visibles, chocs de métal
  synthétisés, voix placées autour d'Adam.

## Limites connues

- Les visages restent simples : bouche et yeux bougent, sans expression fine ni
  synchronisation labiale exacte.
- Les cheveux sont des volumes, pas des mèches ; vus de près, ils font « casque ».
- Les voix sont synthétiques. Leur texte a été vérifié par reconnaissance vocale dans le
  mixage final ; leur jeu doit être jugé à l'oreille.
- Pas de contact physique calculé : la chute du chariot et de l'infecté est animée à la main.
- Mobile : vérifié dans un navigateur au format téléphone, pas sur un vrai appareil.
