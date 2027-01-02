# Épisode 7 · « État du monde »

80 secondes, vue subjective, un seul plan, 9:16, 30 images par seconde.
Même appartement, le soir. Adam est assis, la commode bloque la porte.

- Page interactive : `episode-7.html`.
- Film : `npm run dev`, puis
  `IPS=30 node tools/video/filmer-episode.mjs artifacts/Projet-Zero-E07-Etat-du-monde.mp4 7`.

## Découpage

| Plan | Temps   | Ce qui se passe      |
| ---- | ------- | -------------------- |
| G01  | 0–8 s   | La première nuit     |
| G02  | 8–18 s  | La photo             |
| G03  | 18–29 s | Le menu principal    |
| G04  | 29–40 s | Les compétences      |
| G05  | 40–50 s | La quête             |
| G06  | 50–65 s | Rapport mondial      |
| G07  | 65–72 s | Un bruit dans la rue |
| G08  | 72–80 s | La variante          |

## Répliques et sous-titres

Ce tableau vient de `src/ep7/cues.js`, qui fait foi.

| Début  | Fichier son | Texte                                              |
| ------ | ----------- | -------------------------------------------------- |
| 7.0 s  | adam-53     | Super, le dîner…                                   |
| 11.7 s | adam-54     | J’espère qu’ils vont bien…                         |
| 15.5 s | adam-55     | Bon. Voyons un peu comment ça fonctionne, ce truc. |
| 24.3 s | adam-56     | Je vais les garder pour l’instant.                 |
| 31.7 s | adam-57     | Donc plus je l’utilise, plus elle s’améliore…      |
| 38.0 s | adam-58     | Et ça s’use, en plus…                              |
| 48.2 s | adam-59     | Rapport mondial ?                                  |
| 58.2 s | adam-60     | Huit cent vingt millions…                          |
| 62.0 s | adam-61     | En une journée…                                    |
| 74.0 s | adam-62     | Identification.                                    |

## Où modifier quoi

- Textes, voix, minutage : `src/ep7/cues.js`.
- Regard, déplacement, mains : `src/ep7/timeline.js`. Objets : `src/ep7/props.js`.
- Infectés : `src/ep7/people.js`. Son : `src/ep7/sound.js`.
- Progression d’Adam : `src/rpg/progress.js`.

## Réutilisable

- `src/pov/book.js` : menu principal, compétence, objet, quête et rapport mondial.
- `src/environments/night.js` : la nuit sur la rue de la résidence.
- `src/environments/snack.js` : barre chocolatée entamée. Cadre photo dans `residence-b.js`.
- Personnage CC0 ajouté : Infecte_G, la première variante.

## À savoir

- La photo de famille reste volontairement floue.
- Le menu montre deux lignes verrouillées sans nom : rien n’est révélé.
- Le temps restant de la quête (55 h 52) est calculé depuis 06 h 43, le moment où elle a commencé.
- Les voix sont produites avec le même outil et la même référence que les épisodes précédents.
