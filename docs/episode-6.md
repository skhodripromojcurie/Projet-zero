# Épisode 6 · « Un toit pour la nuit »

80 secondes, vue subjective, un seul plan, 9:16, 30 images par seconde.
Reprend dans la cour, juste après la sortie de secours.

- Page interactive : `episode-6.html`.
- Film : `npm run dev`, puis
  `IPS=30 node tools/video/filmer-episode.mjs artifacts/Projet-Zero-E06-Un-toit-pour-la-nuit.mp4 6`.

## Découpage

| Plan | Temps   | Ce qui se passe      |
| ---- | ------- | -------------------- |
| F01  | 0–8 s   | Fin d’après-midi     |
| F02  | 8–18 s  | La rue résidentielle |
| F03  | 18–31 s | Entre deux voitures  |
| F04  | 31–42 s | Un homme             |
| F05  | 42–54 s | Effets personnels    |
| F06  | 54–64 s | Bâtiment B           |
| F07  | 64–73 s | Appartement 24       |
| F08  | 73–80 s | À l’abri             |

## Répliques et sous-titres

Ce tableau vient de `src/ep6/cues.js`, qui fait foi.

| Début  | Fichier son | Texte                                                         |
| ------ | ----------- | ------------------------------------------------------------- |
| 4.3 s  | adam-45     | J’aurais jamais cru qu’une journée pouvait être aussi longue. |
| 14.7 s | adam-46     | Doucement…                                                    |
| 28.9 s | adam-47     | La tête… évidemment.                                          |
| 41.5 s | adam-48     | Attends… je peux le fouiller ?                                |
| 45.6 s | adam-49     | Des crédits…                                                  |
| 52.1 s | adam-50     | Désolé… je vais en avoir besoin.                              |
| 72.8 s | adam-51     | Ça fera l’affaire.                                            |
| 77.5 s | adam-52     | Niveau trois…                                                 |

## Où modifier quoi

- Textes, voix, minutage : `src/ep6/cues.js`.
- Regard, déplacement, mains : `src/ep6/timeline.js`. Objets : `src/ep6/props.js`.
- Infectés : `src/ep6/people.js`. Son : `src/ep6/sound.js`.
- Progression d’Adam : `src/rpg/progress.js`.

## Réutilisable

- `src/environments/residence-street.js` et `residence-b.js` : rue, hall, escalier, appartement 24.
- `src/environments/keys.js` : trousseau. `src/pov/panel.js` : butin, effets personnels, niveau.
- Personnages CC0 ajoutés : Resident, Infecte_E, Infecte_F.

## À savoir

- Le mort est un vrai personnage, mais ses vêtements ne se plissent pas au contact du sol.
- Les voix sont produites avec le même outil et la même référence que les épisodes précédents.
